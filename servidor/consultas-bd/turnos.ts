/* =====================================================================
   CONSULTAS A LA BASE: TURNOS
   ===================================================================== */
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';
import type { ConexionTransaccion } from '../conexion-bd.ts';
import type { EstadoTurno, Turno } from '../tipos.ts';

export type FiltrosTurnos = { fecha?: string | null; medicoId?: number | null; pacienteId?: number | null };

// Lista de turnos con los datos del paciente y del médico.
// Filtros opcionales: fecha, medicoId, pacienteId.
export const listar = ({ fecha = null, medicoId = null, pacienteId = null }: FiltrosTurnos) =>
  consultar(
    `SELECT t.id, t.fecha, t.hora, t.estado, t.origen, t.medico_id, t.paciente_id, t.especialidad_id,
            t.llego_en, t.llamado_en, t.terminado_en, m.duracion_turno_min AS duracion, t.manejado_por,
            -- ¿Ese día el consultorio lo maneja recepción? (cambio del día, o lo habitual del médico)
            COALESCE((SELECT d.maneja_recepcion FROM manejo_del_dia d WHERE d.medico_id = t.medico_id AND d.fecha = t.fecha),
                     m.maneja_recepcion) AS maneja_recepcion,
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

export const obtener = (id: number) => consultarUno<Turno>('SELECT * FROM turnos WHERE id = $1', [id]);

// Horas ya tomadas de un médico en una fecha (los cancelados liberan el cupo)
export async function horasOcupadas(medicoId: number, fecha: string): Promise<string[]> {
  const filas = await consultar<{ hora: string }>(
    `SELECT hora FROM turnos WHERE medico_id = $1 AND fecha = $2 AND estado <> 'cancelado'`,
    [medicoId, fecha],
  );
  return filas.map((fila) => fila.hora);
}

// Horas tomadas de un médico entre dos fechas: [{ fecha, hora }] (para buscar días con cupo)
export const horasOcupadasEntre = (medicoId: number, desde: string, hasta: string) =>
  consultar<{ fecha: string; hora: string }>(
    `SELECT fecha, hora FROM turnos
     WHERE medico_id = $1 AND fecha BETWEEN $2 AND $3 AND estado <> 'cancelado'`,
    [medicoId, desde, hasta],
  );

// Si dos personas reservan el mismo cupo a la vez, la base rechaza la segunda
// (índice "turnos_cupo_unico") con el código de error 23505.
export type TurnoNuevo = {
  pacienteId: number; medicoId: number; especialidadId: number | null;
  fecha: string; hora: string; origen: 'web' | 'panel'; usuarioId: number | null;
};

export const crear = ({ pacienteId, medicoId, especialidadId, fecha, hora, origen, usuarioId }: TurnoNuevo) =>
  insertar(
    `INSERT INTO turnos (paciente_id, medico_id, especialidad_id, fecha, hora, origen, creado_por)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [pacienteId, medicoId, especialidadId, fecha, hora, origen, usuarioId],
  );

// ¿El paciente ya tiene un turno (no anulado) con ese médico ese día? Devuelve su hora o null.
// "excluirId": al reprogramar, el turno que se está moviendo no cuenta.
export async function horaDelPacienteEseDia(
  pacienteId: number, medicoId: number, fecha: string, excluirId: number | null = null,
): Promise<string | null> {
  const fila = await consultarUno<{ hora: string }>(
    `SELECT to_char(hora, 'HH24:MI') AS hora FROM turnos
     WHERE paciente_id = $1 AND medico_id = $2 AND fecha = $3 AND estado <> 'cancelado'
       AND ($4::INT IS NULL OR id <> $4) LIMIT 1`,
    [pacienteId, medicoId, fecha, excluirId],
  );
  return fila?.hora ?? null;
}

