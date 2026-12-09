/* =====================================================================
   SERVIDOR DEL CENTRO MÉDICO PALACIO (punto de entrada)
   ---------------------------------------------------------------------
   Arrancar:   npm run dev      (se reinicia solo al guardar cambios)
               npm start        (producción)

   Qué hace:
     /api/publico/...  lo que usa la página web para sacar turnos (sin sesión)
     /api/sesion/...   entrar y salir del panel
     /api/...          todo lo del panel (pide sesión iniciada)
     /                 la página pública ya compilada   (pagina-publica/dist)
     /administracion   el panel ya compilado            (panel-administracion/dist)

   Cada grupo de direcciones está en su archivo de la carpeta "rutas".
   ===================================================================== */
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { CONFIG } from './configuracion.js';
import { requiereSesion, permitir, verificarSecreto } from './seguridad/sesion.js';
import { ErrorDeDatos } from './utilidades/validar.js';
import { traducirErrorDeBaseDeDatos } from './utilidades/errores-bd.js';

import rutasPublicas from './rutas/publico.js';
import rutasSesion from './rutas/sesion.js';
import rutasTurnos from './rutas/turnos.js';
import rutasPacientes from './rutas/pacientes.js';
import rutasMedicos from './rutas/medicos.js';
import rutasEmpleados from './rutas/empleados.js';
import rutasUsuarios from './rutas/usuarios.js';
import rutasListas from './rutas/listas.js';
import rutasFeriados from './rutas/feriados.js';

verificarSecreto();

const app = express();
app.disable('x-powered-by');
if (CONFIG.produccion) app.set('trust proxy', 1); // detrás del proxy del hosting, para ver la IP real
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// ---------------------------------------------------------------------
// API
// ---------------------------------------------------------------------
app.use('/api/publico', rutasPublicas);
app.use('/api/sesion', rutasSesion);

// De acá para abajo, todo exige sesión iniciada
app.use('/api', requiereSesion);
app.use('/api/turnos', rutasTurnos);
app.use('/api/pacientes', rutasPacientes);
app.use('/api/medicos', rutasMedicos);
app.use('/api/empleados', permitir('admin'), rutasEmpleados);
app.use('/api/usuarios', permitir('admin'), rutasUsuarios);
app.use('/api/feriados', rutasFeriados);
app.use('/api', rutasListas);

app.use('/api', (req, res) => res.status(404).json({ error: 'Esa dirección no existe.' }));

// ---------------------------------------------------------------------
// PÁGINAS YA COMPILADAS (npm run build en cada carpeta)
// ---------------------------------------------------------------------
const carpetaPanel = path.join(CONFIG.carpetaProyecto, 'panel-administracion', 'dist');
const carpetaPublica = path.join(CONFIG.carpetaProyecto, 'pagina-publica', 'dist');

// Fotos de los médicos (pagina-publica/public/img): las usan la web y el panel
app.use('/img', express.static(path.join(CONFIG.carpetaProyecto, 'pagina-publica', 'public', 'img')));

if (fs.existsSync(carpetaPanel)) {
  app.use('/administracion', express.static(carpetaPanel));
  // Cualquier dirección del panel abre su index.html (el panel decide qué pantalla mostrar)
  app.get('/administracion/{*resto}', (req, res) => res.sendFile(path.join(carpetaPanel, 'index.html')));
}
if (fs.existsSync(carpetaPublica)) app.use('/', express.static(carpetaPublica));

// ---------------------------------------------------------------------
// ERRORES: cualquier error de las rutas termina acá
// ---------------------------------------------------------------------
app.use((error, req, res, next) => {
  if (error instanceof ErrorDeDatos) return res.status(error.estado).json({ error: error.message });

  const deLaBase = traducirErrorDeBaseDeDatos(error);
  if (deLaBase) return res.status(deLaBase.estado).json({ error: deLaBase.mensaje });

  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Datos mal enviados.' });

  // Error inesperado: el detalle queda en la consola del servidor, no se le muestra al usuario
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}\n`, error);
  res.status(500).json({ error: 'Ocurrió un error en el servidor. Intentá de nuevo.' });
});

app.listen(CONFIG.puerto, () => {
  console.log(`\n  Servidor del Centro Médico Palacio en http://localhost:${CONFIG.puerto}`);
  console.log(`  Panel:  http://localhost:${CONFIG.puerto}/administracion (si está compilado)\n`);
});
