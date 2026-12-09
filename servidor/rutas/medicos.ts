/* =====================================================================
   RUTAS DE MÉDICOS (panel). Empiezan con /api/medicos
   ---------------------------------------------------------------------
   GET    /                        lista de médicos
   GET    /:id                     ficha: datos, especialidades, horarios y ausencias
   POST   /                        crea un médico                    (admin)
   PUT    /:id                     modifica sus datos                (admin)
   PUT    /:id/horarios            reemplaza sus horarios (cupos)    (admin)
   PUT    /:id/indicaciones        texto para sus pacientes          (admin o el propio médico)
   POST   /:id/ausencias           carga vacaciones / licencia       (admin, secretaria)
   DELETE /:id/ausencias/:ausenciaId
   ===================================================================== */
import { Router } from 'express';
import type { Medico } from '../tipos.ts';
import * as medicosBD from '../consultas-bd/medicos.ts';
import * as turnosBD from '../consultas-bd/turnos.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { permitir } from '../seguridad/sesion.ts';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.ts';
import type { Reglas } from '../utilidades/validar.ts';
import { fechaDeHoy, sumarDias } from '../utilidades/fechas.ts';

const rutas = Router();

const CAMPOS_MEDICO = {
  codigo: { tipo: 'texto', max: 60, obligatorio: true, nombre: 'código para la web' },
  titulo: { tipo: 'opcion', valores: ['Dr.', 'Dra.', 'Lic.'], obligatorio: true, nombre: 'título' },
  nombre: { tipo: 'texto', max: 100, obligatorio: true },
  apellido: { tipo: 'texto', max: 100, obligatorio: true },
  dni: { tipo: 'dni', nombre: 'DNI' },
  matricula: { tipo: 'texto', max: 30, nombre: 'matrícula' },
  telefono: { tipo: 'texto', max: 30, nombre: 'teléfono' },
  correo: { tipo: 'correo' },
  foto: { tipo: 'texto', max: 255 },
  nota_publica: { tipo: 'texto', max: 255, nombre: 'nota en la web' },
  indicaciones: { tipo: 'texto', max: 2000 },
  duracion_turno_min: { tipo: 'entero', min: 5, max: 240, obligatorio: true, nombre: 'duración del turno' },
  turnos_online: { tipo: 'booleano', porDefecto: true },
  activo: { tipo: 'booleano', porDefecto: true },
  // Médico que no usa el panel: recepción le hace pasar los pacientes y marca cuando salen
  maneja_recepcion: { tipo: 'booleano', porDefecto: false },
} as const satisfies Reglas;

async function medicoExistente(id: number): Promise<Medico> {
  const medico = await medicosBD.obtener(id);
  if (!medico) throw new ErrorDeDatos('El médico no existe.', 404);
  return medico;
}

function leerMedico(cuerpo: any) {
  const datos = leerCampos(cuerpo, CAMPOS_MEDICO);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(datos.codigo)) {
    throw new ErrorDeDatos('El código para la web solo puede tener minúsculas, números y guiones (ej: juan-perez).');
  }
  const especialidadIds = Array.isArray(cuerpo.especialidad_ids) ? (cuerpo.especialidad_ids as unknown[]).map(Number) : [];
  if (!especialidadIds.length || especialidadIds.some((n) => !Number.isInteger(n))) {
    throw new ErrorDeDatos('Elegí al menos una especialidad.');
  }
  return { datos, especialidadIds };
}

rutas.get('/', async (req, res) => res.json(await medicosBD.listar()));

rutas.get('/:id', async (req, res) => {
  const medico = await medicoExistente(leerId(req.params.id));
  res.json({
    ...medico,
    especialidades: await medicosBD.especialidadesDe(medico.id),
    horarios: await medicosBD.horariosDe(medico.id),
    ausencias: await medicosBD.ausenciasVigentesDe(medico.id, fechaDeHoy()),
    // Cuánto duran de verdad sus consultas (últimos 60 días), para ajustar la duración del turno
    duracion_real: await turnosBD.duracionReal(medico.id, sumarDias(fechaDeHoy(), -60)),
    // Solo el admin ve con qué usuario entra el médico al panel
    ...(req.usuario.rol === 'admin' && { acceso: await medicosBD.accesoAlPanel(medico.id) }),
  });
});

rutas.post('/', permitir('admin'), async (req, res) => {
  const { datos, especialidadIds } = leerMedico(req.body);
  const id = await medicosBD.guardar(null, datos, especialidadIds);
  await registrar(req.usuario.id, 'crear', 'medicos', id);
  res.status(201).json({ id });
});

