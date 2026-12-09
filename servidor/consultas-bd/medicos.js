/* =====================================================================
   CONSULTAS A LA BASE: MÉDICOS, SUS HORARIOS Y SUS AUSENCIAS
   ===================================================================== */
import { consultar, consultarUno, enTransaccion } from '../conexion-bd.js';

export const CAMPOS = [
  'codigo', 'titulo', 'nombre', 'apellido', 'dni', 'matricula', 'telefono', 'correo',
  'foto', 'nota_publica', 'indicaciones', 'duracion_turno_min', 'turnos_online', 'activo',
];

// Lista para el panel: datos básicos + especialidades + días que atiende
export const listar = () =>
  consultar(
    `SELECT m.id, m.codigo, m.titulo, m.nombre, m.apellido, m.matricula, m.telefono,
            m.duracion_turno_min, m.turnos_online, m.activo, m.usuario_id, m.foto,
            COALESCE((SELECT json_agg(json_build_object('id', e.id, 'nombre', e.nombre) ORDER BY e.nombre)
                      FROM medico_especialidad me JOIN especialidades e ON e.id = me.especialidad_id
                      WHERE me.medico_id = m.id), '[]') AS especialidades,
            COALESCE((SELECT json_agg(json_build_object('dia_semana', h.dia_semana,
                                                        'hora_inicio', to_char(h.hora_inicio, 'HH24:MI'),
                                                        'hora_fin', to_char(h.hora_fin, 'HH24:MI'))
                                      ORDER BY h.dia_semana, h.hora_inicio)
                      FROM horarios_medico h WHERE h.medico_id = m.id), '[]') AS horarios
     FROM medicos m
     ORDER BY m.activo DESC, m.apellido, m.nombre`,
  );

export const obtener = (id) => consultarUno('SELECT * FROM medicos WHERE id = $1', [id]);

export const buscarPorCodigo = (codigo) =>
  consultarUno('SELECT * FROM medicos WHERE codigo = $1 AND activo', [codigo]);

export const especialidadesDe = (medicoId) =>
  consultar(
    `SELECT e.id, e.nombre FROM medico_especialidad me
     JOIN especialidades e ON e.id = me.especialidad_id
     WHERE me.medico_id = $1 ORDER BY e.nombre`,
    [medicoId],
  );

// Crea o modifica el médico y reemplaza sus especialidades, todo junto
export const guardar = (id, datos, especialidadIds) =>
  enTransaccion(async (bd) => {
    const valores = CAMPOS.map((campo) => datos[campo]);
    if (id) {
      await bd.consultar(
        `UPDATE medicos SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 2}`).join(', ')} WHERE id = $1`,
        [id, ...valores],
      );
    } else {
      ({ id } = await bd.consultarUno(
        `INSERT INTO medicos (${CAMPOS.join(', ')})
         VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
        valores,
      ));
    }
    await bd.consultar('DELETE FROM medico_especialidad WHERE medico_id = $1', [id]);
    for (const especialidadId of especialidadIds) {
      await bd.consultar('INSERT INTO medico_especialidad (medico_id, especialidad_id) VALUES ($1, $2)', [id, especialidadId]);
    }
    return id;
  });

export const modificarIndicaciones = (id, indicaciones) =>
  consultar('UPDATE medicos SET indicaciones = $2 WHERE id = $1', [id, indicaciones]);


// ---------------------------------------------------------------------
// HORARIOS (de acá salen los cupos)
// ---------------------------------------------------------------------

export const horariosDe = (medicoId) =>
  consultar(
    `SELECT dia_semana, to_char(hora_inicio, 'HH24:MI') AS hora_inicio, to_char(hora_fin, 'HH24:MI') AS hora_fin
     FROM horarios_medico WHERE medico_id = $1
     ORDER BY dia_semana, hora_inicio`,
    [medicoId],
  );

// Reemplaza TODOS los horarios del médico por la lista nueva
export const reemplazarHorarios = (medicoId, horarios) =>
  enTransaccion(async (bd) => {
    await bd.consultar('DELETE FROM horarios_medico WHERE medico_id = $1', [medicoId]);
    for (const h of horarios) {
      await bd.consultar(
        'INSERT INTO horarios_medico (medico_id, dia_semana, hora_inicio, hora_fin) VALUES ($1, $2, $3, $4)',
        [medicoId, h.dia_semana, h.hora_inicio, h.hora_fin],
      );
    }
  });


// ---------------------------------------------------------------------
// AUSENCIAS (vacaciones, licencias)
// ---------------------------------------------------------------------

// Las que todavía no terminaron (las viejas no hace falta mostrarlas)
export const ausenciasVigentesDe = (medicoId, desde) =>
  consultar(
    `SELECT id, fecha_desde, fecha_hasta, motivo FROM ausencias_medico
     WHERE medico_id = $1 AND fecha_hasta >= $2
     ORDER BY fecha_desde`,
    [medicoId, desde],
  );

export async function estaAusente(medicoId, fecha) {
  const fila = await consultarUno(
    'SELECT 1 FROM ausencias_medico WHERE medico_id = $1 AND $2 BETWEEN fecha_desde AND fecha_hasta LIMIT 1',
    [medicoId, fecha],
  );
  return Boolean(fila);
}

export const crearAusencia = (medicoId, { fecha_desde, fecha_hasta, motivo }) =>
  consultarUno(
    'INSERT INTO ausencias_medico (medico_id, fecha_desde, fecha_hasta, motivo) VALUES ($1, $2, $3, $4) RETURNING id',
    [medicoId, fecha_desde, fecha_hasta, motivo],
  );

export const eliminarAusencia = (medicoId, ausenciaId) =>
  consultar('DELETE FROM ausencias_medico WHERE id = $1 AND medico_id = $2', [ausenciaId, medicoId]);


// ---------------------------------------------------------------------
// PARA LA PÁGINA PÚBLICA: médicos con turnos online, sus especialidades y horarios
// ---------------------------------------------------------------------
export const listarParaPaginaPublica = () =>
  consultar(
    `SELECT m.id, m.codigo, m.titulo, m.nombre, m.apellido, m.foto, m.nota_publica, m.duracion_turno_min,
            COALESCE((SELECT json_agg(e.nombre ORDER BY e.nombre)
                      FROM medico_especialidad me JOIN especialidades e ON e.id = me.especialidad_id
                      WHERE me.medico_id = m.id), '[]') AS especialidades,
            COALESCE((SELECT json_agg(json_build_object('dia_semana', h.dia_semana,
                                                        'hora_inicio', to_char(h.hora_inicio, 'HH24:MI'),
                                                        'hora_fin', to_char(h.hora_fin, 'HH24:MI'))
                                      ORDER BY h.dia_semana, h.hora_inicio)
                      FROM horarios_medico h WHERE h.medico_id = m.id), '[]') AS horarios
     FROM medicos m
     WHERE m.activo AND m.turnos_online
     ORDER BY m.apellido, m.nombre`,
  );
