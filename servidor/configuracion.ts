/* =====================================================================
   CONFIGURACIÓN DEL SERVIDOR
   ---------------------------------------------------------------------
   Los datos sensibles (dirección de la base de datos, clave secreta de
   las sesiones) NO se escriben en el código: se leen del archivo ".env"
   de esta misma carpeta. Ese archivo no se comparte ni se sube a git.
   Para crearlo, copiar ".env.ejemplo" como ".env" y completarlo.
   ===================================================================== */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const carpetaServidor = path.dirname(fileURLToPath(import.meta.url));

// Carga las variables del archivo .env (si existe; en un hosting se cargan desde su panel)
try {
  process.loadEnvFile(path.join(carpetaServidor, '.env'));
} catch {
  /* sin archivo .env: se usan las variables del sistema */
}

export const CONFIG = {
  // Puerto donde escucha el servidor (http://localhost:3000)
  puerto: Number(process.env.PUERTO || 3000),

  // Dirección de conexión de PostgreSQL (Supabase u otro). ÚNICO dato que
  // cambia si se muda la base de datos a otro proveedor.
  urlBaseDeDatos: process.env.URL_BASE_DE_DATOS,

  // Conexión cifrada con la base. Supabase la exige; "no" solo para una base local.
  baseDeDatosConSsl: process.env.BD_SSL !== 'no',

  // Clave con la que se firman las sesiones. Larga y secreta.
  secretoSesion: process.env.SECRETO_SESION,

  // Horas que dura una sesión antes de pedir de nuevo la contraseña
  duracionSesionHoras: 10,

  // Zona horaria del centro: define qué es "hoy" y qué turnos ya pasaron
  zonaHoraria: 'America/Argentina/Tucuman',

  // Hasta cuántos días hacia adelante se pueden reservar turnos
  diasMaximosParaReservar: 60,

  produccion: process.env.NODE_ENV === 'production',

  // Carpeta raíz del proyecto (FINAL DDS)
  carpetaProyecto: path.join(carpetaServidor, '..'),
};

// Si falta un dato imprescindible, se avisa con un mensaje claro y se detiene
export function exigir(nombreVariable: string, valor: string | undefined): string {
  if (!valor) {
    console.error(`\n  Falta la variable ${nombreVariable} en servidor/.env`);
    console.error('  Copiá servidor/.env.ejemplo como servidor/.env y completala.\n');
    process.exit(1);
  }
  return valor;
}
