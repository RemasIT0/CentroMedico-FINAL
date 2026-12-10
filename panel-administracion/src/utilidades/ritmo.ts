// Ritmo del consultorio: si el médico va al día o atrasado.
// Con las horas reales (llegó, lo llamaron) estima cuándo pasa cada uno. Solo sirve para hoy.
import { useEffect, useState } from 'react';
import type { Turno } from '../tipos';

const ZONA = 'America/Argentina/Tucuman';
const formatoHora = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// "16:30" -> minutos
const aMinutos = (hora: string) => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };
// minutos -> "16:30"
const aHora = (minutos: number) => `${String(Math.floor(minutos / 60) % 24).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
// Minutos desde la medianoche
const minutosDe = (momento: Date) => aMinutos(formatoHora.format(momento));

// a partir de cuántos minutos es atraso
export const TOLERANCIA_MIN = 5;

// Hora actual que se actualiza sola
export function useAhora(cadaMs = 30_000): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const reloj = setInterval(() => setAhora(new Date()), cadaMs);
    return () => clearInterval(reloj);
  }, [cadaMs]);
  return ahora;
}

export type Ritmo = {
  enConsulta: { turno: Turno; desde: string | null; minutos: number | null; demas: number } | null;
  atraso: number;                  // minutos
  estimadas: Map<number, string>;  // turno -> hora estimada
  hayCola: boolean;
};

// Calcula el atraso y la hora estimada de cada uno (turnos de un médico)
export function ritmoDelMedico(turnos: Turno[], ahora: Date): Ritmo {
  const ahoraMin = minutosDe(ahora);
  const duracion = turnos[0]?.duracion || 30;
  const llegada = (t: Turno) => (t.llego_en ? minutosDe(new Date(t.llego_en)) : 0);

  // el que está adentro libera el consultorio al cumplir su tiempo
  const adentro = turnos.find((t) => t.estado === 'atendiendo');
  let libreDesde = ahoraMin;
  let enConsulta: Ritmo['enConsulta'] = null;
  if (adentro) {
    const desde = adentro.llamado_en ? minutosDe(new Date(adentro.llamado_en)) : null;
    const minutos = desde === null ? null : Math.max(0, ahoraMin - desde);
    if (desde !== null) libreDesde = Math.max(ahoraMin, desde + duracion);
    enConsulta = { turno: adentro, desde: desde === null ? null : aHora(desde), minutos, demas: minutos === null ? 0 : Math.max(0, minutos - duracion) };
  }

  // los que siguen (si ya pasó la hora y no llegó, no cuenta)
  const cola = turnos
    .filter((t) => t.estado === 'en_espera' || (t.estado === 'pendiente' && aMinutos(t.hora) >= ahoraMin))
    .sort((a, b) => a.hora.localeCompare(b.hora));

  const estimadas = new Map<number, string>();
  let atraso = enConsulta ? enConsulta.demas : 0;
  cola.forEach((t, i) => {
    const podriaEntrar = Math.max(aMinutos(t.hora), t.estado === 'en_espera' ? llegada(t) : 0);
    const entra = Math.max(podriaEntrar, libreDesde);
    const espera = entra - podriaEntrar;
    if (i === 0) atraso = espera;
    if (espera >= TOLERANCIA_MIN) estimadas.set(t.id, aHora(entra));
    libreDesde = entra + duracion;
  });

  return { enConsulta, atraso, estimadas, hayCola: cola.length > 0 };
}

// Hora "HH:MM" de un momento
export const horaDe = (momento: string | null) => (momento ? formatoHora.format(new Date(momento)) : null);

// Si ya es la hora del turno (para "No vino")
export const yaEsLaHora = (t: Pick<Turno, 'fecha' | 'hora'>) => {
  const hoyEnElCentro = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date());
  return t.fecha < hoyEnElCentro || (t.fecha === hoyEnElCentro && t.hora <= formatoHora.format(new Date()));
};
