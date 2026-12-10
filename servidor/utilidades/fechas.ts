// Fechas y horas siempre en la hora del centro, no la del servidor
import { CONFIG } from '../configuracion.ts';

const formatoFecha = new Intl.DateTimeFormat('en-CA', {
  timeZone: CONFIG.zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit',
});
const formatoHora = new Intl.DateTimeFormat('en-GB', {
  timeZone: CONFIG.zonaHoraria, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

// Fecha de hoy (AAAA-MM-DD)
export const fechaDeHoy = (): string => formatoFecha.format(new Date());

// Hora actual (HH:MM)
export const horaActual = (): string => formatoHora.format(new Date());

// Día de la semana, 0 = domingo
export const diaDeLaSemana = (fecha: string): number => new Date(`${fecha}T12:00:00Z`).getUTCDay();

// Suma días a una fecha
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// "16:30" -> 990
export const horaAMinutos = (hora: string): number => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};

// 990 -> "16:30"
export const minutosAHora = (minutos: number): string =>
  `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
