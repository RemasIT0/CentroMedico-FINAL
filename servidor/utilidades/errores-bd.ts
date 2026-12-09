/* =====================================================================
   TRADUCCIÓN DE LOS ERRORES DE LA BASE DE DATOS A MENSAJES CLAROS
   ---------------------------------------------------------------------
   Cuando la base rechaza algo (un DNI repetido, un cupo ya tomado...)
   devuelve un código técnico. Acá se convierte en un mensaje para el
   usuario. Códigos de PostgreSQL:
     23505  valor repetido (UNIQUE)
     23503  está siendo usado por otro registro (FOREIGN KEY)
     23514  no cumple una regla (CHECK)
   ===================================================================== */

// Nombre de la regla (índice o restricción) -> mensaje
const MENSAJES_REPETIDO: Record<string, string> = {
  turnos_cupo_unico: 'Ese horario ya fue reservado. Elegí otro.',
  consultas_turno_id_key: 'Este turno ya tiene su consulta registrada.',
  pacientes_dni_key: 'Ya hay un paciente con ese DNI.',
  medicos_dni_key: 'Ya hay un médico con ese DNI.',
  medicos_codigo_key: 'Ya hay un médico con ese código para la web.',
  medicos_usuario_id_key: 'Ese usuario ya está vinculado a otro médico.',
  empleados_dni_key: 'Ya hay un empleado con ese DNI.',
  empleados_usuario_id_key: 'Ese usuario ya está vinculado a otro empleado.',
  usuarios_correo_key: 'Ya hay un usuario con ese correo.',
  usuarios_usuario_unico: 'Ese nombre de usuario ya está en uso. Elegí otro.',
  obras_sociales_nombre_key: 'Esa obra social ya existe.',
  especialidades_nombre_key: 'Esa especialidad ya existe.',
  localidades_nombre_provincia_key: 'Esa localidad ya existe.',
  feriados_fecha_key: 'Esa fecha ya está cargada como feriado.',
};

// Lo que trae un error de PostgreSQL (librería pg)
type ErrorDePostgres = { code?: string; constraint?: string };

// Devuelve { estado, mensaje } si es un error conocido, o null si no
export function traducirErrorDeBaseDeDatos(error: ErrorDePostgres): { estado: number; mensaje: string } | null {
  switch (error.code) {
    case '23505':
      return { estado: 409, mensaje: MENSAJES_REPETIDO[error.constraint ?? ''] || 'Ya existe un registro con esos datos.' };
    case '23503':
      return { estado: 409, mensaje: 'No se puede: hay otros datos que dependen de este (por ejemplo, turnos cargados).' };
    case '23514':
    case '22P02':
    case '22007':
    case '22008':
      return { estado: 400, mensaje: 'Algún dato no es válido. Revisá el formulario.' };
    default:
      return null;
  }
}
