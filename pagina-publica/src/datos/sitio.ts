/* =====================================================================
   CONTENIDO DEL SITIO: datos del centro y textos de las secciones.
   Para cambiar un texto de la página de inicio, se cambia acá.
   ===================================================================== */

export const CENTRO = {
  nombre: 'Centro Médico Palacio',
  email: 'admin@centromedicopalacio.com',
  direccion: '24 de Septiembre 2070',
  ciudad: 'Concepción (CP 4146), Tucumán',
  // Teléfono del paso 1 de turnos y del cartel del mapa
  telefono: '+54 (3865) 425356',
  telefonoLink: '+543865425356',
  // TELÉFONO y WHATSAPP del pie: a confirmar por el centro
  horarios: ['Lunes, Miércoles, Viernes: 16:00 - 20:30', 'Martes y Jueves: 8:00 - 20:30', 'Sábados: Cerrado', 'Domingos: Cerrado'],
  redes: [
    { nombre: 'Facebook', icono: 'fab fa-facebook-f', url: 'https://www.facebook.com/share/17XspoK9Nt/' },
    { nombre: 'Instagram', icono: 'fab fa-instagram', url: 'https://www.instagram.com/centromedicopalacio?igsh=MW14YTgwczB3cjA1dA==' },
  ],
  // Mapa: PROVISORIO, OpenStreetMap ubica la calle pero no el número 2070.
  // Reemplazar por las coordenadas exactas del edificio (clic derecho en Google Maps).
  mapa: { coordenadas: [-27.3442858, -65.594514] as [number, number], zoom: 16, direccion: '24 de Septiembre 2070, Concepción, Tucumán' },
};

export const SERVICIOS = [
  { titulo: 'Consultas Médicas', texto: 'Atención personalizada en múltiples especialidades médicas.', icono: 'fa-solid fa-stethoscope', color: 'text-acento', seccion: 'consultas' },
  { titulo: 'Estudios Médicos', texto: 'Diagnóstico preciso con tecnología moderna.', icono: 'fa-solid fa-heart-pulse', color: 'text-[#e53935]', seccion: 'estudios' },
  { titulo: 'Cirugías', texto: 'Procedimientos seguros realizados por profesionales especializados.', icono: 'fa-solid fa-user-doctor', color: 'text-[#d81b60]', seccion: 'cirugias' },
];

export const CONTADORES = [
  { numero: 20, prefijo: '+', texto: 'Especialistas' },
  { numero: 5000, prefijo: '+', texto: 'Pacientes atendidos' },
  { numero: 15, sufijo: ' años', texto: 'De experiencia' },
];

// Colores de los íconos (fondo y color)
export const COLORES: Record<string, string> = {
  azul: 'bg-[#e7f1ff] text-acento',
  rojo: 'bg-[#ffe7e7] text-[#e53935]',
  verde: 'bg-[#e8f8ee] text-[#28a745]',
  violeta: 'bg-[#f3e8ff] text-[#6f42c1]',
  cian: 'bg-[#e6f9fb] text-[#17a2b8]',
  naranja: 'bg-[#fff0e6] text-[#ff8800]',
  magenta: 'bg-[#fde7f3] text-[#c2185b]',
  gris: 'bg-[#f1f1f1] text-[#444]',
};

// "especialidad" es el valor del enlace: especialidadesturnos.html?especialidad=...
export const CONSULTAS = [
  { nombre: 'Otorrinolaringología', icono: 'bi bi-ear', color: 'azul', especialidad: 'otorrinolaringologia' },
  { nombre: 'Gastroenterología', icono: 'bi bi-capsule', color: 'verde', especialidad: 'gastroenterologia' },
  { nombre: 'Cardiología', icono: 'bi bi-heart-pulse', color: 'rojo', especialidad: 'cardiologia' },
  { nombre: 'Cirugía General y Digestiva', icono: 'bi bi-bandaid', color: 'gris', especialidad: 'cirugia-general' },
  { nombre: 'Neurología', icono: 'fa-solid fa-brain', color: 'violeta', especialidad: 'neurologia' },
  { nombre: 'Reumatología', icono: 'bi bi-person-lines-fill', color: 'cian', especialidad: 'reumatologia' },
  { nombre: 'Psicología', icono: 'fa-solid fa-comments', color: 'naranja', especialidad: 'psicologia' },
  { nombre: 'Obesidad y Diabetes', icono: 'bi bi-clipboard-pulse', color: 'rojo', especialidad: 'clinica-medica' },
  { nombre: 'Odontología – Ortodoncia', icono: 'bi bi-emoji-laughing', color: 'azul', especialidad: 'odontologia' },
  { nombre: 'Ginecología – Obstetricia', icono: 'bi bi-hospital', color: 'magenta', especialidad: 'ginecologia' },
  { nombre: 'Clínica Médica', icono: 'bi bi-hospital-fill', color: 'azul', especialidad: 'clinica-medica' },
  { nombre: 'Infectología', icono: 'bi bi-shield-plus', color: 'verde', especialidad: 'infectologia' },
  { nombre: 'Dermatología', icono: 'bi bi-droplet-half', color: 'naranja', especialidad: 'dermatologia' },
  { nombre: 'Nutrición', icono: 'bi bi-apple', color: 'rojo', especialidad: 'nutricion' },
];

export const ESTUDIOS = [
  { nombre: 'Otorrinolaringología', icono: 'fa-solid fa-ear-listen', color: 'azul', items: ['Rinofibrolaringoscopia', 'Fibroscopia', 'Rinoscopia', 'Otomicroscopia', 'Laringoscopia'] },
  { nombre: 'Gastroenterología', icono: 'bi bi-capsule', color: 'verde', items: ['Endoscopias digestivas'] },
  { nombre: 'Neurología', icono: 'fa-solid fa-brain', color: 'violeta', items: ['Electroencefalograma', 'Electromiograma'] },
  { nombre: 'Cardiología', icono: 'fa-solid fa-heart-pulse', color: 'rojo', items: ['Electrocardiograma', 'Ecocardiograma Doppler'] },
  { nombre: 'Ginecología', icono: 'fa-solid fa-hospital', color: 'magenta', items: ['Papanicolau'] },
  { nombre: 'Dermatología', icono: 'fa-solid fa-hand-dots', color: 'magenta', items: ['Biopsias', 'Cirugias'] },
  { nombre: 'Psicología', icono: 'fa-solid fa-hand-holding-heart', color: 'magenta', items: ['Psicoterapia jóvenes y adultos'] },
];

export const CIRUGIAS = [
  { nombre: 'Otorrinolaringología', items: ['Amigdalectomía', 'Adenoidectomía', 'Cirugía funcional de nariz', 'Cirugía estética de nariz', 'Cirugías de oído'] },
  { nombre: 'Cirugía General y Digestiva', items: ['Laparoscopía: apéndice, vesícula, hernias, reflujo, tumores', 'Cirugía ambulatoria: verrugas, abscesos, lipomas, quistes', 'Cirugía percutánea guiada por ecografía'] },
  { nombre: 'Ginecología', items: ['Histerectomía', 'Quistes de ovario'] },
  { nombre: 'Obstetricia', items: ['Cesáreas', 'Partos'] },
  { nombre: 'Anticoncepción', items: ['Ligadura tubaria', 'Colocación y extracción de DIU', 'Implante subdérmico (chip)'] },
  { nombre: 'Dermatologia', items: ['Extraccion de lunares', 'Extraccion de verrugas'] },
];
