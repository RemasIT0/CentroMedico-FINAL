/* =====================================================================
   RUTAS DE TURNOS (panel). Empiezan con /api/turnos
   ---------------------------------------------------------------------
   GET   /?fecha=&medico_id=   turnos de un día (el médico solo ve los suyos)
   GET   /resumen?fecha=       cuántos turnos hay en cada estado
   GET   /cupos?medico_id=&fecha=  cupos del día y cuáles están libres (el médico, solo los suyos)
   GET   /dias-libres?medico_id=   días con cupos libres de un médico (próximos 60 días)
   GET   /por-dia?desde=&hasta=    cuántos turnos hay cada día (tira de días de recepción)
   POST  /                     da un turno               (admin, secretaria)
   PATCH /:id/estado           cambia el estado (llegó, atendiendo, no vino...)
   POST  /:id/reprogramar      lo pasa a otro día, horario o médico (admin, secretaria)
   POST  /:id/consulta         el médico registra la consulta y cierra el turno
   ===================================================================== */
import { Router } from 'express';
import type { EstadoTurno, Rol, Turno, UsuarioSesion } from '../tipos.ts';
import * as turnosBD from '../consultas-bd/turnos.ts';
import * as medicosBD from '../consultas-bd/medicos.ts';
import * as pacientesBD from '../consultas-bd/pacientes.ts';
import { crearConsulta } from '../consultas-bd/historial-clinico.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { enTransaccion } from '../conexion-bd.ts';
import { cuposDelDia, diasConCupo, verificarCupoLibre } from '../logica/cupos.ts';
import { permitir } from '../seguridad/sesion.ts';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.ts';
import { fechaDeHoy, horaActual, sumarDias } from '../utilidades/fechas.ts';

const rutas = Router();

const ESTADOS = ['pendiente', 'en_espera', 'atendiendo', 'atendido', 'ausente', 'cancelado'] as const satisfies EstadoTurno[];
const diaMes = (fecha: string) => fecha.split('-').reverse().slice(0, 2).join('/');   // "2026-12-10" -> "10/12"

// Qué estados puede poner cada rol
const ESTADOS_PERMITIDOS: Record<Rol, readonly EstadoTurno[]> = {
  admin: ESTADOS,
  // recepción: llegó, no vino, cancelar; y, con los médicos que no usan el panel, "Hacer pasar" y "Ya salió"
  secretaria: ['pendiente', 'en_espera', 'ausente', 'cancelado', 'atendiendo', 'atendido'],
  medico: ['en_espera', 'atendiendo', 'atendido', 'ausente'],     // consultorio: llamar, terminar
};

// El médico solo trabaja con SUS turnos: se fuerza su propio id
// (si se pidió un médico concreto, devuelve un número; si no, puede ser null = todos)
function medicoQuePuedeVer<T extends number | null>(usuario: UsuarioSesion, medicoPedido: T): T | number {
  if (usuario.rol !== 'medico') return medicoPedido;
  if (!usuario.medico_id) throw new ErrorDeDatos('Tu usuario no está vinculado a ningún médico. Pedíselo al administrador.', 403);
  return usuario.medico_id;
}

