// npm run migrar: aplica las migraciones que faltan, en orden
// (las ya aplicadas quedan anotadas en migraciones_aplicadas)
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
    // si falla a la mitad no queda nada a medias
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
