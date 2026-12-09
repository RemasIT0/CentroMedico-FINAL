/* =====================================================================
   CONSULTAS A LA BASE: REGISTRO DE ACTIVIDAD
   Deja constancia de quién creó, modificó o eliminó cada cosa.
   ===================================================================== */
import { consultar } from '../conexion-bd.ts';

// usuarioId = null cuando la acción viene de la página pública (turno web)
export async function registrar(
  usuarioId: number | null, accion: string, tabla: string, registroId: number | null = null, detalle: string | null = null,
): Promise<void> {
  try {
    await consultar(
      'INSERT INTO registro_actividad (usuario_id, accion, tabla, registro_id, detalle) VALUES ($1, $2, $3, $4, $5)',
      [usuarioId, accion, tabla, registroId, detalle],
    );
  } catch (error) {
    // Si falla el registro no se frena la operación principal, pero queda en la consola
    console.error('No se pudo guardar el registro de actividad:', (error as Error).message);
  }
}

// Historial de UN usuario, lo más nuevo primero. "sobre" dice a quién se refiere
// cada acción (el paciente del turno, el médico de los horarios, etc.); queda
// vacío si ese registro ya se borró.
export const listarDeUsuario = (usuarioId: number, limite = 300) =>
  consultar(
    `SELECT r.id, r.fecha, r.accion, r.tabla, r.registro_id, r.detalle,
            CASE r.tabla
              WHEN 'pacientes'    THEN (SELECT p.apellido || ', ' || p.nombre FROM pacientes p WHERE p.id = r.registro_id)
              WHEN 'turnos'       THEN (SELECT p.apellido || ', ' || p.nombre || ' (' || to_char(t.fecha, 'DD/MM') || ' ' || to_char(t.hora, 'HH24:MI') || ')'
                                          FROM turnos t JOIN pacientes p ON p.id = t.paciente_id WHERE t.id = r.registro_id)
              WHEN 'consultas'    THEN (SELECT p.apellido || ', ' || p.nombre FROM consultas c JOIN pacientes p ON p.id = c.paciente_id WHERE c.id = r.registro_id)
              WHEN 'antecedentes' THEN (SELECT p.apellido || ', ' || p.nombre FROM antecedentes a JOIN pacientes p ON p.id = a.paciente_id WHERE a.id = r.registro_id)
              WHEN 'medicos'      THEN (SELECT m.titulo || ' ' || m.nombre || ' ' || m.apellido FROM medicos m WHERE m.id = r.registro_id)
              WHEN 'horarios_medico' THEN (SELECT m.titulo || ' ' || m.nombre || ' ' || m.apellido FROM medicos m WHERE m.id = r.registro_id)
              WHEN 'ausencias_medico' THEN (SELECT m.titulo || ' ' || m.nombre || ' ' || m.apellido FROM medicos m WHERE m.id = r.registro_id)
              WHEN 'empleados'    THEN (SELECT e.nombre || ' ' || e.apellido FROM empleados e WHERE e.id = r.registro_id)
              WHEN 'obras_sociales' THEN (SELECT o.nombre FROM obras_sociales o WHERE o.id = r.registro_id)
              WHEN 'usuarios'     THEN (SELECT u.usuario FROM usuarios u WHERE u.id = r.registro_id AND u.id <> r.usuario_id)
            END AS sobre
     FROM registro_actividad r
     WHERE r.usuario_id = $1
     ORDER BY r.fecha DESC
     LIMIT $2`,
    [usuarioId, limite],
  );

export const listarRecientes = () =>
  consultar(
    `SELECT r.id, r.fecha, r.accion, r.tabla, r.registro_id, r.detalle, u.usuario AS usuario
     FROM registro_actividad r
     LEFT JOIN usuarios u ON u.id = r.usuario_id
     ORDER BY r.fecha DESC
     LIMIT 200`,
  );
