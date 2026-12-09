/* =====================================================================
   COMANDO: npm run migrar
   ---------------------------------------------------------------------
   Aplica en orden los archivos de base-de-datos/migraciones que todavía
   no se aplicaron. Anota cada uno en la tabla "migraciones_aplicadas",
   así se puede ejecutar todas las veces que se quiera sin repetir nada.

   Para mudar el sistema a otra base de datos: cambiar URL_BASE_DE_DATOS
   en .env y ejecutar este comando (crea todas las tablas en la nueva).
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from '../configuracion.ts';
import { consultar, enTransaccion, cerrarConexion } from '../conexion-bd.ts';

const carpeta = path.join(CONFIG.carpetaProyecto, 'base-de-datos', 'migraciones');

try {
  await consultar(`
    CREATE TABLE IF NOT EXISTS migraciones_aplicadas (
      nombre       VARCHAR(200) PRIMARY KEY,
      aplicada_en  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
  await consultar('ALTER TABLE migraciones_aplicadas ENABLE ROW LEVEL SECURITY');

  const yaAplicadas = new Set((await consultar('SELECT nombre FROM migraciones_aplicadas')).map((f) => f.nombre));
  const archivos = fs.readdirSync(carpeta).filter((a) => a.endsWith('.sql')).sort();
  const pendientes = archivos.filter((a) => !yaAplicadas.has(a));

  if (!pendientes.length) console.log('La base de datos ya está al día. No hay migraciones pendientes.');

  for (const archivo of pendientes) {
    const sql = fs.readFileSync(path.join(carpeta, archivo), 'utf8');
    // Cada migración entera o nada: si falla a la mitad, no queda a medias
    await enTransaccion(async (bd) => {
      await bd.consultar(sql);
      await bd.consultar('INSERT INTO migraciones_aplicadas (nombre) VALUES ($1)', [archivo]);
    });
    console.log(`  ✔ ${archivo}`);
  }
} catch (error) {
  console.error('\nNo se pudo migrar:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await cerrarConexion();
}
