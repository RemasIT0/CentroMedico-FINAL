/* =====================================================================
   RUTAS DE TURNOS (panel). Empiezan con /api/turnos
   ---------------------------------------------------------------------
   GET   /?fecha=&medico_id=   turnos de un día (el médico solo ve los suyos)
   GET   /resumen?fecha=       cuántos turnos hay en cada estado
   GET   /cupos?medico_id=&fecha=  cupos del día y cuáles están libres (el médico, solo los suyos)
   POST  /                     da un turno               (admin, secretaria)
   PATCH /:id/estado           cambia el estado (llegó, atendiendo, no vino...)
   POST  /:id/reprogramar      lo pasa a otro día u horario del mismo médico (admin, secretaria)
   POST  /:id/consulta         el médico registra la consulta y cierra el turno
   ===================================================================== */
import { Router } from 'express';
import * as turnosBD from '../consultas-bd/turnos.js';
import * as medicosBD from '../consultas-bd/medicos.js';
import * as pacientesBD from '../consultas-bd/pacientes.js';
import { crearConsulta } from '../consultas-bd/historial-clinico.js';
import { registrar } from '../consultas-bd/actividad.js';
import { enTransaccion } from '../conexion-bd.js';
import { cuposDelDia, verificarCupoLibre } from '../logica/cupos.js';
import { permitir } from '../seguridad/sesion.js';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.js';
import { fechaDeHoy } from '../utilidades/fechas.js';

const rutas = Router();

const ESTADOS = ['pendiente', 'en_espera', 'atendiendo', 'atendido', 'ausente', 'cancelado'];

// Qué estados puede poner cada rol
const ESTADOS_PERMITIDOS = {
  admin: ESTADOS,
  secretaria: ['pendiente', 'en_espera', 'ausente', 'cancelado'], // recepción: llegó, no vino, cancelar
  medico: ['en_espera', 'atendiendo', 'atendido', 'ausente'],     // consultorio: llamar, terminar
};

// El médico solo trabaja con SUS turnos: se fuerza su propio id
function medicoQuePuedeVer(usuario, medicoPedido) {
  if (usuario.rol !== 'medico') return medicoPedido;
  if (!usuario.medico_id) throw new ErrorDeDatos('Tu usuario no está vinculado a ningún médico. Pedíselo al administrador.', 403);
  return usuario.medico_id;
}

async function turnoAccesible(usuario, id) {
  const turno = await turnosBD.obtener(id);
  if (!turno) throw new ErrorDeDatos('El turno no existe.', 404);
  if (usuario.rol === 'medico' && turno.medico_id !== usuario.medico_id) {
    throw new ErrorDeDatos('Ese turno no es tuyo.', 403);
  }
  return turno;
}

rutas.get('/', async (req, res) => {
  const filtros = leerCampos(req.query, {
    fecha: { tipo: 'fecha' },
    medico_id: { tipo: 'entero', min: 1 },
  });
  const turnos = await turnosBD.listar({
    fecha: filtros.fecha || fechaDeHoy(),
    medicoId: medicoQuePuedeVer(req.usuario, filtros.medico_id),
  });
  res.json(turnos);
});

rutas.get('/resumen', async (req, res) => {
  const { fecha, medico_id } = leerCampos(req.query, { fecha: { tipo: 'fecha' }, medico_id: { tipo: 'entero', min: 1 } });
  res.json(await turnosBD.resumenDelDia(fecha || fechaDeHoy(), medicoQuePuedeVer(req.usuario, medico_id)));
});

rutas.get('/cupos', async (req, res) => {
  const { medico_id, fecha } = leerCampos(req.query, {
    medico_id: { tipo: 'entero', obligatorio: true, nombre: 'médico' },
    fecha: { tipo: 'fecha', obligatorio: true },
  });
  const medico = await medicosBD.obtener(medicoQuePuedeVer(req.usuario, medico_id));
  if (!medico || !medico.activo) throw new ErrorDeDatos('Médico no encontrado.', 404);
  res.json(await cuposDelDia(medico, fecha));
});

rutas.post('/', permitir('admin', 'secretaria'), async (req, res) => {
  const datos = leerCampos(req.body, {
    paciente_id: { tipo: 'entero', obligatorio: true, nombre: 'paciente' },
    medico_id: { tipo: 'entero', obligatorio: true, nombre: 'médico' },
    especialidad_id: { tipo: 'entero', nombre: 'especialidad' },
    fecha: { tipo: 'fecha', obligatorio: true },
    hora: { tipo: 'hora', obligatorio: true },
  });
  const medico = await medicosBD.obtener(datos.medico_id);
  if (!medico || !medico.activo) throw new ErrorDeDatos('Médico no encontrado.', 404);
  if (!(await pacientesBD.obtener(datos.paciente_id))) throw new ErrorDeDatos('Paciente no encontrado.', 404);

  // Si no se eligió especialidad y el médico tiene una sola, se usa esa
  const especialidades = await medicosBD.especialidadesDe(medico.id);
  const especialidadId = datos.especialidad_id ?? (especialidades.length === 1 ? especialidades[0].id : null);
  if (especialidadId && !especialidades.some((e) => e.id === especialidadId)) {
    throw new ErrorDeDatos('El médico no atiende esa especialidad.');
  }

  const yaTiene = await turnosBD.horaDelPacienteEseDia(datos.paciente_id, medico.id, datos.fecha);
  if (yaTiene) throw new ErrorDeDatos(`Ese paciente ya tiene turno con este médico ese día, a las ${yaTiene}.`, 409);

  await verificarCupoLibre(medico, datos.fecha, datos.hora);
  const turno = await turnosBD.crear({
    pacienteId: datos.paciente_id, medicoId: medico.id, especialidadId,
    fecha: datos.fecha, hora: datos.hora, origen: 'panel', usuarioId: req.usuario.id,
  });
  await registrar(req.usuario.id, 'crear', 'turnos', turno.id);
  res.status(201).json(turno);
});

