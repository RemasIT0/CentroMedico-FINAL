// Historial clínico: consultas y antecedentes (solo admin y médicos)
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';
import type { ConexionTransaccion } from '../conexion-bd.ts';

export type DatosConsulta = {
  turnoId: number; pacienteId: number; medicoId: number;
  motivo: string | null; diagnostico: string | null; indicaciones: string | null; notas: string | null;
};

// Consultas del paciente (las notas privadas solo las ve el médico que las escribió)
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

// Guarda la consulta (va dentro de una transacción)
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

// Antecedentes del paciente
export const listarAntecedentes = (pacienteId: number) =>
  consultar(
    'SELECT id, tipo, descripcion, creado_en FROM antecedentes WHERE paciente_id = $1 ORDER BY tipo, creado_en',
    [pacienteId],
  );

// Agrega un antecedente
export const crearAntecedente = (
  { pacienteId, tipo, descripcion, usuarioId }: { pacienteId: number; tipo: string; descripcion: string; usuarioId: number },
) =>
  insertar(
    'INSERT INTO antecedentes (paciente_id, tipo, descripcion, creado_por) VALUES ($1, $2, $3, $4) RETURNING id',
    [pacienteId, tipo, descripcion, usuarioId],
  );

// Busca un antecedente
export const obtenerAntecedente = (id: number) =>
  consultarUno<{ id: number; paciente_id: number }>('SELECT id, paciente_id FROM antecedentes WHERE id = $1', [id]);

// Borra un antecedente
export const eliminarAntecedente = (id: number) => consultar('DELETE FROM antecedentes WHERE id = $1', [id]);