rutas.put('/:id', permitir('admin'), async (req, res) => {
  const medico = await medicoExistente(leerId(req.params.id));
  const { datos, especialidadIds } = leerMedico(req.body);
  await medicosBD.guardar(medico.id, datos, especialidadIds);
  await registrar(req.usuario.id, 'modificar', 'medicos', medico.id);
  res.json({ ok: true });
});

// "Hoy lo maneja recepción": cambio solo por HOY (mañana vuelve a lo habitual del médico).
// Recibe { maneja_recepcion: true | false }
rutas.put('/:id/manejo-de-hoy', permitir('admin', 'secretaria'), async (req, res) => {
  const medico = await medicoExistente(leerId(req.params.id));
  const { maneja_recepcion: valor } = leerCampos(req.body, { maneja_recepcion: { tipo: 'booleano', obligatorio: true } });
  await medicosBD.cambiarManejoDelDia(medico.id, fechaDeHoy(), valor);
  await registrar(req.usuario.id, 'modificar', 'medicos', medico.id, valor ? 'Hoy el consultorio lo maneja recepción' : 'Hoy el médico usa el panel');
  res.json({ ok: true, maneja_recepcion: valor });
});

// Recibe { horarios: [{ dia_semana: 1, hora_inicio: "16:00", hora_fin: "20:30" }, ...] }
rutas.put('/:id/horarios', permitir('admin'), async (req, res) => {
  const medico = await medicoExistente(leerId(req.params.id));
  if (!Array.isArray(req.body.horarios)) throw new ErrorDeDatos('Faltan los horarios.');
  const horarios = (req.body.horarios as unknown[]).map((h) => {
    const franja = leerCampos(h, {
      dia_semana: { tipo: 'entero', min: 0, max: 6, obligatorio: true, nombre: 'día' },
      hora_inicio: { tipo: 'hora', obligatorio: true, nombre: 'hora de inicio' },
      hora_fin: { tipo: 'hora', obligatorio: true, nombre: 'hora de fin' },
    });
    if (franja.hora_fin <= franja.hora_inicio) throw new ErrorDeDatos('En cada franja, la hora de fin debe ser posterior a la de inicio.');
    return franja;
  });
  await medicosBD.reemplazarHorarios(medico.id, horarios);
  await registrar(req.usuario.id, 'modificar', 'horarios_medico', medico.id, `${horarios.length} franjas`);
  res.json({ ok: true });
});

rutas.put('/:id/indicaciones', async (req, res) => {
  const medico = await medicoExistente(leerId(req.params.id));
  const esElPropioMedico = req.usuario.rol === 'medico' && req.usuario.medico_id === medico.id;
  if (req.usuario.rol !== 'admin' && !esElPropioMedico) throw new ErrorDeDatos('No tenés permiso para hacer esto.', 403);
  const { indicaciones } = leerCampos(req.body, { indicaciones: { tipo: 'texto', max: 2000 } });
  await medicosBD.modificarIndicaciones(medico.id, indicaciones);
  await registrar(req.usuario.id, 'modificar', 'medicos', medico.id, 'Indicaciones para pacientes');
  res.json({ ok: true });
});

rutas.post('/:id/ausencias', permitir('admin', 'secretaria'), async (req, res) => {
  const medico = await medicoExistente(leerId(req.params.id));
  const datos = leerCampos(req.body, {
    fecha_desde: { tipo: 'fecha', obligatorio: true, nombre: 'desde' },
    fecha_hasta: { tipo: 'fecha', obligatorio: true, nombre: 'hasta' },
    motivo: { tipo: 'texto', max: 200 },
  });
  if (datos.fecha_hasta < datos.fecha_desde) throw new ErrorDeDatos('La fecha "hasta" no puede ser anterior a "desde".');
  const ausencia = await medicosBD.crearAusencia(medico.id, datos);
  // En el registro se guarda el id del MÉDICO (la ausencia puede borrarse después)
  const rango = datos.fecha_desde === datos.fecha_hasta ? datos.fecha_desde : `${datos.fecha_desde} al ${datos.fecha_hasta}`;
  await registrar(req.usuario.id, 'crear', 'ausencias_medico', medico.id, rango);
  // Turnos ya dados en esas fechas: hay que avisarles a esos pacientes
  const turnosAfectados = await turnosBD.porAtenderEntre(medico.id, datos.fecha_desde, datos.fecha_hasta);
  res.status(201).json({ ...ausencia, turnos_afectados: turnosAfectados });
});

rutas.delete('/:id/ausencias/:ausenciaId', permitir('admin', 'secretaria'), async (req, res) => {
  const medicoId = leerId(req.params.id);
  const ausenciaId = leerId(req.params.ausenciaId);
  await medicosBD.eliminarAusencia(medicoId, ausenciaId);
  await registrar(req.usuario.id, 'eliminar', 'ausencias_medico', medicoId);
  res.json({ ok: true });
});

export default rutas;
