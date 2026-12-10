// Médicos y especialidades. Vienen de la base (se cargan en el panel), ya no se escriben acá.
import { api } from '../api/turnos';
import type { MedicoWeb } from '../api/turnos';

export const ESPECIALIDADES: string[] = [];
export const MEDICOS_POR_ESPECIALIDAD: Record<string, MedicoWeb[]> = {};

// Trae los médicos del servidor al abrir la página de turnos
export async function cargarMedicos() {
  const { especialidades, medicosPorEspecialidad } = await api.obtenerMedicos();
  ESPECIALIDADES.splice(0, ESPECIALIDADES.length, ...especialidades);
  Object.assign(MEDICOS_POR_ESPECIALIDAD, medicosPorEspecialidad);
}

// Tarjetas del staff en el inicio (id null = sin turnos online)
export type MedicoDelStaff = {
  id: string | null;
  nombre: string;
  especialidad: string;
  foto: string | null;
  horarios: ([dias: string, horas: string] | [texto: string])[];
  cobertura?: string;
};

export const STAFF: MedicoDelStaff[] = [
  { id: 'marcos-palacio', nombre: 'Dr. Palacio, Marcos Antonio', especialidad: 'Otorrinolaringología', foto: 'img/palacio1.jpeg',
    horarios: [['Martes – Miércoles – Viernes', '16:30 a 20:30 hs']], cobertura: 'Particulares' },
  { id: 'gaston-palacio', nombre: 'Dr. Palacio, Gastón Antonio', especialidad: 'Otorrinolaringología', foto: 'img/palacio2.jpeg',
    horarios: [['Lunes, Martes y Viernes', '16:00 a 20:30 hs'], ['Jueves', '14:00 a 18:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'gerardo-palacio', nombre: 'Dr. Palacio, Gerardo Marcos', especialidad: 'Cardiología', foto: 'img/palacio3.jpeg',
    horarios: [['Lunes y Miércoles', '16:00 a 20:30 hs'], ['Martes y Jueves', '14:00 a 18:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'zelarayan', nombre: 'Dra. Zelarayán, Norma Daniela', especialidad: 'Gastroenterología', foto: 'img/zalarayan.jpeg',
    horarios: [['Martes y Jueves', '14:00 a 18:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'sepulveda', nombre: 'Psic. Sepulveda, María Alejandra', especialidad: 'Psicología', foto: 'img/sepulveda.jpeg',
    horarios: [['Lunes, Miércoles y Viernes', '16:30 a 20:30 hs']] },
  { id: 'manzano', nombre: 'Dra. Manzano, Virginia Paula', especialidad: 'Clínica Médica', foto: 'img/manzano.jpeg',
    horarios: [['Martes', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'moyano', nombre: 'Dra. Moyano, María Eugenia', especialidad: 'Ginecología - Obstetricia', foto: 'img/moyano.jpeg',
    horarios: [['Lunes', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'maldonado', nombre: 'Dr. Maldonado, Pablo Ramiro', especialidad: 'Reumatología', foto: 'img/maldonado.jpeg',
    horarios: [['Miércoles', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'lara-norry', nombre: 'Dr. Lara Norry, Rafael', especialidad: 'Neurología', foto: 'img/laranorry.jpeg',
    horarios: [['Lunes', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'norry', nombre: 'Dr. Norry, Gabriel', especialidad: 'Dermatologia', foto: 'img/norry.jpeg',
    horarios: [['Miércoles', '18:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'kollrich', nombre: 'Dra. Kollrich, Florencia', especialidad: 'Dermatología', foto: 'img/nuevokollrich.png',
    horarios: [['Lunes', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'de-la-fuente', nombre: 'Dra. De La Fuente, Jimena', especialidad: 'Odontologia - Ortodoncia', foto: 'img/delafuente.jpeg',
    horarios: [['Lunes a Viernes', '16:00 a 20:30 hs']] },
  { id: 'paz', nombre: 'Dr. Paz, Juan', especialidad: 'Neurología', foto: 'img/paz.jpeg',
    horarios: [['Sabados', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'carrizo', nombre: 'Dr. Carrizo, Gustavo', especialidad: 'Cirugia Gral. - Laparoscopia', foto: 'img/carrizo.jpeg',
    horarios: [['Lunes, Miércoles y Viernes', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'diaz', nombre: 'Dra. Díaz, Veronica', especialidad: 'Neurología - Electromiograma', foto: 'img/diaz.jpeg',
    horarios: [['Miércoles', '14:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'elias-grane', nombre: 'Dra. Elías Grane, Lourdes', especialidad: 'Clínica - Infectología', foto: 'img/eliasgrane.jpeg',
    horarios: [['Martes y Viernes', '16:00 a 20:30 hs']], cobertura: 'Todas las obras sociales' },
  { id: 'fernandez', nombre: 'Lic. Fernández, Paulina', especialidad: 'Nutricionista', foto: 'img/fernandez.jpeg',
    horarios: [['Lunes', '16:00 a 20:30 hs']] },
  // falta foto y horarios
  { id: null, nombre: 'Dra. Gil, Beatriz', especialidad: 'Neumonología', foto: null,
    horarios: [['Consultar horarios']], cobertura: 'Todas las obras sociales' },
  { id: null, nombre: 'Dra. Pedraza, Mariela', especialidad: 'Psiquiatría', foto: null,
    horarios: [['Consultar horarios']], cobertura: 'Todas las obras sociales' },
  { id: null, nombre: 'Lic. Acosta, Mariana', especialidad: 'Fonoaudiología', foto: null,
    horarios: [['Consultar horarios']], cobertura: 'Todas las obras sociales' },
];
