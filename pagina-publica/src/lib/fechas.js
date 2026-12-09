/* Utilidades de fechas y horas */

export const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const dosCifras = (n) => String(n).padStart(2, '0');

// "16:30" -> 990 minutos
export const horaAMinutos = (hora) => {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
};

// 990 minutos -> "16:30"
export const minutosAHora = (minutos) => `${dosCifras(Math.floor(minutos / 60))}:${dosCifras(minutos % 60)}`;

// Fecha local "AAAA-MM-DD" (no usar toISOString: usa la hora UTC)
export const fechaISO = (date) => `${date.getFullYear()}-${dosCifras(date.getMonth() + 1)}-${dosCifras(date.getDate())}`;

// "AAAA-MM-DD" -> Date local
export const deISO = (iso) => {
  const [anio, mes, dia] = iso.split('-').map(Number);
  return new Date(anio, mes - 1, dia);
};

// "AAAA-MM-DD" -> "DD/MM/AAAA"
export const fechaCorta = (iso) => iso.split('-').reverse().join('/');

// "AAAA-MM-DD" -> "jueves 5 de noviembre"
export const fechaLarga = (iso) =>
  deISO(iso).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');

// Date -> "Jue 5 de Nov"
export const diaYMes = (date) => `${DIAS_CORTOS[date.getDay()]} ${date.getDate()} de ${MESES_CORTOS[date.getMonth()]}`;

export const conMayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
