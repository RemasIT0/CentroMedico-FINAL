// Configuración del servidor. Lo secreto se lee del .env (copiar .env.ejemplo)
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const carpetaServidor = path.dirname(fileURLToPath(import.meta.url));

// Lee el .env si está (en el hosting las variables vienen de su panel)
try {
  process.loadEnvFile(path.join(carpetaServidor, '.env'));
} catch {
  // sin .env, se usan las del sistema
}

export const CONFIG = {
  // puerto del servidor
  puerto: Number(process.env.PORT || process.env.PUERTO || 3000),

  // conexión a PostgreSQL (Supabase u otro)
  urlBaseDeDatos: process.env.URL_BASE_DE_DATOS,

  // SSL: Supabase lo pide, "no" solo para una base local
  baseDeDatosConSsl: process.env.BD_SSL !== 'no',

  // clave para firmar las sesiones
  secretoSesion: process.env.SECRETO_SESION,

  // horas que dura una sesión
  duracionSesionHoras: 10,

  // zona horaria del centro (define qué es "hoy")
  zonaHoraria: 'America/Argentina/Tucuman',

  // cuántos días para adelante se puede reservar
  diasMaximosParaReservar: 60,

  produccion: process.env.NODE_ENV === 'production',

  // carpeta raíz del proyecto
  carpetaProyecto: path.join(carpetaServidor, '..'),
};

// Corta el arranque si falta una variable obligatoria
export function exigir(nombreVariable: string, valor: string | undefined): string {
  if (!valor) {
    console.error(`\n  Falta la variable ${nombreVariable} en servidor/.env`);
    console.error('  Copiá servidor/.env.ejemplo como servidor/.env y completala.\n');
    process.exit(1);
  }
  return valor;
}
