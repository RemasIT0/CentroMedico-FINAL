/* =====================================================================
   RUTAS DE LISTAS DE REFERENCIA. Empiezan con /api
   ---------------------------------------------------------------------
   GET  /obras-sociales        (todos)     POST / PUT /obras-sociales/:id  (admin)
   GET  /localidades           (todos)     POST /localidades          (admin, secretaria)
   GET  /especialidades        (todos)     POST /especialidades       (admin)
   GET  /actividad             últimos movimientos del sistema        (admin)
   ===================================================================== */
import { Router } from 'express';
import * as listasBD from '../consultas-bd/listas.ts';
import { registrar, listarRecientes } from '../consultas-bd/actividad.ts';
import { permitir } from '../seguridad/sesion.ts';
import { leerCampos, leerId } from '../utilidades/validar.ts';

const rutas = Router();

// --- Obras sociales ---
rutas.get('/obras-sociales', async (req, res) => res.json(await listasBD.listarObrasSociales()));

rutas.post('/obras-sociales', permitir('admin'), async (req, res) => {
  const { nombre } = leerCampos(req.body, { nombre: { tipo: 'texto', max: 150, obligatorio: true } });
  const obraSocial = await listasBD.crearObraSocial(nombre);
  await registrar(req.usuario.id, 'crear', 'obras_sociales', obraSocial.id);
  res.status(201).json(obraSocial);
});

rutas.put('/obras-sociales/:id', permitir('admin'), async (req, res) => {
  const id = leerId(req.params.id);
  const datos = leerCampos(req.body, {
    nombre: { tipo: 'texto', max: 150, obligatorio: true },
    activa: { tipo: 'booleano', porDefecto: true },
  });
  await listasBD.modificarObraSocial(id, datos);
  await registrar(req.usuario.id, 'modificar', 'obras_sociales', id);
  res.json({ ok: true });
});

// --- Localidades ---
rutas.get('/localidades', async (req, res) => res.json(await listasBD.listarLocalidades()));

rutas.post('/localidades', permitir('admin', 'secretaria'), async (req, res) => {
  const datos = leerCampos(req.body, {
    nombre: { tipo: 'texto', max: 100, obligatorio: true },
    provincia: { tipo: 'texto', max: 100, obligatorio: true },
    codigo_postal: { tipo: 'texto', max: 10, nombre: 'código postal' },
  });
  const localidad = await listasBD.crearLocalidad(datos);
  await registrar(req.usuario.id, 'crear', 'localidades', localidad.id);
  res.status(201).json(localidad);
});

// --- Especialidades ---
rutas.get('/especialidades', async (req, res) => res.json(await listasBD.listarEspecialidades()));

rutas.post('/especialidades', permitir('admin'), async (req, res) => {
  const { nombre } = leerCampos(req.body, { nombre: { tipo: 'texto', max: 100, obligatorio: true } });
  const especialidad = await listasBD.crearEspecialidad(nombre);
  await registrar(req.usuario.id, 'crear', 'especialidades', especialidad.id);
  res.status(201).json(especialidad);
});

// --- Registro de actividad ---
rutas.get('/actividad', permitir('admin'), async (req, res) => res.json(await listarRecientes()));

export default rutas;
