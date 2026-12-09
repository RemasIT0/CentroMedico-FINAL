/* =====================================================================
   RITMO DEL CONSULTORIO: ¿el médico va al día o atrasado?
   ---------------------------------------------------------------------
   Los turnos se dan cada X minutos (la duración del turno del médico),
   pero una consulta puede durar más o terminar antes. Con las horas
   REALES que guarda el servidor (llegó, lo llamaron) se estima:

     - cuánto lleva el paciente que está adentro (y si ya se pasó),
     - a qué hora se atendería, más o menos, cada paciente que espera,
     - el atraso del médico: cuánto tendrá que esperar el próximo.

   Cómo se estima: se toma el momento en que el consultorio queda libre
   (ahora, o cuando se cumpla la duración de la consulta actual) y se
   va "atendiendo" a los que siguen, en orden de horario, cada uno con
   la duración del turno. Nadie entra antes de su hora ni antes de haber
   llegado. Si el médico termina antes, el que ya llegó puede pasar
   antes de su hora: eso lo decide el médico con "Llamar".

   Solo tiene sentido para el día de HOY.
   ===================================================================== */
import { useEffect, useState } from 'react';
import type { Turno } from '../tipos';

const ZONA = 'America/Argentina/Tucuman';
const formatoHora = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const aMinutos = (hora: string) => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };
const aHora = (minutos: number) => `${String(Math.floor(minutos / 60) % 24).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
// Minutos desde la medianoche, en la hora del centro
const minutosDe = (momento: Date) => aMinutos(formatoHora.format(momento));

// Desde cuánto se considera atraso (unos minutos de diferencia son normales)
export const TOLERANCIA_MIN = 5;

// La hora actual, que se renueva sola (para que los contadores avancen sin recargar)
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
  atraso: number;                  // minutos que se estima que va a esperar el próximo paciente
  estimadas: Map<number, string>;  // turno -> hora aproximada en que se atendería (solo si hay atraso)
  hayCola: boolean;                // queda alguien por atender
};

// "turnos": los del día de UN médico
export function ritmoDelMedico(turnos: Turno[], ahora: Date): Ritmo {
  const ahoraMin = minutosDe(ahora);
  const duracion = turnos[0]?.duracion || 30;
  const llegada = (t: Turno) => (t.llego_en ? minutosDe(new Date(t.llego_en)) : 0);

  // El que está adentro: el consultorio se libera al cumplir la duración del turno (o ya, si se pasó)
  const adentro = turnos.find((t) => t.estado === 'atendiendo');
  let libreDesde = ahoraMin;
  let enConsulta: Ritmo['enConsulta'] = null;
  if (adentro) {
    const desde = adentro.llamado_en ? minutosDe(new Date(adentro.llamado_en)) : null;
    const minutos = desde === null ? null : Math.max(0, ahoraMin - desde);
    if (desde !== null) libreDesde = Math.max(ahoraMin, desde + duracion);
    enConsulta = { turno: adentro, desde: desde === null ? null : aHora(desde), minutos, demas: minutos === null ? 0 : Math.max(0, minutos - duracion) };
  }

  // Los que siguen: los que ya llegaron, y los que todavía no pero su hora no pasó
  // (un turno pendiente cuya hora ya pasó probablemente no venga: no frena a los demás)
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

// Hora "HH:MM" de un momento guardado por el servidor
export const horaDe = (momento: string | null) => (momento ? formatoHora.format(new Date(momento)) : null);

// ¿Ya llegó (o pasó) la hora de este turno? Para "No vino": no se marca antes de tiempo
// (el servidor controla lo mismo).
export const yaEsLaHora = (t: Pick<Turno, 'fecha' | 'hora'>) => {
  const hoyEnElCentro = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date());
  return t.fecha < hoyEnElCentro || (t.fecha === hoyEnElCentro && t.hora <= formatoHora.format(new Date()));
};
