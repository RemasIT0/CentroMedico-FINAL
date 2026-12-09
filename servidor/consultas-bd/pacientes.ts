/* =====================================================================
   CONSULTAS A LA BASE: PACIENTES (datos personales, NO clínicos)
   Los datos clínicos están en historial-clinico.ts
   ===================================================================== */
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';
import type { Fila } from '../tipos.ts';

// Campos que se guardan desde el formulario del panel
export const CAMPOS = [
  'dni', 'nombre', 'apellido', 'fecha_nacimiento', 'sexo', 'telefono', 'correo',
  'direccion', 'localidad_id', 'obra_social_id', 'numero_afiliado',
];

// Quita acentos y pasa a minúsculas, para que "perez" encuentre a "Pérez".
// (translate es SQL estándar de PostgreSQL: no depende de extensiones)
const SIN_ACENTOS = (sql: string) => `translate(lower(${sql}), 'áéíóúüñ', 'aeiouun')`;

// Búsqueda por DNI, nombre o apellido. Si se pasa medicoId, solo los
// pacientes que tuvieron (o tienen) turno con ese médico.
export function buscar(texto: string, { medicoId = null }: { medicoId?: number | null } = {}) {
  return consultar(
    `SELECT p.id, p.dni, p.nombre, p.apellido, p.telefono, p.fecha_nacimiento, os.nombre AS obra_social
     FROM pacientes p
     LEFT JOIN obras_sociales os ON os.id = p.obra_social_id
     WHERE ($1::TEXT = '' OR p.dni LIKE replace($1::TEXT, '.', '') || '%'
            OR ${SIN_ACENTOS("p.apellido || ' ' || p.nombre")} LIKE '%' || ${SIN_ACENTOS('$1::TEXT')} || '%'
            OR ${SIN_ACENTOS("p.nombre || ' ' || p.apellido")} LIKE '%' || ${SIN_ACENTOS('$1::TEXT')} || '%')
       AND ($2::INT IS NULL OR EXISTS (SELECT 1 FROM turnos t WHERE t.paciente_id = p.id AND t.medico_id = $2))
     ORDER BY p.apellido, p.nombre
     LIMIT 50`,
    [texto, medicoId],
  );
}

export const obtener = (id: number) =>
  consultarUno(
    `SELECT p.*, l.nombre AS localidad, os.nombre AS obra_social
     FROM pacientes p
     LEFT JOIN localidades l     ON l.id = p.localidad_id
     LEFT JOIN obras_sociales os ON os.id = p.obra_social_id
     WHERE p.id = $1`,
    [id],
  );

export const obtenerPorDni = (dni: string) =>
  consultarUno<{ id: number; dni: string; nombre: string; apellido: string }>('SELECT id, dni, nombre, apellido FROM pacientes WHERE dni = $1', [dni]);

export const crear = (datos: Fila) =>
  insertar(
    `INSERT INTO pacientes (${CAMPOS.join(', ')})
     VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(', ')})
     RETURNING id`,
    CAMPOS.map((campo) => datos[campo]),
  );

export const modificar = (id: number, datos: Fila) =>
  consultar(
    `UPDATE pacientes SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 2}`).join(', ')} WHERE id = $1`,
    [id, ...CAMPOS.map((campo) => datos[campo])],
  );

export const eliminar = (id: number) => consultar('DELETE FROM pacientes WHERE id = $1', [id]);

// Lo que impide eliminar a un paciente: sus turnos (aunque estén anulados) y sus consultas.
// Los antecedentes no cuentan: se borran junto con el paciente.
export const contarHistoria = async (id: number, hoy: string) =>
  (await consultarUno<{ turnos: number; por_venir: number; consultas: number }>(
    `SELECT (SELECT COUNT(*)::INT FROM turnos WHERE paciente_id = $1) AS turnos,
            (SELECT COUNT(*)::INT FROM turnos WHERE paciente_id = $1 AND fecha >= $2
                AND estado IN ('pendiente', 'en_espera')) AS por_venir,
            (SELECT COUNT(*)::INT FROM consultas WHERE paciente_id = $1) AS consultas`,
    [id, hoy],
  ))!; // una consulta de COUNT siempre devuelve una fila

// ¿El médico atendió o tiene turno con este paciente? (para permitirle ver su historial)
export async function esPacienteDelMedico(pacienteId: number, medicoId: number): Promise<boolean> {
  const fila = await consultarUno('SELECT 1 FROM turnos WHERE paciente_id = $1 AND medico_id = $2 LIMIT 1', [pacienteId, medicoId]);
  return Boolean(fila);
}
