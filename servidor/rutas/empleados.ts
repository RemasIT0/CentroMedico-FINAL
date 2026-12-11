// Rutas de empleados (/api/empleados, solo admin)
import { Router } from 'express';
import * as empleadosBD from '../consultas-bd/empleados.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.ts';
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

// Lista de empleados
rutas.get('/', async (req, res) => res.json(await empleadosBD.listar()));

// Alta de empleado
rutas.post('/', async (req, res) => {
  const empleado = await empleadosBD.crear(leerCampos(req.body, CAMPOS_EMPLEADO));
  await registrar(req.usuario.id, 'crear', 'empleados', empleado.id);
  res.status(201).json(empleado);
});

// Modificar empleado
rutas.put('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  await empleadosBD.modificar(id, leerCampos(req.body, CAMPOS_EMPLEADO));
  await registrar(req.usuario.id, 'modificar', 'empleados', id);
  res.json({ ok: true });
});

// Borrar empleado: hay que decir el motivo, que queda en el registro de actividad
rutas.delete('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  const { motivo } = leerCampos(req.body, { motivo: { tipo: 'texto', max: 300, obligatorio: true } });
  if (motivo.length < 5) throw new ErrorDeDatos('Escribí un motivo un poco más claro (al menos 5 letras).');

  const empleado = await empleadosBD.obtener(id);
  if (!empleado) throw new ErrorDeDatos('El empleado no existe.', 404);
  if (empleado.usuario_id === req.usuario.id) throw new ErrorDeDatos('No podés borrar tu propia ficha de empleado.', 403);
  if (empleado.usuario_rol === 'admin') {
    throw new ErrorDeDatos('Esta persona entra al panel como administrador. Primero cambiale el rol en Usuarios.', 403);
  }

  // si usaba el panel, se le bloquea el acceso (su historial se conserva)
  await empleadosBD.eliminar(id, empleado.usuario_id);
  await registrar(req.usuario.id, 'eliminar', 'empleados', id, `${empleado.nombre} ${empleado.apellido} · Motivo: ${motivo}`);
  if (empleado.usuario_id) await registrar(req.usuario.id, 'modificar', 'usuarios', empleado.usuario_id, 'Acceso al panel bloqueado');
  res.json({ ok: true, acceso_bloqueado: Boolean(empleado.usuario_id) });
});

export default rutas;
