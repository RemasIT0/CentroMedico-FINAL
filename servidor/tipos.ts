// Tipos del servidor. Los campos se llaman igual que las columnas de la base

export type Rol = 'admin' | 'medico' | 'secretaria';

export type EstadoTurno = 'pendiente' | 'en_espera' | 'atendiendo' | 'atendido' | 'ausente' | 'cancelado';

// fila genérica
export type Fila = Record<string, any>;

// lo que devuelve un INSERT ... RETURNING id
export type ConId = { id: number };

// el usuario logueado (queda en req.usuario)
export type UsuarioSesion = {
  id: number;
  usuario: string;
  correo: string | null;
  rol: Rol;
  activo: boolean;
  medico_id: number | null; // solo si es médico
  nombre: string;
};

export type Turno = {
  id: number;
  paciente_id: number;
  medico_id: number;
  especialidad_id: number | null;
  fecha: string; // "AAAA-MM-DD"
  hora: string;  // "HH:MM"
  estado: EstadoTurno;
  origen: 'web' | 'panel';
};

export type Medico = {
  id: number;
  codigo: string;
  titulo: string;
  nombre: string;
  apellido: string;
  duracion_turno_min: number;
  turnos_online: boolean;
  activo: boolean;
  indicaciones: string | null;
  usuario_id: number | null;
} & Fila;

// franja de atención, ej: martes de 16:00 a 20:30
export type Horario = {
  dia_semana: number; // 0 = domingo ... 6 = sábado
  hora_inicio: string;
  hora_fin: string;
};

export type Especialidad = { id: number; nombre: string };
