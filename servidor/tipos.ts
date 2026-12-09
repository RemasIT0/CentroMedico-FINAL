/* =====================================================================
   TIPOS COMPARTIDOS DEL SERVIDOR
   ---------------------------------------------------------------------
   Describen la forma de los datos que vienen de la base. TypeScript los
   usa para avisar (antes de ejecutar) si se escribe mal un campo, por
   ejemplo "turno.medicoId" en vez de "turno.medico_id".

   Los nombres de los campos son los mismos que las columnas de las
   tablas (base-de-datos/migraciones).
   ===================================================================== */

export type Rol = 'admin' | 'medico' | 'secretaria';

export type EstadoTurno = 'pendiente' | 'en_espera' | 'atendiendo' | 'atendido' | 'ausente' | 'cancelado';

// Una fila cualquiera de una consulta (cuando no hace falta detallar sus campos)
export type Fila = Record<string, any>;

// Fila que devuelve un INSERT ... RETURNING id
export type ConId = { id: number };

// Usuario con sesión abierta (lo deja requiereSesion en req.usuario)
export type UsuarioSesion = {
  id: number;
  usuario: string;
  correo: string | null;
  rol: Rol;
  activo: boolean;
  medico_id: number | null; // si es médico: su ficha (tiene agenda propia)
  nombre: string;           // nombre para mostrar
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

// Una franja de atención: "los martes de 16:00 a 20:30"
export type Horario = {
  dia_semana: number; // 0 = domingo ... 6 = sábado
  hora_inicio: string;
  hora_fin: string;
};

export type Especialidad = { id: number; nombre: string };
