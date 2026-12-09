/* =====================================================================
   CONEXIÓN CON LA BASE DE DATOS
   ---------------------------------------------------------------------
   ÚNICO archivo que abre la conexión con PostgreSQL. Todo el resto del
   servidor usa estas funciones:

     consultar(sql, valores)      -> lista de filas
     consultarUno(sql, valores)   -> la primera fila, o null
     (con TypeScript se puede indicar la forma de la fila:
        consultarUno<Turno>('SELECT * FROM turnos WHERE id = $1', [id]) )
     insertar(sql, valores)       -> la fila que devuelve un INSERT ... RETURNING
     enTransaccion(async (bd) => { ... })
                                  -> varias operaciones que se guardan
                                     todas juntas o ninguna

   SEGURIDAD: los valores SIEMPRE van aparte ($1, $2...), nunca pegados
   dentro del texto SQL. Así nadie puede inyectar SQL desde un formulario.
     BIEN:  consultar('SELECT * FROM pacientes WHERE dni = $1', [dni])
     MAL:   consultar(`SELECT * FROM pacientes WHERE dni = '${dni}'`)

   CAMBIAR DE BASE DE DATOS: como es PostgreSQL estándar, alcanza con
   cambiar URL_BASE_DE_DATOS en el archivo .env.
   ===================================================================== */
import pg from 'pg';
import { CONFIG, exigir } from './configuracion.ts';
import type { ConId, Fila } from './tipos.ts';

// Las fechas (DATE) se reciben como texto "AAAA-MM-DD" y las horas (TIME)
// como "HH:MM". Así no hay corrimientos por zona horaria.
pg.types.setTypeParser(1082, (valor: string) => valor);
pg.types.setTypeParser(1083, (valor: string) => valor.slice(0, 5));

const pool = new pg.Pool({
  connectionString: exigir('URL_BASE_DE_DATOS', CONFIG.urlBaseDeDatos),
  ssl: CONFIG.baseDeDatosConSsl ? { rejectUnauthorized: false } : false,
  max: 10, // conexiones abiertas a la vez como máximo
});

pool.on('error', (error) => console.error('Error en la conexión con la base de datos:', error.message));

// Valores que se mandan aparte del SQL ($1, $2...)
type Valores = readonly unknown[];

export async function consultar<T = Fila>(sql: string, valores: Valores = []): Promise<T[]> {
  const resultado = await pool.query(sql, [...valores]);
  return resultado.rows as T[];
}

export async function consultarUno<T = Fila>(sql: string, valores: Valores = []): Promise<T | null> {
  const filas = await consultar<T>(sql, valores);
  return filas[0] ?? null;
}

// Para INSERT ... RETURNING: la base siempre devuelve la fila que creó
export async function insertar<T = ConId>(sql: string, valores: Valores = []): Promise<T> {
  const fila = await consultarUno<T>(sql, valores);
  if (!fila) throw new Error('La base de datos no devolvió la fila creada.');
  return fila;
}

// Lo que recibe la función de enTransaccion: las mismas dos funciones,
// pero sobre una única conexión (la de la transacción)
export type ConexionTransaccion = {
  consultar: <T = Fila>(sql: string, valores?: Valores) => Promise<T[]>;
  consultarUno: <T = Fila>(sql: string, valores?: Valores) => Promise<T | null>;
  insertar: <T = ConId>(sql: string, valores?: Valores) => Promise<T>;
};

// Ejecuta varias operaciones como una sola: si alguna falla, se deshacen todas.
// La función recibe "bd", con los mismos consultar / consultarUno.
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

// Para los comandos (migrar, crear usuario): cierra la conexión al terminar
export const cerrarConexion = () => pool.end();