rutas.patch('/:id/estado', async (req, res) => {
  const id = leerId(req.params.id);
  const { estado } = leerCampos(req.body, { estado: { tipo: 'opcion', valores: ESTADOS, obligatorio: true } });
  if (!ESTADOS_PERMITIDOS[req.usuario.rol].includes(estado)) {
    throw new ErrorDeDatos('Tu rol no puede poner ese estado.', 403);
  }
  const turno = await turnoAccesible(req.usuario, id);
  if (turno.estado === 'cancelado' && estado !== 'cancelado') {
    throw new ErrorDeDatos('El turno está cancelado: su horario pudo haberse dado a otro paciente. Dá un turno nuevo.', 409);
  }
  // Un turno atendido ya pasó: solo el admin puede corregirlo, y solo si no tiene consulta registrada
  if (turno.estado === 'atendido' && estado !== 'atendido') {
    if (req.usuario.rol !== 'admin') throw new ErrorDeDatos('Ese paciente ya fue atendido: el turno no se puede cambiar.', 409);
    if (await turnosBD.tieneConsulta(id)) throw new ErrorDeDatos('Ese turno tiene una consulta registrada: no se puede cambiar su estado.', 409);
  }
  // Mientras está en el consultorio, el estado lo maneja el médico
  if (turno.estado === 'atendiendo' && req.usuario.rol === 'secretaria') {
    throw new ErrorDeDatos('El paciente está en el consultorio: el médico es quien termina el turno.', 409);
  }
  await enTransaccion((bd) => turnosBD.cambiarEstado(bd, id, estado));
  await registrar(req.usuario.id, 'modificar', 'turnos', id, `Estado: ${turno.estado} -> ${estado}`);
  res.json({ ok: true });
});

// Mover un turno a otro día u horario del MISMO médico, sin anularlo y dar otro.
// Se puede con turnos por venir ("pendiente") y con los que no vinieron ("ausente").
const SE_PUEDEN_REPROGRAMAR = ['pendiente', 'ausente'];

rutas.post('/:id/reprogramar', permitir('admin', 'secretaria'), async (req, res) => {
  const id = leerId(req.params.id);
  const { fecha, hora } = leerCampos(req.body, {
    fecha: { tipo: 'fecha', obligatorio: true },
    hora: { tipo: 'hora', obligatorio: true },
  });
  const turno = await turnosBD.obtener(id);
  if (!turno) throw new ErrorDeDatos('El turno no existe.', 404);
  if (!SE_PUEDEN_REPROGRAMAR.includes(turno.estado)) {
    const porque = {
      en_espera: 'el paciente ya llegó y está en la sala de espera',
      atendiendo: 'el paciente está en el consultorio',
      atendido: 'el paciente ya fue atendido',
      cancelado: 'el turno está anulado (dale un turno nuevo)',
    }[turno.estado];
    throw new ErrorDeDatos(`No se puede reprogramar: ${porque}.`, 409);
  }
  if (turno.fecha === fecha && turno.hora === hora) throw new ErrorDeDatos('Elegí un día u horario distinto al que ya tiene.');

  const medico = await medicosBD.obtener(turno.medico_id);
  if (!medico?.activo) throw new ErrorDeDatos('El médico ya no está activo: anulá el turno y dale uno con otro médico.', 409);

  const yaTiene = await turnosBD.horaDelPacienteEseDia(turno.paciente_id, medico.id, fecha, id);
  if (yaTiene) throw new ErrorDeDatos(`Ese paciente ya tiene otro turno con este médico ese día, a las ${yaTiene}.`, 409);

  await verificarCupoLibre(medico, fecha, hora);
  await turnosBD.reprogramar(id, fecha, hora);
  await registrar(req.usuario.id, 'reprogramar', 'turnos', id, `${turno.fecha} ${turno.hora} -> ${fecha} ${hora}`);
  res.json({ ok: true, fecha, hora });
});

// El médico (o el admin) registra lo que pasó en la consulta y el turno queda "atendido"
rutas.post('/:id/consulta', permitir('admin', 'medico'), async (req, res) => {
  const id = leerId(req.params.id);
  const turno = await turnoAccesible(req.usuario, id);
  if (turno.estado === 'cancelado') throw new ErrorDeDatos('El turno está cancelado.', 409);

  const datos = leerCampos(req.body, {
    motivo: { tipo: 'texto', max: 2000 },
    diagnostico: { tipo: 'texto', max: 4000, nombre: 'diagnóstico' },
    indicaciones: { tipo: 'texto', max: 4000 },
    notas: { tipo: 'texto', max: 4000 },
  });
  if (!datos.motivo && !datos.diagnostico && !datos.indicaciones && !datos.notas) {
    throw new ErrorDeDatos('Escribí al menos un dato de la consulta.');
  }

  // Las dos cosas juntas: si una falla, no se guarda ninguna
  const consulta = await enTransaccion(async (bd) => {
    const nueva = await crearConsulta(bd, {
      turnoId: id, pacienteId: turno.paciente_id, medicoId: turno.medico_id, ...datos,
    });
    await turnosBD.cambiarEstado(bd, id, 'atendido');
    return nueva;
  });
  await registrar(req.usuario.id, 'crear', 'consultas', consulta.id);
  res.status(201).json(consulta);
});

export default rutas;
