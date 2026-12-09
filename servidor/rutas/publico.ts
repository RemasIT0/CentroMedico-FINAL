/* =====================================================================
   RUTAS PÚBLICAS: las usa la página web para que el paciente saque turno
   (sin iniciar sesión). Todas empiezan con /api/publico
   ---------------------------------------------------------------------
   GET  /medicos                       médicos con turnos online, agrupados por especialidad
   GET  /pacientes/:dni                nombre del paciente (para confirmar que es él)
   GET  /medicos/:codigo/ocupados      horarios NO disponibles de una fecha (?fecha=AAAA-MM-DD)
   GET  /medicos/:codigo/indicaciones  texto que el médico deja para sus pacientes
   GET  /feriados                      feriados de los próximos 90 días { "AAAA-MM-DD": "Navidad" }
   POST /turnos                        reserva un turno

   Como cualquiera puede llamarlas, solo devuelven lo mínimo y tienen un
   límite de pedidos por minuto (para frenar abusos).
   ===================================================================== */
import { Router } from 'express';
import type { Medico } from '../tipos.ts';
import rateLimit from 'express-rate-limit';
import * as medicosBD from '../consultas-bd/medicos.ts';
import * as pacientesBD from '../consultas-bd/pacientes.ts';
import * as turnosBD from '../consultas-bd/turnos.ts';
import * as feriadosBD from '../consultas-bd/feriados.ts';
import { buscarEspecialidadPorNombre } from '../consultas-bd/listas.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { cuposDelDia, verificarCupoLibre, horarioEnTexto } from '../logica/cupos.ts';
import { leerCampos, ErrorDeDatos } from '../utilidades/validar.ts';
import { fechaDeHoy, sumarDias } from '../utilidades/fechas.ts';

const rutas = Router();

const limiteConsultas = rateLimit({ windowMs: 60_000, limit: 120, message: { error: 'Demasiados pedidos. Esperá un minuto.' } });
const limiteReservas = rateLimit({ windowMs: 60_000, limit: 10, message: { error: 'Demasiados intentos. Esperá un minuto.' } });
rutas.use(limiteConsultas);

async function medicoPorCodigo(codigo: unknown): Promise<Medico> {
  const medico = await medicosBD.buscarPorCodigo(String(codigo));
  if (!medico || !medico.turnos_online) throw new ErrorDeDatos('Médico no encontrado.', 404);
  return medico;
}

// Médicos con la misma forma que usaba la página (antes en src/datos/medicos.ts)
rutas.get('/medicos', async (req, res) => {
  const medicos = await medicosBD.listarParaPaginaPublica();
  // Forma de cada médico para la página (la misma que usa pagina-publica/src/api/turnos.ts)
  type MedicoDeLaPagina = {
    id: string; nombre: string; inicial: string; foto: string | null; horario: string;
    nota: string | null; horas: Record<number, [string, string][]>; duracionMin: number;
  };
  const medicosPorEspecialidad: Record<string, MedicoDeLaPagina[]> = {};

  for (const m of medicos) {
    const horas: MedicoDeLaPagina['horas'] = {}; // { díaDeLaSemana: [["16:00","20:30"], ...] }
    for (const h of m.horarios) (horas[h.dia_semana] ||= []).push([h.hora_inicio, h.hora_fin]);

    const paraLaPagina: MedicoDeLaPagina = {
      id: m.codigo,
      nombre: `${m.titulo} ${m.nombre} ${m.apellido}`,
      inicial: m.apellido[0].toUpperCase(),
      foto: m.foto,
      horario: horarioEnTexto(m.horarios),
      nota: m.nota_publica,
      horas,
      duracionMin: m.duracion_turno_min,
    };
    for (const especialidad of m.especialidades) {
      (medicosPorEspecialidad[especialidad] ||= []).push(paraLaPagina);
    }
  }
  res.json({ especialidades: Object.keys(medicosPorEspecialidad).sort(), medicosPorEspecialidad });
});

// Solo nombre y apellido: lo justo para que el paciente confirme que es él
rutas.get('/pacientes/:dni', async (req, res) => {
  const { dni } = leerCampos(req.params, { dni: { tipo: 'dni', obligatorio: true, nombre: 'DNI' } });
  const paciente = await pacientesBD.obtenerPorDni(dni);
  if (!paciente) return res.status(404).json({ error: 'Paciente no registrado.' });
  res.json({ dni: paciente.dni, nombre: paciente.nombre, apellido: paciente.apellido });
});

// Horarios que NO se pueden reservar ese día (ocupados, pasados o por ausencia del médico)
rutas.get('/medicos/:codigo/ocupados', async (req, res) => {
  const { fecha } = leerCampos(req.query, { fecha: { tipo: 'fecha', obligatorio: true } });
  const medico = await medicoPorCodigo(req.params.codigo);
  const { cupos, libres } = await cuposDelDia(medico, fecha);
  res.json(cupos.filter((hora) => !libres.includes(hora)));
});

rutas.get('/medicos/:codigo/indicaciones', async (req, res) => {
  const medico = await medicoPorCodigo(req.params.codigo);
  res.json({ texto: medico.indicaciones || '' });
});

// La página marca estos días como "FERIADO" en el calendario (y el servidor no da cupos)
rutas.get('/feriados', async (req, res) => {
  const hoy = fechaDeHoy();
  const feriados = await feriadosBD.listar(hoy, sumarDias(hoy, 90));
  res.json(Object.fromEntries(feriados.map((f) => [f.fecha, f.nombre])));
});

rutas.post('/turnos', limiteReservas, async (req, res) => {
  const datos = leerCampos(req.body, {
    dni: { tipo: 'dni', obligatorio: true, nombre: 'DNI' },
    medicoId: { tipo: 'texto', max: 60, obligatorio: true, nombre: 'médico' },
    especialidad: { tipo: 'texto', max: 100, obligatorio: true },
    fecha: { tipo: 'fecha', obligatorio: true },
    hora: { tipo: 'hora', obligatorio: true },
  });

  const paciente = await pacientesBD.obtenerPorDni(datos.dni);
  if (!paciente) throw new ErrorDeDatos('Paciente no registrado.', 404);

  const medico = await medicoPorCodigo(datos.medicoId);
  const especialidad = await buscarEspecialidadPorNombre(datos.especialidad);
  const delMedico = await medicosBD.especialidadesDe(medico.id);
  if (!especialidad || !delMedico.some((e) => e.id === especialidad.id)) {
    throw new ErrorDeDatos('El médico no atiende esa especialidad.');
  }

  const yaTiene = await turnosBD.horaDelPacienteEseDia(paciente.id, medico.id, datos.fecha);
  if (yaTiene) throw new ErrorDeDatos(`Ya tenés un turno con este médico ese día, a las ${yaTiene} hs.`, 409);
  const choca = await turnosBD.turnoQueSeSuperpone(paciente.id, datos.fecha, datos.hora, medico.duracion_turno_min);
  if (choca) throw new ErrorDeDatos(`A esa hora ya tenés turno con ${choca.medico} (${choca.hora} hs). Elegí otro horario.`, 409);

  await verificarCupoLibre(medico, datos.fecha, datos.hora);
  const turno = await turnosBD.crear({
    pacienteId: paciente.id, medicoId: medico.id, especialidadId: especialidad.id,
    fecha: datos.fecha, hora: datos.hora, origen: 'web', usuarioId: null,
  });
  await registrar(null, 'crear', 'turnos', turno.id, 'Turno sacado desde la página web');
  res.status(201).json({ id: turno.id });
});

export default rutas;
