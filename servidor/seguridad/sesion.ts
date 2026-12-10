// Sesiones y permisos. La sesión va en una cookie firmada (httpOnly)
// y en cada pedido se vuelve a buscar el usuario en la base.
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { CONFIG, exigir } from '../configuracion.ts';
import * as usuariosBD from '../consultas-bd/usuarios.ts';
import type { Rol, UsuarioSesion } from '../tipos.ts';

const NOMBRE_COOKIE = 'sesion_palacio';

// Devuelve el secreto de sesión (y corta si es muy corto)
function secreto(): string {
  const valor = exigir('SECRETO_SESION', CONFIG.secretoSesion);
  if (valor.length < 32) {
    console.error('SECRETO_SESION es muy corto: debe tener al menos 32 caracteres.');
    process.exit(1);
  }
  return valor;
}

// Revisa el secreto apenas arranca el servidor
export const verificarSecreto = () => secreto();

// Guarda la cookie de sesión
export function abrirSesion(res: Response, usuarioId: number): void {
  const firma = jwt.sign({ id: usuarioId }, secreto(), { expiresIn: `${CONFIG.duracionSesionHoras}h` });
  res.cookie(NOMBRE_COOKIE, firma, {
    httpOnly: true,           // JS no la puede leer
    sameSite: 'strict',
    secure: CONFIG.produccion, // solo https en producción
    maxAge: CONFIG.duracionSesionHoras * 60 * 60 * 1000,
    path: '/api',
  });
}

// Borra la cookie
export function cerrarSesion(res: Response): void {
  res.clearCookie(NOMBRE_COOKIE, { path: '/api' });
}

// Exige estar logueado, deja el usuario en req.usuario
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

// Deja pasar solo a esos roles
export const permitir = (...roles: Rol[]): RequestHandler => (req, res, next) =>
  roles.includes(req.usuario.rol)
    ? next()
    : void res.status(403).json({ error: 'No tenés permiso para hacer esto.' });

// Admin y médico ven datos clínicos, la secretaria no
export const puedeVerDatosClinicos = (usuario: UsuarioSesion): boolean => usuario.rol === 'admin' || usuario.rol === 'medico';
