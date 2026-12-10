// Formatos de fechas, nombres y estados
import type { EstadoTurno, Horario, Rol } from '../tipos';

const ZONA = 'America/Argentina/Tucuman';

// Fecha de hoy (AAAA-MM-DD)
export const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(new Date());

// Suma días a una fecha
export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

// "2026-12-10" -> "Jueves 10 de diciembre"
export function fechaLarga(fecha: string): string {
  const texto = new Date(`${fecha}T12:00:00Z`).toLocaleDateString('es-AR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  }).replace(',', '');
  return texto[0].toUpperCase() + texto.slice(1);
}

// "2026-12-10" -> "10/12/2026"
export const fechaCorta = (fecha: string | null | undefined) => (fecha ? fecha.slice(0, 10).split('-').reverse().join('/') : '');

// "08/12/2026 20:55"
export const fechaHora = (valor: string) => {
  const d = new Date(valor);
  const fecha = d.toLocaleDateString('es-AR', { timeZone: ZONA, day: '2-digit', month: '2-digit', year: 'numeric' });
  const hora = d.toLocaleTimeString('es-AR', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `${fecha} ${hora}`;
};

// Edad a partir de la fecha de nacimiento
export function edad(fechaNacimiento: string | null | undefined): number | null {
  if (!fechaNacimiento) return null;
  const [a, m, d] = fechaNacimiento.slice(0, 10).split('-').map(Number);
  const [ha, hm, hd] = hoy().split('-').map(Number);
  return ha - a - (hm < m || (hm === m && hd < d) ? 1 : 0);
}

// "30111222" -> "30.111.222"
export const dniConPuntos = (dni: string | number | null | undefined) => String(dni || '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// "Apellido, Nombre" (sirve para turno o paciente)
type ConNombre = { paciente_apellido?: string; paciente_nombre?: string; apellido?: string; nombre?: string };
export const nombrePaciente = (t: ConNombre) => `${t.paciente_apellido ?? t.apellido}, ${t.paciente_nombre ?? t.nombre}`;

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

// Horarios en texto: "Lunes y Martes de 16:00 a 20:30"
export function horarioEnTexto(horarios: Horario[]): string {
  const grupos = new Map<string, string[]>();
  for (const dia of [1, 2, 3, 4, 5, 6, 0]) {
    const franjas = horarios.filter((h) => h.dia_semana === dia);
    if (!franjas.length) continue;
    const texto = franjas.map((h) => `${h.hora_inicio} a ${h.hora_fin}`).join(' y de ');
    grupos.set(texto, [...(grupos.get(texto) || []), DIAS[dia]]);
  }
  const unir = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0]);
  return [...grupos].map(([franjas, dias]) => `${unir(dias)} de ${franjas}`).join(', ') || 'Sin horario cargado';
}

// texto de cada estado
export const ESTADOS: Record<EstadoTurno, string> = {
  pendiente: 'Pendiente',
  en_espera: 'En espera',
  atendiendo: 'Atendiendo',
  atendido: 'Atendido',
  ausente: 'No vino',
  cancelado: 'Anulado',
};

export const ROLES: Record<Rol, string> = { admin: 'Administración', medico: 'Médico', secretaria: 'Secretaría' };

// Sugiere un usuario: Laura Díaz -> "ldiaz"
export function sugerirUsuario(nombre = '', apellido = '') {
  const limpio = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${limpio(nombre).slice(0, 1)}${limpio(apellido)}`.slice(0, 40);
}
