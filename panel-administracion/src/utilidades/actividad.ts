/* =====================================================================
   REGISTRO DE ACTIVIDAD EN PALABRAS
   ---------------------------------------------------------------------
   El servidor guarda cada acción como (acción, tabla, id, detalle).
   Estas funciones lo convierten en frases como "Dio un turno a
   Gómez, Ana María (10/12 14:30)" y en "hoy 15:02" / "hace 3 días".
   ===================================================================== */
import { ESTADOS, fechaLarga, hoy, sumarDias } from './formato';
import type { Actividad, EstadoTurno } from '../tipos';

const ZONA = 'America/Argentina/Tucuman';

// Qué se tocó (el servidor guarda el nombre de la tabla)
const COSAS: Record<string, string> = {
  pacientes: 'el paciente', turnos: 'un turno', consultas: 'una consulta', antecedentes: 'un antecedente de',
  medicos: 'el médico', horarios_medico: 'los horarios de', ausencias_medico: 'una ausencia de',
  empleados: 'el empleado', usuarios: 'el usuario', obras_sociales: 'la obra social',
  localidades: 'una localidad', especialidades: 'una especialidad', feriados: 'el feriado',
};
const VERBOS: Record<string, string> = { crear: 'Cargó', modificar: 'Modificó', eliminar: 'Borró' };

// Frase de una acción. "sobre" (a quién se refiere) viene del servidor.
export function describirMovimiento(a: Actividad): string {
  const quien = a.sobre ? ` ${a.sobre}` : '';
  if (a.accion === 'ingresar') return 'Entró al panel';
  if (a.tabla === 'consultas' && a.accion === 'crear') return `Registró la consulta de${quien || ' un paciente'}`;
  if (a.tabla === 'turnos' && a.accion === 'crear') return `Dio un turno a${quien || ' un paciente'}`;
  if (a.tabla === 'turnos' && a.accion === 'reprogramar') {
    // detalle: "2026-12-10 14:00 -> 2026-12-14 16:00" (y " con Dr. Carrizo" si cambió de médico)
    const [, medico] = (a.detalle || '').split(' con ');
    const [antes, despues] = (a.detalle || '').split(' con ')[0].split(' -> ').map(diaYHora);
    return `Reprogramó el turno de${quien.replace(/ \(.*\)$/, '') || ' un paciente'}${antes && despues ? ` (${antes} → ${despues})` : ''}${medico ? `, ahora con ${medico}` : ''}`;
  }
  if (a.tabla === 'feriados' && a.detalle) {
    const [fecha, ...nombre] = a.detalle.split(' ');
    return `${a.accion === 'eliminar' ? 'Quitó' : 'Cargó'} el feriado ${nombre.join(' ')} (${diaYHora(fecha)})`;
  }
  const cambio = a.tabla === 'turnos' && a.detalle?.match(/-> (\w+)$/);
  if (cambio) return `Marcó «${ESTADOS[cambio[1] as EstadoTurno] || cambio[1]}» el turno de${quien || ' un paciente'}`;
  if (a.tabla === 'usuarios' && a.detalle?.includes('ontraseña')) {
    return a.detalle.startsWith('Cambió') ? 'Cambió su propia contraseña' : `Le puso una contraseña nueva a${quien}`;
  }
  if (a.tabla === 'medicos' && a.detalle === 'Indicaciones para pacientes') return `Cambió las indicaciones de${quien}`;
  let frase = `${VERBOS[a.accion] || a.accion} ${COSAS[a.tabla] || a.tabla.replaceAll('_', ' ')}${quien}`;
  if (!a.sobre) frase = frase.replace(/ de$/, '');   // "Borró una ausencia de" -> "Borró una ausencia"
  if (a.tabla === 'ausencias_medico' && a.detalle) {
    const fechas = a.detalle.split(' al ').map((f) => f.split('-').reverse().slice(0, 2).join('/')).join(' al ');
    return `${frase} (${fechas})`;
  }
  return a.tabla === 'horarios_medico' && a.detalle ? `${frase} (${a.detalle})` : frase;
}

// "2026-12-10 14:00" -> "10/12 14:00"
function diaYHora(texto: string | undefined): string {
  if (!texto) return '';
  const [fecha, hora] = texto.split(' ');
  return `${fecha.split('-').reverse().slice(0, 2).join('/')}${hora ? ` ${hora}` : ''}`;
}

// Ícono de cada tipo de acción
const ICONOS: Record<string, string> = {
  turnos: 'calendar-check', consultas: 'clipboard2-pulse', pacientes: 'person', antecedentes: 'clipboard2-pulse',
  medicos: 'person-badge', horarios_medico: 'clock', ausencias_medico: 'calendar-x', usuarios: 'key', feriados: 'calendar2-heart',
};

export function iconoMovimiento(a: Actividad): string {
  if (a.accion === 'ingresar') return 'box-arrow-in-right';
  if (a.accion === 'eliminar') return 'trash3';
  return ICONOS[a.tabla] || 'pencil';
}

// Día del registro en Tucumán: "AAAA-MM-DD"
export const diaDe = (fecha: string) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date(fecha));
export const horaDe = (fecha: string) => new Date(fecha).toLocaleTimeString('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// Título de cada día del historial: "Hoy", "Ayer" o "Lunes 7 de diciembre"
export function nombreDelDia(dia: string): string {
  if (dia === hoy()) return 'Hoy';
  if (dia === sumarDias(hoy(), -1)) return 'Ayer';
  return fechaLarga(dia);
}

// "hoy 15:02", "ayer 09:10", "hace 3 días", o la fecha si pasó más de una semana
export function haceCuanto(fecha: string | null | undefined): string | null {
  if (!fecha) return null;
  const dia = diaDe(fecha);
  if (dia === hoy()) return `hoy ${horaDe(fecha)}`;
  if (dia === sumarDias(hoy(), -1)) return `ayer ${horaDe(fecha)}`;
  const dias = Math.round((Date.parse(`${hoy()}T12:00:00Z`) - Date.parse(`${dia}T12:00:00Z`)) / 86400000);
  return dias <= 7 ? `hace ${dias} días` : dia.split('-').reverse().join('/');
}
