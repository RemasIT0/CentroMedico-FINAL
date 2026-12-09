/* =====================================================================
   CONSULTAS A LA BASE: TURNOS
   ===================================================================== */
import { consultar, consultarUno } from '../conexion-bd.js';

// Lista de turnos con los datos del paciente y del médico.
// Filtros opcionales: fecha, medicoId, pacienteId.
export const listar = ({ fecha = null, medicoId = null, pacienteId = null }) =>
  consultar(
    `SELECT t.id, t.fecha, t.hora, t.estado, t.origen, t.medico_id, t.paciente_id,
            p.dni, p.nombre AS paciente_nombre, p.apellido AS paciente_apellido, p.telefono AS paciente_telefono,
            os.nombre AS obra_social, p.numero_afiliado,
            m.titulo || ' ' || m.nombre || ' ' || m.apellido AS medico,
            e.nombre AS especialidad,
            (SELECT c.id FROM consultas c WHERE c.turno_id = t.id) AS consulta_id,
            -- Días en que ya no se atiende (se cargó el feriado o la ausencia después de dar el turno)
            (SELECT f.nombre FROM feriados f WHERE f.fecha = t.fecha) AS feriado,
            EXISTS (SELECT 1 FROM ausencias_medico a
                    WHERE a.medico_id = t.medico_id AND t.fecha BETWEEN a.fecha_desde AND a.fecha_hasta) AS medico_ausente
     FROM turnos t
     JOIN pacientes p            ON p.id = t.paciente_id
     JOIN medicos m              ON m.id = t.medico_id
     LEFT JOIN especialidades e  ON e.id = t.especialidad_id
     LEFT JOIN obras_sociales os ON os.id = p.obra_social_id
     WHERE ($1::DATE IS NULL OR t.fecha = $1)
       AND ($2::INT  IS NULL OR t.medico_id = $2)
       AND ($3::INT  IS NULL OR t.paciente_id = $3)
     ORDER BY t.fecha ${pacienteId ? 'DESC' : 'ASC'}, t.hora, m.apellido
     LIMIT 500`,
    [fecha, medicoId, pacienteId],
  );

export const obtener = (id) => consultarUno('SELECT * FROM turnos WHERE id = $1', [id]);

// Horas ya tomadas de un médico en una fecha (los cancelados liberan el cupo)
export async function horasOcupadas(medicoId, fecha) {
  const filas = await consultar(
    `SELECT hora FROM turnos WHERE medico_id = $1 AND fecha = $2 AND estado <> 'cancelado'`,
    [medicoId, fecha],
  );
  return filas.map((fila) => fila.hora);
}

// Si dos personas reservan el mismo cupo a la vez, la base rechaza la segunda
// (índice "turnos_cupo_unico") con el código de error 23505.
export const crear = ({ pacienteId, medicoId, especialidadId, fecha, hora, origen, usuarioId }) =>
  consultarUno(
    `INSERT INTO turnos (paciente_id, medico_id, especialidad_id, fecha, hora, origen, creado_por)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [pacienteId, medicoId, especialidadId, fecha, hora, origen, usuarioId],
  );

// ¿El paciente ya tiene un turno (no anulado) con ese médico ese día? Devuelve su hora o null.
// "excluirId": al reprogramar, el turno que se está moviendo no cuenta.
export async function horaDelPacienteEseDia(pacienteId, medicoId, fecha, excluirId = null) {
  const fila = await consultarUno(
    `SELECT to_char(hora, 'HH24:MI') AS hora FROM turnos
     WHERE paciente_id = $1 AND medico_id = $2 AND fecha = $3 AND estado <> 'cancelado'
       AND ($4::INT IS NULL OR id <> $4) LIMIT 1`,
    [pacienteId, medicoId, fecha, excluirId],
  );
  return fila?.hora ?? null;
}

// ¿Ese turno ya tiene una consulta registrada?
export const tieneConsulta = async (turnoId) =>
  Boolean(await consultarUno('SELECT 1 FROM consultas WHERE turno_id = $1', [turnoId]));

// Turnos todavía por atender de un médico entre dos fechas (para avisar al cargar una ausencia)
export const porAtenderEntre = (medicoId, desde, hasta) =>
  consultar(
    `SELECT t.id, to_char(t.fecha, 'YYYY-MM-DD') AS fecha, to_char(t.hora, 'HH24:MI') AS hora,
            p.apellido || ', ' || p.nombre AS paciente, p.telefono
     FROM turnos t JOIN pacientes p ON p.id = t.paciente_id
     WHERE t.medico_id = $1 AND t.fecha BETWEEN $2 AND $3 AND t.estado IN ('pendiente', 'en_espera')
     ORDER BY t.fecha, t.hora`,
    [medicoId, desde, hasta],
  );

// Todos los turnos por atender de una fecha, de cualquier médico (para avisar al cargar un feriado)
export const porAtenderEnFecha = (fecha) =>
  consultar(
    `SELECT t.id, to_char(t.fecha, 'YYYY-MM-DD') AS fecha, to_char(t.hora, 'HH24:MI') AS hora,
            p.apellido || ', ' || p.nombre AS paciente, p.telefono,
            m.titulo || ' ' || m.apellido AS medico
     FROM turnos t JOIN pacientes p ON p.id = t.paciente_id JOIN medicos m ON m.id = t.medico_id
     WHERE t.fecha = $1 AND t.estado IN ('pendiente', 'en_espera')
     ORDER BY t.hora, m.apellido`,
    [fecha],
  );

// Mueve un turno a otro día u horario del mismo médico. Vuelve a "pendiente"
// (si había quedado como "no vino", el paciente tiene un turno nuevo).
// Si otro tomó ese cupo en el mismo instante, la base lo rechaza (turnos_cupo_unico).
export const reprogramar = (id, fecha, hora) =>
  consultar(`UPDATE turnos SET fecha = $2, hora = $3, estado = 'pendiente' WHERE id = $1`, [id, fecha, hora]);

export const cambiarEstado = (bd, id, estado) =>
  bd.consultar('UPDATE turnos SET estado = $2 WHERE id = $1', [id, estado]);

// Cantidad de turnos de un día por estado: { pendiente: 4, atendido: 2, ... }
export async function resumenDelDia(fecha, medicoId = null) {
  const filas = await consultar(
    `SELECT estado, COUNT(*)::INT AS cantidad FROM turnos
     WHERE fecha = $1 AND ($2::INT IS NULL OR medico_id = $2)
     GROUP BY estado`,
    [fecha, medicoId],
  );
  return Object.fromEntries(filas.map((fila) => [fila.estado, fila.cantidad]));
}