async function turnoAccesible(usuario: UsuarioSesion, id: number): Promise<Turno> {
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

rutas.get('/dias-libres', async (req, res) => {
  const { medico_id } = leerCampos(req.query, { medico_id: { tipo: 'entero', obligatorio: true, nombre: 'médico' } });
  const medico = await medicosBD.obtener(medicoQuePuedeVer(req.usuario, medico_id));
  if (!medico || !medico.activo) throw new ErrorDeDatos('Médico no encontrado.', 404);
  res.json(await diasConCupo(medico));
});

// Hasta 3 meses por pedido: alcanza para la tira de días y para buscar el próximo día con turnos
rutas.get('/por-dia', async (req, res) => {
  const { desde, hasta, medico_id } = leerCampos(req.query, {
    desde: { tipo: 'fecha', obligatorio: true },
    hasta: { tipo: 'fecha', obligatorio: true },
    medico_id: { tipo: 'entero', min: 1 },
  });
  if (hasta < desde) throw new ErrorDeDatos('La fecha "hasta" es anterior a "desde".');
  if (hasta > sumarDias(desde, 92)) throw new ErrorDeDatos('Pedí como máximo 3 meses por vez.');
  res.json(await turnosBD.contarPorDia(desde, hasta, medicoQuePuedeVer(req.usuario, medico_id)));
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
  const choca = await turnosBD.turnoQueSeSuperpone(datos.paciente_id, datos.fecha, datos.hora, medico.duracion_turno_min);
  if (choca) throw new ErrorDeDatos(`A esa hora el paciente ya tiene turno con ${choca.medico} (${choca.hora}). Elegí otro horario.`, 409);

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
    // Deshacer una anulación (recepción): se puede mientras el turno no haya pasado
    // y su horario siga libre. Vuelve a quedar "pendiente".
    const deshacer = estado === 'pendiente' && req.usuario.rol !== 'medico' && turno.fecha >= fechaDeHoy();
    if (!deshacer) throw new ErrorDeDatos('El turno está cancelado: su horario pudo haberse dado a otro paciente. Dá un turno nuevo.', 409);
    if (await turnosBD.cupoOcupadoPorOtro(turno.medico_id, turno.fecha, turno.hora, id)) {
      throw new ErrorDeDatos('Ya no se puede deshacer: ese horario se le dio a otro paciente. Dale un turno nuevo.', 409);
    }
    const otraHora = await turnosBD.horaDelPacienteEseDia(turno.paciente_id, turno.medico_id, turno.fecha, id);
    if (otraHora) throw new ErrorDeDatos(`Ya no hace falta deshacer: el paciente ya tiene otro turno con este médico ese día, a las ${otraHora}.`, 409);
    const medico = await medicosBD.obtener(turno.medico_id);
    const choca = medico && await turnosBD.turnoQueSeSuperpone(turno.paciente_id, turno.fecha, turno.hora, medico.duracion_turno_min, id);
    if (choca) throw new ErrorDeDatos(`Ya no se puede deshacer: a esa hora el paciente tiene turno con ${choca.medico} (${choca.hora}).`, 409);
  }
  // Un turno atendido ya pasó: solo el admin puede corregirlo, y solo si no tiene consulta registrada
  if (turno.estado === 'atendido' && estado !== 'atendido') {
    if (req.usuario.rol !== 'admin') throw new ErrorDeDatos('Ese paciente ya fue atendido: el turno no se puede cambiar.', 409);
    if (await turnosBD.tieneConsulta(id)) throw new ErrorDeDatos('Ese turno tiene una consulta registrada: no se puede cambiar su estado.', 409);
  }
  // ¿Ese día el consultorio lo maneja recepción? (médico que no usa el panel)
  const recepcionManeja = await medicosBD.manejaRecepcion(turno.medico_id, turno.fecha);
  if (req.usuario.rol === 'secretaria' && ['atendiendo', 'atendido'].includes(estado) && !recepcionManeja) {
    const medico = await medicosBD.obtener(turno.medico_id);
    throw new ErrorDeDatos(`${medico ? `${medico.titulo} ${medico.nombre} ${medico.apellido}` : "Ese médico"} usa el panel: llama y termina la consulta desde su agenda. Si hoy no lo usa, activá "Hoy lo maneja recepción".`, 403);
  }
  if (req.usuario.rol === 'secretaria' && estado === 'atendido' && turno.estado !== 'atendiendo' && turno.estado !== 'atendido') {
    throw new ErrorDeDatos('Primero hacé pasar al paciente ("Hacer pasar"); "Ya salió" se marca cuando sale del consultorio.', 409);
  }
  // Mientras está en el consultorio, el estado lo maneja el médico
  // (salvo que ese día lo maneje recepción: ahí puede marcar "Ya salió" o volverlo a la sala)
  if (turno.estado === 'atendiendo' && req.usuario.rol === 'secretaria'
      && !(recepcionManeja && ['atendido', 'en_espera'].includes(estado))) {
    throw new ErrorDeDatos('El paciente está en el consultorio: el médico es quien termina el turno.', 409);
  }
  // Los estados del día van con la fecha del turno:
  //   "llegó" y "atendiendo" solo el MISMO día;
  //   "atendido" y "no vino" ese día o después (para corregir el de ayer), nunca antes.
  const hoy = fechaDeHoy();
  if (['en_espera', 'atendiendo'].includes(estado) && turno.estado !== estado && turno.fecha !== hoy) {
    throw new ErrorDeDatos(turno.fecha > hoy
      ? `El turno es para el ${diaMes(turno.fecha)}: la llegada se marca ese día.`
      : `Ese turno era del ${diaMes(turno.fecha)}: ya no se puede marcar la llegada. Si el paciente vino, dale un turno nuevo.`, 409);
  }
  if (['atendido', 'ausente'].includes(estado) && turno.fecha > hoy) {
    throw new ErrorDeDatos(`El turno es para el ${diaMes(turno.fecha)}: todavía no llegó ese día.`, 409);
  }
  // "No vino" solo tiene sentido para alguien que NO llegó y cuyo horario YA pasó
  if (estado === 'ausente' && turno.estado !== 'ausente') {
    if (turno.estado === 'en_espera') {
      throw new ErrorDeDatos('El paciente ya llegó y está en la sala de espera: no se puede marcar "No vino". Si se fue sin atenderse, en recepción primero se deshace la llegada.', 409);
    }
    if (turno.estado !== 'pendiente') throw new ErrorDeDatos('"No vino" se marca solo en un turno que todavía no fue atendido.', 409);
    if (turno.fecha === hoy && turno.hora > horaActual()) {
      throw new ErrorDeDatos(`Todavía no es la hora del turno (${turno.hora}): "No vino" se marca cuando ya pasó. Si el paciente avisó que no viene, anulá el turno.`, 409);
    }
  }
  // Un paciente por vez en el consultorio: antes de llamar al siguiente hay que terminar con el anterior
  if (estado === 'atendiendo') {
    const adentro = await turnosBD.enConsultaCon(turno.medico_id, id);
    if (adentro) {
      throw new ErrorDeDatos(`Todavía está en consulta ${adentro.paciente_apellido}, ${adentro.paciente_nombre} (${adentro.hora}). Terminá con ese paciente antes de llamar al siguiente.`, 409);
    }
  }
  await enTransaccion((bd) => turnosBD.cambiarEstado(bd, id, estado, req.usuario.rol === 'medico' ? 'medico' : 'recepcion'));
  await registrar(req.usuario.id, 'modificar', 'turnos', id, `Estado: ${turno.estado} -> ${estado}`);
  res.json({ ok: true });
});