// ¿El paciente ya tiene, ese día, un turno (con CUALQUIER médico) que se superpone con
// el horario pedido? Cada turno ocupa la duración del turno de su médico, así que dos
// turnos seguidos (cardiología 17:00 y otorrino 17:30) sí se permiten.
// "excluirId": al reprogramar, el turno que se está moviendo no cuenta.
export async function turnoQueSeSuperpone(
  pacienteId: number, fecha: string, hora: string, duracionMin: number, excluirId: number | null = null,
): Promise<{ hora: string; medico: string } | null> {
  return consultarUno<{ hora: string; medico: string }>(
    `SELECT to_char(t.hora, 'HH24:MI') AS hora, m.titulo || ' ' || m.nombre || ' ' || m.apellido AS medico
     FROM turnos t JOIN medicos m ON m.id = t.medico_id
     WHERE t.paciente_id = $1 AND t.fecha = $2 AND t.estado NOT IN ('cancelado', 'ausente')
       AND ($5::INT IS NULL OR t.id <> $5)
       AND t.hora < $3::TIME + make_interval(mins => $4::INT)
       AND $3::TIME < t.hora + make_interval(mins => m.duracion_turno_min)
     ORDER BY t.hora LIMIT 1`,
    [pacienteId, fecha, hora, duracionMin, excluirId],
  );
}

// ¿Hay otro turno vigente (no anulado) en ese horario del médico?
export const cupoOcupadoPorOtro = async (medicoId: number, fecha: string, hora: string, excluirId: number) =>
  Boolean(await consultarUno(
    `SELECT 1 FROM turnos WHERE medico_id = $1 AND fecha = $2 AND hora = $3 AND estado <> 'cancelado' AND id <> $4`,
    [medicoId, fecha, hora, excluirId],
  ));

// ¿Ese turno ya tiene una consulta registrada?
export const tieneConsulta = async (turnoId: number) =>
  Boolean(await consultarUno('SELECT 1 FROM consultas WHERE turno_id = $1', [turnoId]));

// Turnos todavía por atender de un médico entre dos fechas (para avisar al cargar una ausencia)
export const porAtenderEntre = (medicoId: number, desde: string, hasta: string) =>
  consultar(
    `SELECT t.id, to_char(t.fecha, 'YYYY-MM-DD') AS fecha, to_char(t.hora, 'HH24:MI') AS hora,
            p.apellido || ', ' || p.nombre AS paciente, p.telefono
     FROM turnos t JOIN pacientes p ON p.id = t.paciente_id
     WHERE t.medico_id = $1 AND t.fecha BETWEEN $2 AND $3 AND t.estado IN ('pendiente', 'en_espera')
     ORDER BY t.fecha, t.hora`,
    [medicoId, desde, hasta],
  );

// Todos los turnos por atender de una fecha, de cualquier médico (para avisar al cargar un feriado)
export const porAtenderEnFecha = (fecha: string) =>
  consultar(
    `SELECT t.id, to_char(t.fecha, 'YYYY-MM-DD') AS fecha, to_char(t.hora, 'HH24:MI') AS hora,
            p.apellido || ', ' || p.nombre AS paciente, p.telefono,
            m.titulo || ' ' || m.apellido AS medico
     FROM turnos t JOIN pacientes p ON p.id = t.paciente_id JOIN medicos m ON m.id = t.medico_id
     WHERE t.fecha = $1 AND t.estado IN ('pendiente', 'en_espera')
     ORDER BY t.hora, m.apellido`,
    [fecha],
  );

// Mueve un turno a otro día, horario o médico. Vuelve a "pendiente"
// (si había quedado como "no vino", el paciente tiene un turno nuevo).
// Si otro tomó ese cupo en el mismo instante, la base lo rechaza (turnos_cupo_unico).
export const reprogramar = (
  id: number, { fecha, hora, medicoId, especialidadId }: { fecha: string; hora: string; medicoId: number; especialidadId: number | null },
) =>
  consultar(
    `UPDATE turnos SET fecha = $2, hora = $3, medico_id = $4, especialidad_id = $5, estado = 'pendiente',
                       llego_en = NULL, llamado_en = NULL, terminado_en = NULL
     WHERE id = $1`,
    [id, fecha, hora, medicoId, especialidadId],
  );

// El paciente que el médico tiene en el consultorio ahora (si hay uno), sin contar "excluirId"
export const enConsultaCon = (medicoId: number, excluirId: number) =>
  consultarUno<{ id: number; hora: string; paciente_nombre: string; paciente_apellido: string }>(
    `SELECT t.id, t.hora, p.nombre AS paciente_nombre, p.apellido AS paciente_apellido
     FROM turnos t JOIN pacientes p ON p.id = t.paciente_id
     WHERE t.medico_id = $1 AND t.estado = 'atendiendo' AND t.id <> $2
     LIMIT 1`,
    [medicoId, excluirId],
  );

