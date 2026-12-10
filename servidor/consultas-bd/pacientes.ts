// Consultas de pacientes (solo datos personales, lo clínico va aparte)
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';
import type { Fila } from '../tipos.ts';

// campos del formulario
export const CAMPOS = [
  'dni', 'nombre', 'apellido', 'fecha_nacimiento', 'sexo', 'telefono', 'correo',
  'direccion', 'localidad_id', 'obra_social_id', 'numero_afiliado',
];

// Saca acentos para que "perez" encuentre "Pérez"
const SIN_ACENTOS = (sql: string) => `translate(lower(${sql}), 'áéíóúüñ', 'aeiouun')`;

// Busca por DNI, nombre o apellido (con medicoId, solo sus pacientes)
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

// Busca un paciente por id
export const obtener = (id: number) =>
  consultarUno(
    `SELECT p.*, l.nombre AS localidad, os.nombre AS obra_social
     FROM pacientes p
     LEFT JOIN localidades l     ON l.id = p.localidad_id
     LEFT JOIN obras_sociales os ON os.id = p.obra_social_id
     WHERE p.id = $1`,
    [id],
  );

// Busca por DNI
export const obtenerPorDni = (dni: string) =>
  consultarUno<{ id: number; dni: string; nombre: string; apellido: string }>('SELECT id, dni, nombre, apellido FROM pacientes WHERE dni = $1', [dni]);

// Alta de paciente
export const crear = (datos: Fila) =>
  insertar(
    `INSERT INTO pacientes (${CAMPOS.join(', ')})
     VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(', ')})
     RETURNING id`,
    CAMPOS.map((campo) => datos[campo]),
  );

// Modifica un paciente
export const modificar = (id: number, datos: Fila) =>
  consultar(
    `UPDATE pacientes SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 2}`).join(', ')} WHERE id = $1`,
    [id, ...CAMPOS.map((campo) => datos[campo])],
  );

// Borra un paciente
export const eliminar = (id: number) => consultar('DELETE FROM pacientes WHERE id = $1', [id]);

// Cuenta turnos y consultas (si tiene, no se puede borrar)
export const contarHistoria = async (id: number, hoy: string) =>
  (await consultarUno<{ turnos: number; por_venir: number; consultas: number }>(
    `SELECT (SELECT COUNT(*)::INT FROM turnos WHERE paciente_id = $1) AS turnos,
            (SELECT COUNT(*)::INT FROM turnos WHERE paciente_id = $1 AND fecha >= $2
                AND estado IN ('pendiente', 'en_espera')) AS por_venir,
            (SELECT COUNT(*)::INT FROM consultas WHERE paciente_id = $1) AS consultas`,
    [id, hoy],
  ))!;

// Si el paciente tuvo o tiene turno con ese médico
export async function esPacienteDelMedico(pacienteId: number, medicoId: number): Promise<boolean> {
  const fila = await consultarUno('SELECT 1 FROM turnos WHERE paciente_id = $1 AND medico_id = $2 LIMIT 1', [pacienteId, medicoId]);
  return Boolean(fila);
}
