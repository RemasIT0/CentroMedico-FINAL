/* =====================================================================
   TIPOS DEL PANEL
   ---------------------------------------------------------------------
   La forma de los datos que manda el servidor (servidor/rutas). Los
   nombres de los campos son los mismos que usa el servidor, así
   TypeScript avisa si una pantalla lee un campo que no existe.
   ===================================================================== */
import type { ChangeEvent } from 'react';

export type Rol = 'admin' | 'medico' | 'secretaria';

export type EstadoTurno = 'pendiente' | 'en_espera' | 'atendiendo' | 'atendido' | 'ausente' | 'cancelado';

// Usuario con sesión abierta (GET /api/sesion/yo)
export type Usuario = {
  id: number;
  usuario: string;
  correo: string | null;
  rol: Rol;
  nombre: string;
  medico_id: number | null; // si tiene agenda propia
};

// Un turno de la lista (GET /api/turnos)
export type Turno = {
  id: number;
  fecha: string; // "AAAA-MM-DD"
  hora: string;  // "HH:MM"
  estado: EstadoTurno;
  origen: 'web' | 'panel';
  medico_id: number;
  paciente_id: number;
  especialidad_id: number | null;
  dni: string;
  paciente_nombre: string;
  paciente_apellido: string;
  paciente_telefono: string | null;
  obra_social: string | null;
  numero_afiliado: string | null;
  medico: string;
  especialidad: string | null;
  consulta_id: number | null;
  feriado: string | null;
  medico_ausente: boolean;
  // Horas REALES de cada paso (ISO), para calcular atrasos
  llego_en: string | null;     // recepción marcó "Llegó"
  llamado_en: string | null;   // el médico lo llamó
  terminado_en: string | null; // terminó la consulta
  duracion: number;            // minutos por turno de ese médico
  maneja_recepcion: boolean;   // ese día el consultorio lo maneja recepción (médico sin panel)
  manejado_por: 'medico' | 'recepcion' | null; // quién lo hizo pasar / lo terminó
};

// Un día con cupos libres de un médico (GET /api/turnos/dias-libres)
export type DiaConCupo = { fecha: string; libres: number; primero: string };

// Cuántos turnos hay un día (GET /api/turnos/por-dia)
export type DiaConTurnos = { fecha: string; turnos: number; en_espera: number; a_reprogramar: number };

export type Horario = { dia_semana: number; hora_inicio: string; hora_fin: string };

export type Especialidad = { id: number; nombre: string };

// Un médico de la lista (GET /api/medicos)
export type Medico = {
  id: number;
  codigo: string;
  titulo: string;
  nombre: string;
  apellido: string;
  matricula: string | null;
  telefono: string | null;
  duracion_turno_min: number;
  turnos_online: boolean;
  activo: boolean;
  maneja_recepcion: boolean;  // no usa el panel: recepción le hace pasar los pacientes
  usuario_id: number | null;
  foto: string | null;
  especialidades: Especialidad[];
  horarios: Horario[];
};

// Un paciente encontrado en la búsqueda (GET /api/pacientes?buscar=)
export type PacienteResumen = {
  id: number;
  dni: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  fecha_nacimiento: string | null;
  obra_social: string | null;
};

export type ObraSocial = { id: number; nombre: string; activa: boolean };
export type Localidad = { id: number; nombre: string; provincia: string; codigo_postal: string | null };

// Turno que quedó en un día sin atención (feriado o ausencia del médico)
export type TurnoAfectado = { id: number; fecha: string; hora: string; paciente: string; telefono: string | null; medico?: string };

// Cupos de un día (GET /api/turnos/cupos)
export type CuposDelDia = { cupos: string[]; libres: string[]; motivo: string | null; feriado?: string };

// Un movimiento del registro de actividad
export type Actividad = {
  id: number;
  fecha: string;
  accion: string;
  tabla: string;
  registro_id: number | null;
  detalle: string | null;
  sobre?: string | null;
  usuario?: string | null;
};

// Evento de un campo de formulario que cambió (input, select o textarea).
// Sirve para los tres: e.target.value siempre está, y e.target.checked en las casillas.
export type CambioDeCampo = ChangeEvent<HTMLInputElement & HTMLSelectElement & HTMLTextAreaElement>;

export type Feriado = { id: number; fecha: string; nombre: string };

export type Empleado = {
  id: number;
  nombre: string;
  apellido: string;
  dni: string | null;
  puesto: string;
  telefono: string | null;
  correo: string | null;
  fecha_ingreso: string | null;
  activo: boolean;
  usuario_id: number | null;
  usuario_nombre: string | null; // con qué usuario entra al panel (si tiene)
  usuario_activo: boolean | null;
  usuario_rol: Rol | null;
};

// Un usuario del panel en la lista de la sección Usuarios (GET /api/usuarios)
export type UsuarioDelPanel = {
  id: number;
  usuario: string;
  correo: string | null;
  rol: Rol;
  activo: boolean;
  creado_en: string;
  medico_id: number | null;
  empleado_id: number | null;
  nombre: string;
  ultima_conexion: string | null;
  ultima_actividad: string | null;
};

export type Ausencia = { id: number; fecha_desde: string; fecha_hasta: string; motivo: string | null };

// Ficha completa de un médico (GET /api/medicos/:id)
export type FichaMedico = Omit<Medico, 'especialidades' | 'horarios'> & {
  dni: string | null;
  correo: string | null;
  nota_publica: string | null;
  indicaciones: string | null;
  especialidades: Especialidad[];
  horarios: Horario[];
  ausencias: Ausencia[];
  acceso?: { id: number; usuario: string; activo: boolean } | null; // solo lo recibe el admin
  duracion_real: { promedio_min: number | null; consultas: number } | null; // últimos 60 días
};

export type Consulta = {
  id: number;
  fecha: string;
  motivo: string | null;
  diagnostico: string | null;
  indicaciones: string | null;
  notas: string | null;
  medico_id: number;
  medico: string;
};

export type Antecedente = { id: number; tipo: string; descripcion: string; creado_en: string };

// Ficha completa de un paciente (GET /api/pacientes/:id)
export type FichaPaciente = {
  id: number;
  dni: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string | null;
  sexo: 'F' | 'M' | 'X' | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  localidad_id: number | null;
  localidad: string | null;
  obra_social_id: number | null;
  obra_social: string | null;
  numero_afiliado: string | null;
  turnos: Turno[];
  puede_ver_historial: boolean;
  consultas: Consulta[];
  antecedentes: Antecedente[];
};
