// Lógica del asistente de turnos: médicos, horarios y días disponibles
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

// Busca el médico por id (y su especialidad)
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

// Lo que vino elegido desde el inicio (?especialidad= o ?medico=)
export function leerPreseleccion(): Preseleccion {
  const params = new URLSearchParams(window.location.search);
  const pedida = params.get('especialidad');
  const especialidad = pedida ? buscarEspecialidad(pedida) : null;
  const medico = params.get('medico');
  const encontrado = medico ? buscarMedico(medico, especialidad) : null;
  return encontrado || { especialidad, medico: null };
}

// Franjas de un día en minutos
function franjasDelDia(medico: MedicoWeb, diaSemana: number): [number, number][] {
  const franjas = medico.horas[diaSemana];
  if (!franjas) return [];
  return franjas
    .map(([inicio, fin]): [number, number] => [horaAMinutos(inicio), horaAMinutos(fin)])
    .filter(([inicio, fin]) => inicio < fin)
    .sort((a, b) => a[0] - b[0]);
}

// Horarios del médico en una fecha
export function generarHorarios(medico: MedicoWeb, date: Date): string[] {
  const duracion = medico.duracionMin || CONFIG.duracionTurnoMin;
  const ahora = new Date();
  const esHoy = fechaISO(date) === fechaISO(ahora);
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();

  const inicios = new Set<number>();
  let finAnterior = 0;
  for (const [inicio, fin] of franjasDelDia(medico, date.getDay())) {
    // si se pisa con la franja anterior, arranca donde terminó
    for (let m = Math.max(inicio, finAnterior); m + duracion <= fin; m += duracion) {
      if (!(esHoy && m <= minutosAhora)) inicios.add(m);
    }
    finAnterior = Math.max(finAnterior, fin);
  }
  return [...inicios].sort((a, b) => a - b).map(minutosAHora);
}

// Trae los feriados una sola vez
let feriadosPedidos: Promise<Record<string, string>> | null = null;
function feriados() {
  feriadosPedidos ||= api.obtenerFeriados().catch(() => { feriadosPedidos = null; return {}; });
  return feriadosPedidos;
}

export type DiaDeAtencion = { date: Date; estado: 'disponible' | 'sin-turnos' | 'feriado'; feriado?: string };

// Próximos días del médico: disponible, sin turnos o feriado
export async function calcularDias(medico: MedicoWeb): Promise<DiaDeAtencion[]> {
  const listaFeriados = await feriados();
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dias: DiaDeAtencion[] = [];
  let disponibles = 0;

  for (let i = 0; i < CONFIG.diasABuscar && disponibles < CONFIG.maxDiasMostrados; i++) {
    const date = new Date(hoy);
    date.setDate(hoy.getDate() + i);
    if (franjasDelDia(medico, date.getDay()).length === 0) continue;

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

// Nombre y apellido
export const nombreCompleto = (paciente: Paciente) => `${paciente.nombre} ${paciente.apellido}`.trim();
