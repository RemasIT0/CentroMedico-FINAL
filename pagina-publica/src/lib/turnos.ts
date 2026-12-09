/* Lógica del asistente de turnos que no depende de la pantalla:
   buscar médicos, generar horarios y calcular los días disponibles. */
import { MEDICOS_POR_ESPECIALIDAD } from '../datos/medicos';
import { CONFIG, api } from '../api/turnos';
import type { MedicoWeb, Paciente } from '../api/turnos';
import { fechaISO, horaAMinutos, minutosAHora } from './fechas';

// "Cirugía General" -> "cirugia-general"
export const normalizarTexto = (texto: unknown) =>
  String(texto)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Especialidad a partir del valor de la URL ("cirugia-general")
export const buscarEspecialidad = (valor: string) =>
  Object.keys(MEDICOS_POR_ESPECIALIDAD).find((nombre) => normalizarTexto(nombre) === normalizarTexto(valor)) || null;

// { especialidad, medico } a partir del id; si atiende en varias, prioriza "preferida"
export type Preseleccion = { especialidad: string | null; medico: MedicoWeb | null };

export function buscarMedico(id: string, preferida: string | null): { especialidad: string; medico: MedicoWeb } | null {
  const especialidades = Object.keys(MEDICOS_POR_ESPECIALIDAD)
    .sort((a, b) => Number(b === preferida) - Number(a === preferida));
  for (const especialidad of especialidades) {
    const medico = MEDICOS_POR_ESPECIALIDAD[especialidad].find((m) => m.id === normalizarTexto(id));
    if (medico) return { especialidad, medico };
  }
  return null;
}

// Lee ?especialidad= o ?medico= de la URL (lo que se eligió en la página de inicio)
export function leerPreseleccion(): Preseleccion {
  const params = new URLSearchParams(window.location.search);
  const pedida = params.get('especialidad');
  const especialidad = pedida ? buscarEspecialidad(pedida) : null;
  const medico = params.get('medico');
  const encontrado = medico ? buscarMedico(medico, especialidad) : null;
  return encontrado || { especialidad, medico: null };
}

// Franjas de atención de un día de la semana, en minutos y ordenadas
function franjasDelDia(medico: MedicoWeb, diaSemana: number): [number, number][] {
  const franjas = medico.horas[diaSemana];
  if (!franjas) return [];
  return franjas
    .map(([inicio, fin]): [number, number] => [horaAMinutos(inicio), horaAMinutos(fin)])
    .filter(([inicio, fin]) => inicio < fin) // descarta franjas mal cargadas
    .sort((a, b) => a[0] - b[0]);
}

// Horarios de un médico en una fecha (sin repetidos, sin superposiciones y sin los ya pasados)
export function generarHorarios(medico: MedicoWeb, date: Date): string[] {
  const duracion = medico.duracionMin || CONFIG.duracionTurnoMin;
  const ahora = new Date();
  const esHoy = fechaISO(date) === fechaISO(ahora);
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();

  const inicios = new Set<number>();
  let finAnterior = 0;
  for (const [inicio, fin] of franjasDelDia(medico, date.getDay())) {
    // Cada turno termina dentro de la franja; si se superpone con la anterior, arranca donde terminó
    for (let m = Math.max(inicio, finAnterior); m + duracion <= fin; m += duracion) {
      if (!(esHoy && m <= minutosAhora)) inicios.add(m);
    }
    finAnterior = Math.max(finAnterior, fin);
  }
  return [...inicios].sort((a, b) => a - b).map(minutosAHora);
}

// Próximos días de atención del médico: 'disponible', 'sin-turnos' o 'feriado'
// Los feriados se piden una sola vez por visita. Si fallan, se sigue sin ellos:
// el servidor igual no ofrece cupos en un feriado (el día aparece "Sin turnos").
let feriadosPedidos: Promise<Record<string, string>> | null = null;
function feriados() {
  feriadosPedidos ||= api.obtenerFeriados().catch(() => { feriadosPedidos = null; return {}; });
  return feriadosPedidos;
}

export type DiaDeAtencion = { date: Date; estado: 'disponible' | 'sin-turnos' | 'feriado'; feriado?: string };

export async function calcularDias(medico: MedicoWeb): Promise<DiaDeAtencion[]> {
  const listaFeriados = await feriados();
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dias: DiaDeAtencion[] = [];
  let disponibles = 0;

  for (let i = 0; i < CONFIG.diasABuscar && disponibles < CONFIG.maxDiasMostrados; i++) {
    const date = new Date(hoy);
    date.setDate(hoy.getDate() + i);
    if (franjasDelDia(medico, date.getDay()).length === 0) continue; // ese día no atiende

    const feriado = listaFeriados[fechaISO(date)];
    if (feriado) {
      dias.push({ date, estado: 'feriado', feriado });
      continue;
    }
    const horarios = generarHorarios(medico, date);
    const ocupados = horarios.length ? await api.obtenerTurnosOcupados(medico.id, fechaISO(date)) : [];
    const libres = horarios.filter((h) => !ocupados.includes(h)).length;
    dias.push({ date, estado: libres ? 'disponible' : 'sin-turnos' });
    if (libres) disponibles++;
  }
  return dias;
}

export const nombreCompleto = (paciente: Paciente) => `${paciente.nombre} ${paciente.apellido}`.trim();
