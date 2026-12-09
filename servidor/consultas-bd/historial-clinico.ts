/* =====================================================================
   CONSULTAS A LA BASE: HISTORIAL CLÍNICO (consultas y antecedentes)
   ---------------------------------------------------------------------
   DATOS SENSIBLES: solo los ven el admin y los médicos (la regla de
   quién puede verlos está en rutas/pacientes.ts y rutas/turnos.ts).
   ===================================================================== */
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';
import type { ConexionTransaccion } from '../conexion-bd.ts';

export type DatosConsulta = {
  turnoId: number; pacienteId: number; medicoId: number;
  motivo: string | null; diagnostico: string | null; indicaciones: string | null; notas: string | null;
};

// Las NOTAS PRIVADAS solo vuelven si quien mira es el médico que las escribió
// (otros médicos y la administración reciben null). "medicoQueMira" es null para el admin.
export const listarConsultas = (pacienteId: number, medicoQueMira: number | null) =>
  consultar(
    `SELECT c.id, c.fecha, c.motivo, c.diagnostico, c.indicaciones, c.medico_id,
            CASE WHEN c.medico_id = $2 THEN c.notas END AS notas,
            m.titulo || ' ' || m.nombre || ' ' || m.apellido AS medico
     FROM consultas c
     JOIN medicos m ON m.id = c.medico_id
     WHERE c.paciente_id = $1
     ORDER BY c.fecha DESC`,
    [pacienteId, medicoQueMira],
  );

// Se usa dentro de una transacción (junto con marcar el turno como atendido)
export const crearConsulta = (
  bd: ConexionTransaccion,
  { turnoId, pacienteId, medicoId, motivo, diagnostico, indicaciones, notas }: DatosConsulta,
) =>
  bd.insertar(
    `INSERT INTO consultas (turno_id, paciente_id, medico_id, motivo, diagnostico, indicaciones, notas)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [turnoId, pacienteId, medicoId, motivo, diagnostico, indicaciones, notas],
  );

export const listarAntecedentes = (pacienteId: number) =>
  consultar(
    'SELECT id, tipo, descripcion, creado_en FROM antecedentes WHERE paciente_id = $1 ORDER BY tipo, creado_en',
    [pacienteId],
  );

export const crearAntecedente = (
  { pacienteId, tipo, descripcion, usuarioId }: { pacienteId: number; tipo: string; descripcion: string; usuarioId: number },
) =>
  insertar(
    'INSERT INTO antecedentes (paciente_id, tipo, descripcion, creado_por) VALUES ($1, $2, $3, $4) RETURNING id',
    [pacienteId, tipo, descripcion, usuarioId],
  );

export const obtenerAntecedente = (id: number) =>
  consultarUno<{ id: number; paciente_id: number }>('SELECT id, paciente_id FROM antecedentes WHERE id = $1', [id]);

export const eliminarAntecedente = (id: number) => consultar('DELETE FROM antecedentes WHERE id = $1', [id]);