// Mover un turno a otro día, horario o MÉDICO, sin anularlo y dar otro.
// Si cambia de médico, la especialidad se mantiene si el nuevo la atiende; si atiende
// una sola, se usa esa; si atiende varias, hay que elegirla (especialidad_id).
// Se puede con turnos por venir ("pendiente") y con los que no vinieron ("ausente").
const SE_PUEDEN_REPROGRAMAR: EstadoTurno[] = ['pendiente', 'ausente'];

rutas.post('/:id/reprogramar', permitir('admin', 'secretaria'), async (req, res) => {
  const id = leerId(req.params.id);
  const { fecha, hora, medico_id: medicoPedido, especialidad_id: especialidadPedida } = leerCampos(req.body, {
    fecha: { tipo: 'fecha', obligatorio: true },
    hora: { tipo: 'hora', obligatorio: true },
    medico_id: { tipo: 'entero', min: 1, nombre: 'médico' },
    especialidad_id: { tipo: 'entero', min: 1, nombre: 'especialidad' },
  });
  const turno = await turnosBD.obtener(id);
  if (!turno) throw new ErrorDeDatos('El turno no existe.', 404);
  if (!SE_PUEDEN_REPROGRAMAR.includes(turno.estado)) {
    const porque: Partial<Record<EstadoTurno, string>> = {
      en_espera: 'el paciente ya llegó y está en la sala de espera',
      atendiendo: 'el paciente está en el consultorio',
      atendido: 'el paciente ya fue atendido',
      cancelado: 'el turno está anulado (dale un turno nuevo)',
    };
    throw new ErrorDeDatos(`No se puede reprogramar: ${porque[turno.estado]}.`, 409);
  }
  const medico = await medicosBD.obtener(medicoPedido ?? turno.medico_id);
  if (!medico) throw new ErrorDeDatos('Médico no encontrado.', 404);
  const cambiaDeMedico = medico.id !== turno.medico_id;
  if (!medico.activo) {
    throw new ErrorDeDatos(cambiaDeMedico ? 'Ese médico no está activo.' : 'El médico ya no está activo: elegí otro médico para este turno.', 409);
  }
  if (!cambiaDeMedico && turno.fecha === fecha && turno.hora === hora) throw new ErrorDeDatos('Elegí un día u horario distinto al que ya tiene.');

  let especialidadId = turno.especialidad_id;
  if (cambiaDeMedico || especialidadPedida) {
    const delMedico = await medicosBD.especialidadesDe(medico.id);
    const atiende = (eid: number | null) => delMedico.some((e) => e.id === eid);
    especialidadId = especialidadPedida
      ?? (atiende(turno.especialidad_id) ? turno.especialidad_id : delMedico.length === 1 ? delMedico[0].id : null);
    if (!especialidadId) throw new ErrorDeDatos('Ese médico atiende varias especialidades: elegí una.');
    if (!atiende(especialidadId)) throw new ErrorDeDatos('El médico no atiende esa especialidad.');
  }

  const yaTiene = await turnosBD.horaDelPacienteEseDia(turno.paciente_id, medico.id, fecha, id);
  if (yaTiene) throw new ErrorDeDatos(`Ese paciente ya tiene otro turno con este médico ese día, a las ${yaTiene}.`, 409);
  const choca = await turnosBD.turnoQueSeSuperpone(turno.paciente_id, fecha, hora, medico.duracion_turno_min, id);
  if (choca) throw new ErrorDeDatos(`A esa hora el paciente ya tiene turno con ${choca.medico} (${choca.hora}). Elegí otro horario.`, 409);

  await verificarCupoLibre(medico, fecha, hora);
  await turnosBD.reprogramar(id, { fecha, hora, medicoId: medico.id, especialidadId });
  const conQuien = cambiaDeMedico ? ` con ${medico.titulo} ${medico.apellido}` : '';
  await registrar(req.usuario.id, 'reprogramar', 'turnos', id, `${turno.fecha} ${turno.hora} -> ${fecha} ${hora}${conQuien}`);
  res.json({ ok: true, fecha, hora, medico_id: medico.id });
});

