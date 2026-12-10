// Conexión con PostgreSQL. Es el único archivo que habla directo con la base.
// Ojo: los valores siempre van aparte ($1, $2...), nunca pegados en el SQL
import pg from 'pg';
import { CONFIG, exigir } from './configuracion.ts';
import type { ConId, Fila } from './tipos.ts';

// fechas como "AAAA-MM-DD" y horas como "HH:MM", para no pelear con zonas horarias
pg.types.setTypeParser(1082, (valor: string) => valor);
pg.types.setTypeParser(1083, (valor: string) => valor.slice(0, 5));

const pool = new pg.Pool({
  connectionString: exigir('URL_BASE_DE_DATOS', CONFIG.urlBaseDeDatos),
  ssl: CONFIG.baseDeDatosConSsl ? { rejectUnauthorized: false } : false,
  max: 10,
});

pool.on('error', (error) => console.error('Error en la conexión con la base de datos:', error.message));

type Valores = readonly unknown[];

// Trae todas las filas de una consulta
export async function consultar<T = Fila>(sql: string, valores: Valores = []): Promise<T[]> {
  const resultado = await pool.query(sql, [...valores]);
  return resultado.rows as T[];
}

// Trae solo la primera fila (o null)
export async function consultarUno<T = Fila>(sql: string, valores: Valores = []): Promise<T | null> {
  const filas = await consultar<T>(sql, valores);
  return filas[0] ?? null;
}

// Hace un INSERT ... RETURNING y devuelve la fila creada
export async function insertar<T = ConId>(sql: string, valores: Valores = []): Promise<T> {
  const fila = await consultarUno<T>(sql, valores);
  if (!fila) throw new Error('La base de datos no devolvió la fila creada.');
  return fila;
}

// lo mismo que arriba pero dentro de una transacción
export type ConexionTransaccion = {
  consultar: <T = Fila>(sql: string, valores?: Valores) => Promise<T[]>;
  consultarUno: <T = Fila>(sql: string, valores?: Valores) => Promise<T | null>;
  insertar: <T = ConId>(sql: string, valores?: Valores) => Promise<T>;
};

// Transacción: o se guarda todo o no se guarda nada
export async function enTransaccion<R>(operaciones: (bd: ConexionTransaccion) => Promise<R>): Promise<R> {
  const cliente = await pool.connect();
  const bd: ConexionTransaccion = {
    consultar: async <T = Fila>(sql: string, valores: Valores = []) => (await cliente.query(sql, [...valores])).rows as T[],
    consultarUno: async <T = Fila>(sql: string, valores: Valores = []) => ((await cliente.query(sql, [...valores])).rows[0] as T) ?? null,
    insertar: async <T = ConId>(sql: string, valores: Valores = []) => {
      const fila = (await cliente.query(sql, [...valores])).rows[0] as T | undefined;
      if (!fila) throw new Error('La base de datos no devolvió la fila creada.');
      return fila;
    },
  };
  try {
    await cliente.query('BEGIN');
    const resultado = await operaciones(bd);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    await cliente.query('ROLLBACK');
    throw error;
  } finally {
    cliente.release();
  }
}

// Cierra la conexión (la usan los comandos al terminar)
export const cerrarConexion = () => pool.end();
