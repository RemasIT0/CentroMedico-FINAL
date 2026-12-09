/* =====================================================================
   CONSULTAS A LA BASE: FERIADOS (días en que el centro no atiende)
   ===================================================================== */
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';

export type Feriado = { id: number; fecha: string; nombre: string };

// Feriados entre dos fechas (incluidas), ordenados
export const listar = (desde: string, hasta: string) =>
  consultar<Feriado>(
    `SELECT id, to_char(fecha, 'YYYY-MM-DD') AS fecha, nombre FROM feriados
     WHERE fecha BETWEEN $1 AND $2 ORDER BY fecha`,
    [desde, hasta],
  );

// Nombre del feriado de esa fecha, o null si es un día normal
export async function nombreDe(fecha: string): Promise<string | null> {
  const fila = await consultarUno<{ nombre: string }>('SELECT nombre FROM feriados WHERE fecha = $1', [fecha]);
  return fila?.nombre ?? null;
}

export const obtener = (id: number) =>
  consultarUno<Feriado>(`SELECT id, to_char(fecha, 'YYYY-MM-DD') AS fecha, nombre FROM feriados WHERE id = $1`, [id]);

// Si la fecha ya está cargada, la base lo rechaza (fecha UNIQUE -> error 23505)
export const crear = ({ fecha, nombre }: { fecha: string; nombre: string }) =>
  insertar<Feriado>(
    `INSERT INTO feriados (fecha, nombre) VALUES ($1, $2)
     RETURNING id, to_char(fecha, 'YYYY-MM-DD') AS fecha, nombre`,
    [fecha, nombre],
  );

export const eliminar = (id: number) => consultar('DELETE FROM feriados WHERE id = $1', [id]);