// El médico (o el admin) registra lo que pasó en la consulta y el turno queda "atendido"
rutas.post('/:id/consulta', permitir('admin', 'medico'), async (req, res) => {
  const id = leerId(req.params.id);
  const turno = await turnoAccesible(req.usuario, id);
  // La consulta se registra con el paciente en el consultorio (después de "Llamar").
  // Si el médico apretó "Terminar sin registrar", todavía puede cargarla ese MISMO día.
  const cargaTardia = turno.estado === 'atendido' && turno.fecha === fechaDeHoy() && !(await turnosBD.tieneConsulta(id));
  if (turno.estado === 'atendido' && !cargaTardia) {
    throw new ErrorDeDatos(turno.fecha === fechaDeHoy() || (await turnosBD.tieneConsulta(id))
      ? 'Ese turno ya tiene su consulta registrada.'
      : 'La consulta de un turno terminado sin registrar se puede cargar solo el mismo día.', 409);
  }
  if (turno.estado !== 'atendiendo' && !cargaTardia) {
    const porque: Record<EstadoTurno, string> = {
      pendiente: 'El paciente todavía no llegó: primero marcá su llegada y llamalo.',
      en_espera: 'Primero llamá al paciente ("Llamar"): la consulta se registra mientras está en el consultorio.',
      atendido: 'Ese turno ya se terminó.',
      ausente: 'El paciente no vino: no se puede registrar una consulta.',
      cancelado: 'El turno está cancelado.',
      atendiendo: '',
    };
    throw new ErrorDeDatos(porque[turno.estado], 409);
  }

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
    if (!cargaTardia) await turnosBD.cambiarEstado(bd, id, 'atendido', 'medico');
    return nueva;
  });
  await registrar(req.usuario.id, 'crear', 'consultas', consulta.id);
  res.status(201).json(consulta);
});

export default rutas;
