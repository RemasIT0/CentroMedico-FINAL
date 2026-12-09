/* =====================================================================
   COMANDO: npm run cargar-datos-iniciales
   ---------------------------------------------------------------------
   Carga las listas de base-de-datos/datos-iniciales (especialidades,
   localidades, obras sociales, médicos y sus horarios).
   Se puede ejecutar más de una vez: no duplica nada.
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from '../configuracion.ts';
import { enTransaccion, cerrarConexion } from '../conexion-bd.ts';

const carpeta = path.join(CONFIG.carpetaProyecto, 'base-de-datos', 'datos-iniciales');

try {
  for (const archivo of fs.readdirSync(carpeta).filter((a) => a.endsWith('.sql')).sort()) {
    const sql = fs.readFileSync(path.join(carpeta, archivo), 'utf8');
    await enTransaccion((bd) => bd.consultar(sql));
    console.log(`  ✔ ${archivo}`);
  }
} catch (error) {
  console.error('\nNo se pudieron cargar los datos:', (error as Error).message);
  console.error('¿Ya ejecutaste "npm run migrar"?');
  process.exitCode = 1;
} finally {
  await cerrarConexion();
}
