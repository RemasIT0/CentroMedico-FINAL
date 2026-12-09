/* =====================================================================
   CONEXIÓN CON LA BASE DE DATOS
   ---------------------------------------------------------------------
   ÚNICO archivo que abre la conexión con PostgreSQL. Todo el resto del
   servidor usa estas tres funciones:

     consultar(sql, valores)      -> lista de filas
     consultarUno(sql, valores)   -> la primera fila, o null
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
import { CONFIG, exigir } from './configuracion.js';

// Las fechas (DATE) se reciben como texto "AAAA-MM-DD" y las horas (TIME)
// como "HH:MM". Así no hay corrimientos por zona horaria.
pg.types.setTypeParser(1082, (valor) => valor);
pg.types.setTypeParser(1083, (valor) => valor.slice(0, 5));

const pool = new pg.Pool({
  connectionString: exigir('URL_BASE_DE_DATOS', CONFIG.urlBaseDeDatos),
  ssl: CONFIG.baseDeDatosConSsl ? { rejectUnauthorized: false } : false,
  max: 10, // conexiones abiertas a la vez como máximo
});

pool.on('error', (error) => console.error('Error en la conexión con la base de datos:', error.message));

export async function consultar(sql, valores = []) {
  const resultado = await pool.query(sql, valores);
  return resultado.rows;
}

export async function consultarUno(sql, valores = []) {
  const filas = await consultar(sql, valores);
  return filas[0] ?? null;
}

// Ejecuta varias operaciones como una sola: si alguna falla, se deshacen todas.
// La función recibe "bd", con los mismos consultar / consultarUno.
export async function enTransaccion(operaciones) {
  const cliente = await pool.connect();
  const bd = {
    consultar: async (sql, valores = []) => (await cliente.query(sql, valores)).rows,
    consultarUno: async (sql, valores = []) => (await cliente.query(sql, valores)).rows[0] ?? null,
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
