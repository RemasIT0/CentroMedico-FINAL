/* =====================================================================
   CUPOS DE TURNOS
   ---------------------------------------------------------------------
   Un CUPO es un horario en el que se puede dar un turno. Se calculan así:

     1. Se toman los horarios del médico para ese día de la semana
        (tabla horarios_medico). Ej: martes de 16:00 a 18:00.
     2. Se parten en bloques de la duración del turno del médico
        (ej: 30 min -> 16:00, 16:30, 17:00, 17:30).
     3. Se quitan:
          - todos, si ese día es feriado (tabla feriados, la carga el admin);
          - todos, si el médico tiene una ausencia ese día (vacaciones);
          - los que ya pasaron, si la fecha es hoy;
          - los que ya tienen un turno reservado.

   Tanto la página pública como el panel piden turnos a través de
   verificarCupoLibre(), así que ninguno puede saltearse estas reglas.
   ===================================================================== */
import * as medicosBD from '../consultas-bd/medicos.ts';
import * as turnosBD from '../consultas-bd/turnos.ts';
import * as feriadosBD from '../consultas-bd/feriados.ts';
import { CONFIG } from '../configuracion.ts';
import type { Horario, Medico } from '../tipos.ts';
import { ErrorDeDatos } from '../utilidades/validar.ts';
import {
  fechaDeHoy, horaActual, diaDeLaSemana, sumarDias, horaAMinutos, minutosAHora,
} from '../utilidades/fechas.ts';

// Todos los cupos teóricos de un día según los horarios ("HH:MM", ordenados).
// Si dos franjas se superponen, la segunda arranca donde terminó la primera.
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

// Estado completo de un día para un médico:
//   { cupos: todos los del horario, libres: los que se pueden reservar, motivo }
export type CuposDelDia = {
  cupos: string[];        // todos los horarios del día según la agenda
  libres: string[];       // los que todavía se pueden reservar
  motivo: string | null;  // por qué no hay libres (o null si hay)
  feriado?: string;       // nombre del feriado, si lo es
};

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

// Lanza un error con un mensaje claro si ese horario no se puede reservar
export async function verificarCupoLibre(medico: Medico, fecha: string, hora: string): Promise<void> {
  const { libres, motivo } = await cuposDelDia(medico, fecha);
  if (!libres.includes(hora)) {
    throw new ErrorDeDatos(motivo && !libres.length ? motivo : 'Ese horario no está disponible. Elegí otro.', 409);
  }
}


// ---------------------------------------------------------------------
// Días con cupos libres de un médico, desde hoy hasta el máximo para reservar.
// Aplica las MISMAS reglas que cuposDelDia(), pero con pocas consultas a la
// base (horarios, feriados, ausencias y turnos del período, una vez cada uno)
// en lugar de repetirlas día por día. Lo usa "Dar turno" del panel para
// mostrar directamente los días en que se puede dar turno.
// ---------------------------------------------------------------------
export type DiaConCupo = { fecha: string; libres: number; primero: string };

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


// ---------------------------------------------------------------------
// Texto del horario para la página pública
// Ej: "Lunes, Martes y Viernes de 16:00 a 20:30, Jueves de 14:00 a 18:30"
// ---------------------------------------------------------------------
const NOMBRES_DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const ORDEN_SEMANA = [1, 2, 3, 4, 5, 6, 0]; // la semana empieza el lunes

const unirConY = (lista: string[]): string => (lista.length > 1 ? `${lista.slice(0, -1).join(', ')} y ${lista.at(-1)}` : lista[0]);

export function horarioEnTexto(horarios: Horario[]): string {
  // Agrupa los días que tienen exactamente las mismas franjas
  const grupos = new Map<string, number[]>(); // "16:00 a 20:30" -> [1, 2, 5]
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
