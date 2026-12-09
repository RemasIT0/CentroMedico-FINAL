/* =====================================================================
   RUTAS DE EMPLEADOS (solo admin). Empiezan con /api/empleados
   ---------------------------------------------------------------------
   GET / · POST / · PUT /:id · DELETE /:id
   ===================================================================== */
import { Router } from 'express';
import * as empleadosBD from '../consultas-bd/empleados.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { leerCampos, leerId } from '../utilidades/validar.ts';
import type { Reglas } from '../utilidades/validar.ts';

const rutas = Router();

const CAMPOS_EMPLEADO = {
  nombre: { tipo: 'texto', max: 100, obligatorio: true },
  apellido: { tipo: 'texto', max: 100, obligatorio: true },
  dni: { tipo: 'dni', nombre: 'DNI' },
  puesto: { tipo: 'texto', max: 60, obligatorio: true },
  telefono: { tipo: 'texto', max: 30, nombre: 'teléfono' },
  correo: { tipo: 'correo' },
  fecha_ingreso: { tipo: 'fecha', nombre: 'fecha de ingreso' },
  activo: { tipo: 'booleano', porDefecto: true },
} as const satisfies Reglas;

rutas.get('/', async (req, res) => res.json(await empleadosBD.listar()));

rutas.post('/', async (req, res) => {
  const empleado = await empleadosBD.crear(leerCampos(req.body, CAMPOS_EMPLEADO));
  await registrar(req.usuario.id, 'crear', 'empleados', empleado.id);
  res.status(201).json(empleado);
});

rutas.put('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  await empleadosBD.modificar(id, leerCampos(req.body, CAMPOS_EMPLEADO));
  await registrar(req.usuario.id, 'modificar', 'empleados', id);
  res.json({ ok: true });
});

rutas.delete('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  await empleadosBD.eliminar(id);
  await registrar(req.usuario.id, 'eliminar', 'empleados', id);
  res.json({ ok: true });
});

export default rutas;
