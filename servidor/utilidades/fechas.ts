/* Fechas y horas en la zona horaria del centro (no en la del servidor,
   que en un hosting puede estar en otro país). */
import { CONFIG } from '../configuracion.ts';

const formatoFecha = new Intl.DateTimeFormat('en-CA', {
  timeZone: CONFIG.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit',
});
const formatoHora = new Intl.DateTimeFormat('en-GB', {
  timeZone: CONFIG.zonaHoraria, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

// Fecha de hoy en el centro: "AAAA-MM-DD"
export const fechaDeHoy = (): string => formatoFecha.format(new Date());

// Hora actual en el centro: "HH:MM"
export const horaActual = (): string => formatoHora.format(new Date());

// "AAAA-MM-DD" -> día de la semana (0=domingo ... 6=sábado)
export const diaDeLaSemana = (fecha: string): number => new Date(`${fecha}T12:00:00Z`).getUTCDay();

// Suma días a una fecha "AAAA-MM-DD"
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

export const horaAMinutos = (hora: string): number => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};

export const minutosAHora = (minutos: number): string =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
