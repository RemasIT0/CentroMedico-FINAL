/* =====================================================================
   SESIONES Y PERMISOS
   ---------------------------------------------------------------------
   Cómo funciona el inicio de sesión:
     1. El usuario manda correo y contraseña (rutas/sesion.ts).
     2. Si son correctos, el servidor guarda en el navegador una "cookie"
        firmada con SECRETO_SESION. JavaScript no puede leerla (httpOnly),
        así que un script malicioso no puede robarla.
     3. En cada pedido siguiente, requiereSesion() verifica la firma y
        vuelve a leer el usuario de la base (si se lo desactivó, pierde
        el acceso en el acto).
     4. permitir('admin', 'secretaria') deja pasar solo a esos roles.

   Roles: admin (todo), medico (su agenda y sus pacientes),
          secretaria (turnos y pacientes, sin datos clínicos).
   ===================================================================== */
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { CONFIG, exigir } from '../configuracion.ts';
import * as usuariosBD from '../consultas-bd/usuarios.ts';
import type { Rol, UsuarioSesion } from '../tipos.ts';

const NOMBRE_COOKIE = 'sesion_palacio';

function secreto(): string {
  const valor = exigir('SECRETO_SESION', CONFIG.secretoSesion);
  if (valor.length < 32) {
    console.error('SECRETO_SESION es muy corto: debe tener al menos 32 caracteres.');
    process.exit(1);
  }
  return valor;
}

// Se llama al arrancar el servidor para detectar la falta del secreto enseguida
export const verificarSecreto = () => secreto();

export function abrirSesion(res: Response, usuarioId: number): void {
  const firma = jwt.sign({ id: usuarioId }, secreto(), { expiresIn: `${CONFIG.duracionSesionHoras}h` });
  res.cookie(NOMBRE_COOKIE, firma, {
    httpOnly: true,           // invisible para JavaScript
    sameSite: 'strict',       // no se envía desde otros sitios
    secure: CONFIG.produccion, // en producción, solo por HTTPS
    maxAge: CONFIG.duracionSesionHoras * 60 * 60 * 1000,
    path: '/api',
  });
}

export function cerrarSesion(res: Response): void {
  res.clearCookie(NOMBRE_COOKIE, { path: '/api' });
}

// Exige una sesión válida. Deja el usuario en req.usuario:
//   { id, usuario, correo, rol, nombre, medico_id }
export async function requiereSesion(req: Request, res: Response, next: NextFunction) {
  const firma = req.cookies?.[NOMBRE_COOKIE];
  if (!firma) return res.status(401).json({ error: 'Tenés que iniciar sesión.' });

  let datos: { id: number };
  try {
    datos = jwt.verify(firma, secreto()) as { id: number };
  } catch {
    cerrarSesion(res);
    return res.status(401).json({ error: 'La sesión venció. Volvé a ingresar.' });
  }

  const usuario = await usuariosBD.buscarParaSesion(datos.id);
  if (!usuario || !usuario.activo) {
    cerrarSesion(res);
    return res.status(401).json({ error: 'Tu usuario no tiene acceso.' });
  }
  req.usuario = usuario;
  next();
}

// Solo deja pasar a los roles indicados
export const permitir = (...roles: Rol[]): RequestHandler => (req, res, next) =>
  roles.includes(req.usuario.rol)
    ? next()
    : void res.status(403).json({ error: 'No tenés permiso para hacer esto.' });

// ¿Puede ver datos clínicos (consultas, diagnósticos, antecedentes)?
export const puedeVerDatosClinicos = (usuario: UsuarioSesion): boolean => usuario.rol === 'admin' || usuario.rol === 'medico';
