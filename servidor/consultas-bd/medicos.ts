/* =====================================================================
   CONSULTAS A LA BASE: MÉDICOS, SUS HORARIOS Y SUS AUSENCIAS
   ===================================================================== */
import { consultar, consultarUno, enTransaccion, insertar } from '../conexion-bd.ts';
import type { Especialidad, Fila, Horario, Medico } from '../tipos.ts';

export const CAMPOS = [
  'codigo', 'titulo', 'nombre', 'apellido', 'dni', 'matricula', 'telefono', 'correo',
  'foto', 'nota_publica', 'indicaciones', 'duracion_turno_min', 'turnos_online', 'activo', 'maneja_recepcion',
];

// Lista para el panel: datos básicos + especialidades + días que atiende
export const listar = () =>
  consultar(
    `SELECT m.id, m.codigo, m.titulo, m.nombre, m.apellido, m.matricula, m.telefono,
            m.duracion_turno_min, m.turnos_online, m.activo, m.usuario_id, m.foto, m.maneja_recepcion,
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

export const obtener = (id: number) => consultarUno<Medico>('SELECT * FROM medicos WHERE id = $1', [id]);

// ¿Ese día el consultorio del médico lo maneja recepción? (médicos que no usan el panel)
// Vale el cambio "solo por ese día" si lo hay; si no, cómo trabaja habitualmente.
export async function manejaRecepcion(medicoId: number, fecha: string): Promise<boolean> {
  const fila = await consultarUno<{ valor: boolean }>(
    `SELECT COALESCE((SELECT d.maneja_recepcion FROM manejo_del_dia d WHERE d.medico_id = m.id AND d.fecha = $2),
                     m.maneja_recepcion) AS valor
     FROM medicos m WHERE m.id = $1`,
    [medicoId, fecha],
  );
  return fila?.valor ?? false;
}

// Cambio "solo por ese día". Si coincide con lo habitual, se borra (no hace falta guardarlo).
export const cambiarManejoDelDia = (medicoId: number, fecha: string, valor: boolean) =>
  enTransaccion(async (bd) => {
    await bd.consultar('DELETE FROM manejo_del_dia WHERE medico_id = $1 AND fecha = $2', [medicoId, fecha]);
    await bd.consultar(
      `INSERT INTO manejo_del_dia (medico_id, fecha, maneja_recepcion)
       SELECT id, $2, $3 FROM medicos WHERE id = $1 AND maneja_recepcion <> $3`,
      [medicoId, fecha, valor],
    );
  });

// Usuario del panel del médico (para la ficha que ve el admin), o null si no tiene
export const accesoAlPanel = (medicoId: number) =>
  consultarUno(
    `SELECT u.id, u.usuario, u.activo FROM medicos m JOIN usuarios u ON u.id = m.usuario_id WHERE m.id = $1`,
    [medicoId],
  );

export const buscarPorCodigo = (codigo: string) =>
  consultarUno<Medico>('SELECT * FROM medicos WHERE codigo = $1 AND activo', [codigo]);

export const especialidadesDe = (medicoId: number) =>
  consultar<Especialidad>(
    `SELECT e.id, e.nombre FROM medico_especialidad me
     JOIN especialidades e ON e.id = me.especialidad_id
     WHERE me.medico_id = $1 ORDER BY e.nombre`,
    [medicoId],
  );

// Crea o modifica el médico y reemplaza sus especialidades, todo junto
export const guardar = (id: number | null, datos: Fila, especialidadIds: number[]) =>
  enTransaccion(async (bd) => {
    const valores = CAMPOS.map((campo) => datos[campo]);
    if (id) {
      await bd.consultar(
        `UPDATE medicos SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 2}`).join(', ')} WHERE id = $1`,
        [id, ...valores],
      );
    } else {
      const nuevo = await bd.insertar(
        `INSERT INTO medicos (${CAMPOS.join(', ')})
         VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
        valores,
      );
      id = nuevo.id;
    }
    await bd.consultar('DELETE FROM medico_especialidad WHERE medico_id = $1', [id]);
    for (const especialidadId of especialidadIds) {
      await bd.consultar('INSERT INTO medico_especialidad (medico_id, especialidad_id) VALUES ($1, $2)', [id, especialidadId]);
    }
    return id;
  });

export const modificarIndicaciones = (id: number, indicaciones: string | null) =>
  consultar('UPDATE medicos SET indicaciones = $2 WHERE id = $1', [id, indicaciones]);


// ---------------------------------------------------------------------
// HORARIOS (de acá salen los cupos)
// ---------------------------------------------------------------------

export const horariosDe = (medicoId: number) =>
  consultar<Horario>(
    `SELECT dia_semana, to_char(hora_inicio, 'HH24:MI') AS hora_inicio, to_char(hora_fin, 'HH24:MI') AS hora_fin
     FROM horarios_medico WHERE medico_id = $1
     ORDER BY dia_semana, hora_inicio`,
    [medicoId],
  );

// Reemplaza TODOS los horarios del médico por la lista nueva
export const reemplazarHorarios = (medicoId: number, horarios: Horario[]) =>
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
export const ausenciasVigentesDe = (medicoId: number, desde: string) =>
  consultar(
    `SELECT id, fecha_desde, fecha_hasta, motivo FROM ausencias_medico
     WHERE medico_id = $1 AND fecha_hasta >= $2
     ORDER BY fecha_desde`,
    [medicoId, desde],
  );

export async function estaAusente(medicoId: number, fecha: string): Promise<boolean> {
  const fila = await consultarUno(
    'SELECT 1 FROM ausencias_medico WHERE medico_id = $1 AND $2 BETWEEN fecha_desde AND fecha_hasta LIMIT 1',
    [medicoId, fecha],
  );
  return Boolean(fila);
}

export const crearAusencia = (
  medicoId: number, { fecha_desde, fecha_hasta, motivo }: { fecha_desde: string; fecha_hasta: string; motivo: string | null },
) =>
  insertar(
    'INSERT INTO ausencias_medico (medico_id, fecha_desde, fecha_hasta, motivo) VALUES ($1, $2, $3, $4) RETURNING id',
    [medicoId, fecha_desde, fecha_hasta, motivo],
  );

export const eliminarAusencia = (medicoId: number, ausenciaId: number) =>
  consultar('DELETE FROM ausencias_medico WHERE id = $1 AND medico_id = $2', [ausenciaId, medicoId]);


// ---------------------------------------------------------------------
// PARA LA PÁGINA PÚBLICA: médicos con turnos online, sus especialidades y horarios
// ---------------------------------------------------------------------
export type MedicoParaLaWeb = {
  id: number; codigo: string; titulo: string; nombre: string; apellido: string;
  foto: string | null; nota_publica: string | null; duracion_turno_min: number;
  especialidades: string[]; horarios: Horario[];
};

export const listarParaPaginaPublica = () =>
  consultar<MedicoParaLaWeb>(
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
