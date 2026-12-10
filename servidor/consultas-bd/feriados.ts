// Consultas de feriados
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';

export type Feriado = { id: number; fecha: string; nombre: string };

// Feriados entre dos fechas
export const listar = (desde: string, hasta: string) =>
  consultar<Feriado>(
    `SELECT id, to_char(fecha, 'YYYY-MM-DD') AS fecha, nombre FROM feriados
     WHERE fecha BETWEEN $1 AND $2 ORDER BY fecha`,
    [desde, hasta],
  );

// Nombre del feriado de ese día, o null
export async function nombreDe(fecha: string): Promise<string | null> {
  const fila = await consultarUno<{ nombre: string }>('SELECT nombre FROM feriados WHERE fecha = $1', [fecha]);
  return fila?.nombre ?? null;
}

// Busca un feriado por id
export const obtener = (id: number) =>
  consultarUno<Feriado>(`SELECT id, to_char(fecha, 'YYYY-MM-DD') AS fecha, nombre FROM feriados WHERE id = $1`, [id]);

// Carga un feriado (si la fecha ya está, la base lo rechaza)
export const crear = ({ fecha, nombre }: { fecha: string; nombre: string }) =>
  insertar<Feriado>(
    `INSERT INTO feriados (fecha, nombre) VALUES ($1, $2)
     RETURNING id, to_char(fecha, 'YYYY-MM-DD') AS fecha, nombre`,
    [fecha, nombre],
  );

// Borra un feriado
export const eliminar = (id: number) => consultar('DELETE FROM feriados WHERE id = $1', [id]);
