/* =====================================================================
   RUTAS DE USUARIOS (solo admin). Empiezan con /api/usuarios
   ---------------------------------------------------------------------
   GET  /                  lista de usuarios
   POST /                  crea un usuario { correo, clave, rol, medico_id?, empleado_id? }
   PUT  /:id               cambia rol, activo y vínculo con médico/empleado
   POST /:id/clave         le asigna una contraseña nueva (si la olvidó)
   GET  /:id/actividad     historial de lo que hizo ese usuario (lo más nuevo primero)
   ===================================================================== */
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import * as usuariosBD from '../consultas-bd/usuarios.js';
import { registrar, listarDeUsuario } from '../consultas-bd/actividad.js';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.js';

const rutas = Router();

const CAMPOS_ROL = {
  rol: { tipo: 'opcion', valores: ['admin', 'medico', 'secretaria'], obligatorio: true },
  medico_id: { tipo: 'entero', min: 1, nombre: 'médico' },
  empleado_id: { tipo: 'entero', min: 1, nombre: 'empleado' },
};

function controlarVinculo({ rol, medico_id, empleado_id }) {
  if (rol === 'medico' && !medico_id) throw new ErrorDeDatos('Un usuario médico tiene que estar vinculado a su ficha de médico.');
  if (medico_id && empleado_id) throw new ErrorDeDatos('Vinculalo a un médico o a un empleado, no a los dos.');
}

function controlarClave(clave) {
  if (clave.length < 8) throw new ErrorDeDatos('La contraseña debe tener al menos 8 caracteres.');
}

rutas.get('/', async (req, res) => res.json(await usuariosBD.listar()));

rutas.post('/', async (req, res) => {
  const datos = leerCampos(req.body, {
    correo: { tipo: 'correo', obligatorio: true },
    clave: { tipo: 'texto', max: 100, obligatorio: true, nombre: 'contraseña' },
    ...CAMPOS_ROL,
  });
  controlarVinculo(datos);
  controlarClave(datos.clave);
  const usuario = await usuariosBD.crear({
    correo: datos.correo, claveHash: await bcrypt.hash(datos.clave, 10), rol: datos.rol,
    medicoId: datos.medico_id, empleadoId: datos.empleado_id,
  });
  await registrar(req.usuario.id, 'crear', 'usuarios', usuario.id, `Rol: ${datos.rol}`);
  res.status(201).json(usuario);
});

rutas.put('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  const datos = leerCampos(req.body, { ...CAMPOS_ROL, activo: { tipo: 'booleano' } });
  controlarVinculo(datos);
  if (id === req.usuario.id && (datos.rol !== 'admin' || !datos.activo)) {
    throw new ErrorDeDatos('No podés quitarte el rol de admin ni desactivarte a vos mismo.');
  }
  await usuariosBD.modificar(id, {
    rol: datos.rol, activo: datos.activo, medicoId: datos.medico_id, empleadoId: datos.empleado_id,
  });
  await registrar(req.usuario.id, 'modificar', 'usuarios', id, `Rol: ${datos.rol}, activo: ${datos.activo}`);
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
