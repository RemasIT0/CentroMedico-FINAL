// Cálculo de cupos: horarios del médico cortados según la duración del turno,
// sacando feriados, ausencias, horas ya pasadas y turnos tomados.
// La web y el panel pasan los dos por verificarCupoLibre.
import * as medicosBD from '../consultas-bd/medicos.ts';
import * as turnosBD from '../consultas-bd/turnos.ts';
import * as feriadosBD from '../consultas-bd/feriados.ts';
import { CONFIG } from '../configuracion.ts';
import type { Horario, Medico } from '../tipos.ts';
import { ErrorDeDatos } from '../utilidades/validar.ts';
import {
  fechaDeHoy, horaActual, diaDeLaSemana, sumarDias, horaAMinutos, minutosAHora,
} from '../utilidades/fechas.ts';

// Arma todos los cupos de un día según los horarios
export function cuposSegunHorarios(horarios: Horario[], diaSemana: number, duracionMin: number): string[] {
  const franjas = horarios
    .filter((h) => h.dia_semana === diaSemana)
    .map((h) => [horaAMinutos(h.hora_inicio), horaAMinutos(h.hora_fin)])
    .sort((a, b) => a[0] - b[0]);

  const cupos = new Set<number>();
  let finAnterior = 0;
  for (const [inicio, fin] of franjas) {
    for (let minuto = Math.max(inicio, finAnterior); minuto + duracionMin <= fin; minuto += duracionMin) {
      cupos.add(minuto);
    }
    finAnterior = Math.max(finAnterior, fin);
  }
  return [...cupos].sort((a, b) => a - b).map(minutosAHora);
}

export type CuposDelDia = {
  cupos: string[];
  libres: string[];
  motivo: string | null;  // por qué no hay libres
  feriado?: string;
};

// Cupos de un día para un médico: todos, los libres y el motivo si no hay
export async function cuposDelDia(medico: Medico, fecha: string): Promise<CuposDelDia> {
  const hoy = fechaDeHoy();
  if (fecha < hoy) return { cupos: [], libres: [], motivo: 'La fecha ya pasó.' };
  if (fecha > sumarDias(hoy, CONFIG.diasMaximosParaReservar)) {
    return { cupos: [], libres: [], motivo: `Solo se dan turnos hasta ${CONFIG.diasMaximosParaReservar} días adelante.` };
  }

  const horarios = await medicosBD.horariosDe(medico.id);
  const cupos = cuposSegunHorarios(horarios, diaDeLaSemana(fecha), medico.duracion_turno_min);
  if (cupos.length === 0) return { cupos, libres: [], motivo: 'El médico no atiende ese día.' };

  const feriado = await feriadosBD.nombreDe(fecha);
  if (feriado) return { cupos, libres: [], motivo: `Es feriado (${feriado}): el centro no atiende.`, feriado };

  if (await medicosBD.estaAusente(medico.id, fecha)) {
    return { cupos, libres: [], motivo: 'El médico no atiende esa fecha (ausencia o vacaciones).' };
  }

  const ocupadas = new Set(await turnosBD.horasOcupadas(medico.id, fecha));
  const ahora = fecha === hoy ? horaActual() : null;
  const libres = cupos.filter((hora) => !ocupadas.has(hora) && !(ahora && hora <= ahora));
  return { cupos, libres, motivo: libres.length ? null : 'No quedan cupos libres ese día.' };
}

// Tira error si ese horario no se puede reservar
export async function verificarCupoLibre(medico: Medico, fecha: string, hora: string): Promise<void> {
  const { libres, motivo } = await cuposDelDia(medico, fecha);
  if (!libres.includes(hora)) {
    throw new ErrorDeDatos(motivo && !libres.length ? motivo : 'Ese horario no está disponible. Elegí otro.', 409);
  }
}


export type DiaConCupo = { fecha: string; libres: number; primero: string };

// Días que tienen cupos libres (mismas reglas, pero trae todo de una vez)
export async function diasConCupo(medico: Medico): Promise<DiaConCupo[]> {
  const hoy = fechaDeHoy();
  const hasta = sumarDias(hoy, CONFIG.diasMaximosParaReservar);
  const horarios = await medicosBD.horariosDe(medico.id);
  if (!horarios.length) return [];

  const feriados = new Set((await feriadosBD.listar(hoy, hasta)).map((f) => f.fecha));
  const ausencias = (await medicosBD.ausenciasVigentesDe(medico.id, hoy)) as { fecha_desde: string; fecha_hasta: string }[];
  const ocupadas = new Map<string, Set<string>>();
  for (const { fecha, hora } of await turnosBD.horasOcupadasEntre(medico.id, hoy, hasta)) {
    if (!ocupadas.has(fecha)) ocupadas.set(fecha, new Set());
    ocupadas.get(fecha)!.add(hora);
  }
  const ahora = horaActual();

  const dias: DiaConCupo[] = [];
  for (let fecha = hoy; fecha <= hasta; fecha = sumarDias(fecha, 1)) {
    const cupos = cuposSegunHorarios(horarios, diaDeLaSemana(fecha), medico.duracion_turno_min);
    if (!cupos.length || feriados.has(fecha)) continue;
    if (ausencias.some((a) => fecha >= a.fecha_desde && fecha <= a.fecha_hasta)) continue;
    const tomadas = ocupadas.get(fecha);
    const libres = cupos.filter((hora) => !tomadas?.has(hora) && !(fecha === hoy && hora <= ahora));
    if (libres.length) dias.push({ fecha, libres: libres.length, primero: libres[0] });
  }
  return dias;
}


const NOMBRES_DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0]; // arranca el lunes

// ["a", "b", "c"] -> "a, b y c"
const unirConY = (lista: string[]): string => (lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : lista[0]);

// Horario en texto para la web, ej: "Lunes y Martes de 16:00 a 20:30"
export function horarioEnTexto(horarios: Horario[]): string {
  // junta los días que tienen las mismas franjas
  const grupos = new Map<string, number[]>();
  for (const dia of ORDEN_SEMANA) {
    const franjas = horarios.filter((h) => h.dia_semana === dia);
    if (!franjas.length) continue;
    const texto = franjas.map((h) => `${h.hora_inicio} a ${h.hora_fin}`).join(' y de ');
    grupos.set(texto, [...(grupos.get(texto) || []), dia]);
  }
  return [...grupos]
    .map(([franjas, dias]) => `${unirConY(dias.map((d) => NOMBRES_DIAS[d]))} de ${franjas}`)
    .join(', ');
}
