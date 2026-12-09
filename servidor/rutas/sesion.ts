/* =====================================================================
   RUTAS DE SESIÓN: entrar y salir del panel. Empiezan con /api/sesion
   ---------------------------------------------------------------------
   POST /ingresar   { usuario, clave }  abre la sesión (usuario = nombre de usuario o correo)
   POST /salir                         cierra la sesión
   GET  /yo                            datos del usuario con sesión abierta
   POST /cambiar-clave { claveActual, claveNueva }
   ===================================================================== */
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import * as usuariosBD from '../consultas-bd/usuarios.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { abrirSesion, cerrarSesion, requiereSesion } from '../seguridad/sesion.ts';
import { leerCampos, ErrorDeDatos } from '../utilidades/validar.ts';

const rutas = Router();

// Hash de una contraseña cualquiera: se usa cuando el usuario no existe, para que
// la respuesta tarde lo mismo y no revele qué usuarios están registrados
const HASH_DE_RELLENO = bcrypt.hashSync('usuario-inexistente', 10);

// Máximo 10 intentos cada 15 minutos por dirección IP (frena a quien prueba contraseñas)
const limiteIntentos = rateLimit({
  windowMs: 15 * 60_000, limit: 10, skipSuccessfulRequests: true,
  message: { error: 'Demasiados intentos fallidos. Esperá 15 minutos.' },
});

rutas.post('/ingresar', limiteIntentos, async (req, res) => {
  // "correo" se acepta también, por compatibilidad con versiones anteriores del panel
  const { usuario: quien, clave } = leerCampos({ ...req.body, usuario: req.body?.usuario ?? req.body?.correo }, {
    usuario: { tipo: 'texto', max: 150, obligatorio: true, nombre: 'usuario' },
    clave: { tipo: 'texto', max: 100, obligatorio: true, nombre: 'contraseña' },
  });

  const usuario = await usuariosBD.buscarParaIngresar(quien);
  const claveCorrecta = await bcrypt.compare(clave, usuario?.clave_hash || HASH_DE_RELLENO);
  if (!usuario || !claveCorrecta || !usuario.activo) {
    throw new ErrorDeDatos('Usuario o contraseña incorrectos.', 401);
  }

  abrirSesion(res, usuario.id);
  await registrar(usuario.id, 'ingresar', 'usuarios', usuario.id);
  res.json(await usuariosBD.buscarParaSesion(usuario.id));
});

rutas.post('/salir', (req, res) => {
  cerrarSesion(res);
  res.json({ ok: true });
});

rutas.get('/yo', requiereSesion, (req, res) => res.json(req.usuario));

rutas.post('/cambiar-clave', requiereSesion, async (req, res) => {
  const { claveActual, claveNueva } = leerCampos(req.body, {
    claveActual: { tipo: 'texto', max: 100, obligatorio: true, nombre: 'contraseña actual' },
    claveNueva: { tipo: 'texto', max: 100, obligatorio: true, nombre: 'contraseña nueva' },
  });
  if (claveNueva.length < 8) throw new ErrorDeDatos('La contraseña nueva debe tener al menos 8 caracteres.');

  const usuario = await usuariosBD.buscarClave(req.usuario.id);
  if (!usuario || !(await bcrypt.compare(claveActual, usuario.clave_hash))) {
    throw new ErrorDeDatos('La contraseña actual no es correcta.');
  }
  await usuariosBD.cambiarClave(req.usuario.id, await bcrypt.hash(claveNueva, 10));
  await registrar(req.usuario.id, 'modificar', 'usuarios', req.usuario.id, 'Cambió su contraseña');
  res.json({ ok: true });
});

export default rutas;
