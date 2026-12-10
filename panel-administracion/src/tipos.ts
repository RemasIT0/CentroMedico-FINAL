// Tipos del panel: la forma de lo que manda el servidor
import type { ChangeEvent } from 'react';

export type Rol = 'admin' | 'medico' | 'secretaria';

export type EstadoTurno = 'pendiente' | 'en_espera' | 'atendiendo' | 'atendido' | 'ausente' | 'cancelado';

// usuario logueado
export type Usuario = {
  id: number;
  usuario: string;
  correo: string | null;
  rol: Rol;
  nombre: string;
  medico_id: number | null;
};

// turno de la lista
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
  // horas reales, para calcular el atraso
  llego_en: string | null;
  llamado_en: string | null;
  terminado_en: string | null;
  duracion: number;            // minutos por turno
  maneja_recepcion: boolean;
  manejado_por: 'medico' | 'recepcion' | null;
};

// día con cupos libres
export type DiaConCupo = { fecha: string; libres: number; primero: string };

// turnos de un día (para la tira)
export type DiaConTurnos = { fecha: string; turnos: number; en_espera: number; a_reprogramar: number };

export type Horario = { dia_semana: number; hora_inicio: string; hora_fin: string };

export type Especialidad = { id: number; nombre: string };

// médico de la lista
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
  maneja_recepcion: boolean;  // no usa el panel
  usuario_id: number | null;
  foto: string | null;
  especialidades: Especialidad[];
  horarios: Horario[];
};

// paciente de la búsqueda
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

// turno que cayó en feriado o ausencia
export type TurnoAfectado = { id: number; fecha: string; hora: string; paciente: string; telefono: string | null; medico?: string };

// cupos de un día
export type CuposDelDia = { cupos: string[]; libres: string[]; motivo: string | null; feriado?: string };

// movimiento del registro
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

// evento de input, select o textarea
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
  usuario_nombre: string | null;
  usuario_activo: boolean | null;
  usuario_rol: Rol | null;
};

// usuario de la lista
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

// ficha del médico
export type FichaMedico = Omit<Medico, 'especialidades' | 'horarios'> & {
  dni: string | null;
  correo: string | null;
  nota_publica: string | null;
  indicaciones: string | null;
  especialidades: Especialidad[];
  horarios: Horario[];
  ausencias: Ausencia[];
  acceso?: { id: number; usuario: string; activo: boolean } | null; // solo para el admin
  duracion_real: { promedio_min: number | null; consultas: number } | null;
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

// ficha del paciente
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
