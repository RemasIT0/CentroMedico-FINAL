/* =====================================================================
   RUTAS DE USUARIOS (solo admin). Empiezan con /api/usuarios
   ---------------------------------------------------------------------
   GET  /                  lista de usuarios
   POST /                  crea un usuario { usuario, correo?, clave, rol, medico_id?, empleado_id? }
   PUT  /:id               cambia nombre de usuario, correo, rol, activo y vínculo con médico/empleado
   PATCH /:id/acceso       bloquea o devuelve el acceso al panel { activo } (nunca a un admin)
   POST /:id/clave         le asigna una contraseña nueva (si la olvidó)

   BLOQUEAR EL ACCESO: el usuario no se borra (queda su historial), pero no
   puede entrar más. Si tenía la sesión abierta, la pierde en su próximo
   pedido (requiereSesion vuelve a leer el usuario cada vez).
   A un administrador NO se le puede bloquear el acceso: así nunca queda el
   panel sin nadie que pueda administrarlo. Si hace falta, primero se le
   cambia el rol.
   GET  /:id/actividad     historial de lo que hizo ese usuario (lo más nuevo primero)
   ===================================================================== */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import * as usuariosBD from '../consultas-bd/usuarios.ts';
import { registrar, listarDeUsuario } from '../consultas-bd/actividad.ts';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.ts';
import type { Reglas } from '../utilidades/validar.ts';

const rutas = Router();

const CAMPOS_ROL = {
  rol: { tipo: 'opcion', valores: ['admin', 'medico', 'secretaria'], obligatorio: true },
  medico_id: { tipo: 'entero', min: 1, nombre: 'médico' },
  empleado_id: { tipo: 'entero', min: 1, nombre: 'empleado' },
} as const satisfies Reglas;

const CAMPOS_CUENTA = {
  usuario: { tipo: 'usuario', obligatorio: true, nombre: 'nombre de usuario' },
  correo: { tipo: 'correo' },   // opcional: si lo tiene, también puede entrar con el correo
} as const satisfies Reglas;

async function controlarVinculo(
  { rol, medico_id, empleado_id }: { rol: string; medico_id: number | null; empleado_id: number | null },
  usuarioId: number | null = null,
) {
  if (rol === 'medico' && !medico_id) throw new ErrorDeDatos('Un usuario médico tiene que estar vinculado a su ficha de médico.');
  if (medico_id && empleado_id) throw new ErrorDeDatos('Vinculalo a un médico o a un empleado, no a los dos.');
  // Cada persona tiene un solo usuario: no se le "roba" la ficha a otro usuario
  if (medico_id || empleado_id) {
    const otro = await usuariosBD.usuarioDeLaFicha({ medicoId: medico_id, empleadoId: empleado_id }, usuarioId);
    if (otro) throw new ErrorDeDatos(`Esa persona ya tiene usuario para el panel: ${otro}.`, 409);
  }
}

function controlarClave(clave: string) {
  if (clave.length < 8) throw new ErrorDeDatos('La contraseña debe tener al menos 8 caracteres.');
}

rutas.get('/', async (req, res) => res.json(await usuariosBD.listar()));

rutas.post('/', async (req, res) => {
  const datos = leerCampos(req.body, {
    ...CAMPOS_CUENTA,
    clave: { tipo: 'texto', max: 100, obligatorio: true, nombre: 'contraseña' },
    ...CAMPOS_ROL,
  });
  await controlarVinculo(datos);
  controlarClave(datos.clave);
  const usuario = await usuariosBD.crear({
    usuario: datos.usuario, correo: datos.correo, claveHash: await bcrypt.hash(datos.clave, 10), rol: datos.rol,
    medicoId: datos.medico_id, empleadoId: datos.empleado_id,
  });
  await registrar(req.usuario.id, 'crear', 'usuarios', usuario.id, `Rol: ${datos.rol}`);
  res.status(201).json(usuario);
});

rutas.put('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  const datos = leerCampos(req.body, { ...CAMPOS_CUENTA, ...CAMPOS_ROL, activo: { tipo: 'booleano' } });
  await controlarVinculo(datos, id);
  if (id === req.usuario.id && (datos.rol !== 'admin' || !datos.activo)) {
    throw new ErrorDeDatos('No podés quitarte el rol de admin ni desactivarte a vos mismo.');
  }
  if (datos.rol === 'admin' && !datos.activo) throw new ErrorDeDatos(NO_SE_BLOQUEA_ADMIN, 403);
  await usuariosBD.modificar(id, {
    usuario: datos.usuario, correo: datos.correo, rol: datos.rol, activo: datos.activo, medicoId: datos.medico_id, empleadoId: datos.empleado_id,
  });
  await registrar(req.usuario.id, 'modificar', 'usuarios', id, `Rol: ${datos.rol}, activo: ${datos.activo}`);
  res.json({ ok: true });
});

const NO_SE_BLOQUEA_ADMIN = 'A un administrador no se le puede bloquear el acceso. Si hace falta, primero cambiale el rol.';

rutas.patch('/:id/acceso', async (req, res) => {
  const id = leerId(req.params.id);
  const { activo } = leerCampos(req.body, { activo: { tipo: 'booleano', obligatorio: true } });
  const usuario = await usuariosBD.rolDe(id);
  if (!usuario) throw new ErrorDeDatos('El usuario no existe.', 404);
  if (!activo && usuario.rol === 'admin') throw new ErrorDeDatos(NO_SE_BLOQUEA_ADMIN, 403);
  await usuariosBD.cambiarAcceso(id, activo);
  await registrar(req.usuario.id, 'modificar', 'usuarios', id, activo ? 'Acceso al panel devuelto' : 'Acceso al panel bloqueado');
  res.json({ ok: true });
});

rutas.post('/:id/clave', async (req, res) => {
  const id = leerId(req.params.id);
  const { clave } = leerCampos(req.body, { clave: { tipo: 'texto', max: 100, obligatorio: true, nombre: 'contraseña' } });
  controlarClave(clave);
  await usuariosBD.cambiarClave(id, await bcrypt.hash(clave, 10));
  await registrar(req.usuario.id, 'modificar', 'usuarios', id, 'Contraseña reasignada por el admin');
  res.json({ ok: true });
});

rutas.get('/:id/actividad', async (req, res) => {
  res.json(await listarDeUsuario(leerId(req.params.id)));
});

export default rutas;