// Cambia el estado y anota la hora REAL de cada paso (migración 005):
//   en_espera -> llego_en · atendiendo -> llamado_en · atendido -> terminado_en
// Si se deshace un paso (por ejemplo "Deshacer llegada"), se borran las horas de los pasos siguientes.
// manejadoPor: quién lo hace pasar / termina ('medico' desde su panel o 'recepcion')
export const cambiarEstado = (bd: ConexionTransaccion, id: number, estado: EstadoTurno, manejadoPor: 'medico' | 'recepcion' | null = null) =>
  bd.consultar(
    `UPDATE turnos SET
       estado = $2::VARCHAR,
       manejado_por = CASE WHEN $2::VARCHAR IN ('atendiendo', 'atendido') THEN COALESCE($3::VARCHAR, manejado_por)
                           WHEN $2::VARCHAR IN ('pendiente', 'en_espera') THEN NULL ELSE manejado_por END,
       llego_en = CASE WHEN $2::VARCHAR = 'en_espera' THEN COALESCE(llego_en, NOW())
                       WHEN $2::VARCHAR = 'pendiente' THEN NULL ELSE llego_en END,
       llamado_en = CASE WHEN $2::VARCHAR = 'atendiendo' THEN COALESCE(llamado_en, NOW())
                         WHEN $2::VARCHAR IN ('pendiente', 'en_espera') THEN NULL ELSE llamado_en END,
       terminado_en = CASE WHEN $2::VARCHAR = 'atendido' THEN COALESCE(terminado_en, NOW())
                           WHEN $2::VARCHAR IN ('pendiente', 'en_espera', 'atendiendo') THEN NULL ELSE terminado_en END
     WHERE id = $1`,
    [id, estado, manejadoPor],
  );

// Cuántos turnos hay cada día entre dos fechas (para la tira de días de recepción).
// a_reprogramar: los que quedaron en un feriado o en una ausencia del médico.
export const contarPorDia = (desde: string, hasta: string, medicoId: number | null = null) =>
  consultar<{ fecha: string; turnos: number; en_espera: number; a_reprogramar: number }>(
    `SELECT t.fecha,
            COUNT(*) FILTER (WHERE t.estado <> 'cancelado')::INT AS turnos,
            COUNT(*) FILTER (WHERE t.estado = 'en_espera')::INT AS en_espera,
            COUNT(*) FILTER (WHERE t.estado IN ('pendiente', 'en_espera') AND (
              EXISTS (SELECT 1 FROM feriados f WHERE f.fecha = t.fecha) OR
              EXISTS (SELECT 1 FROM ausencias_medico a WHERE a.medico_id = t.medico_id AND t.fecha BETWEEN a.fecha_desde AND a.fecha_hasta)
            ))::INT AS a_reprogramar
     FROM turnos t
     WHERE t.fecha BETWEEN $1 AND $2 AND ($3::INT IS NULL OR t.medico_id = $3)
     GROUP BY t.fecha
     HAVING COUNT(*) FILTER (WHERE t.estado <> 'cancelado') > 0
     ORDER BY t.fecha`,
    [desde, hasta, medicoId],
  );

// Cuánto duran de verdad las consultas de un médico (desde que lo llama hasta que termina).
// Se descartan los casos raros (menos de 1 minuto o más de 4 horas: se olvidaron de terminar).
export const duracionReal = (medicoId: number, desde: string) =>
  consultarUno<{ promedio_min: number | null; consultas: number }>(
    `SELECT ROUND(AVG(EXTRACT(EPOCH FROM (terminado_en - llamado_en)) / 60))::INT AS promedio_min,
            COUNT(*)::INT AS consultas
     FROM turnos
     WHERE medico_id = $1 AND fecha >= $2 AND estado = 'atendido'
       AND llamado_en IS NOT NULL AND terminado_en IS NOT NULL
       AND terminado_en - llamado_en BETWEEN INTERVAL '1 minute' AND INTERVAL '4 hours'`,
    [medicoId, desde],
  );

// Cantidad de turnos de un día por estado: { pendiente: 4, atendido: 2, ... }
export async function resumenDelDia(fecha: string, medicoId: number | null = null): Promise<Record<string, number>> {
  const filas = await consultar<{ estado: EstadoTurno; cantidad: number }>(
    `SELECT estado, COUNT(*)::INT AS cantidad FROM turnos
     WHERE fecha = $1 AND ($2::INT IS NULL OR medico_id = $2)
     GROUP BY estado`,
    [fecha, medicoId],
  );
  return Object.fromEntries(filas.map((fila) => [fila.estado, fila.cantidad]));
}
