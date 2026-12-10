// Servidor del centro. npm run dev para programar, npm start en producción.
// Cada grupo de rutas está en su archivo dentro de rutas/
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import cookieParser from 'cookie-parser';
import { CONFIG } from './configuracion.ts';
import { requiereSesion, permitir, verificarSecreto } from './seguridad/sesion.ts';
import { ErrorDeDatos } from './utilidades/validar.ts';
import { traducirErrorDeBaseDeDatos } from './utilidades/errores-bd.ts';

import rutasPublicas from './rutas/publico.ts';
import rutasSesion from './rutas/sesion.ts';
import rutasTurnos from './rutas/turnos.ts';
import rutasPacientes from './rutas/pacientes.ts';
import rutasMedicos from './rutas/medicos.ts';
import rutasEmpleados from './rutas/empleados.ts';
import rutasUsuarios from './rutas/usuarios.ts';
import rutasListas from './rutas/listas.ts';
import rutasFeriados from './rutas/feriados.ts';

verificarSecreto();

const app = express();
app.disable('x-powered-by');
if (CONFIG.produccion) app.set('trust proxy', 1); // detrás del proxy del hosting, para ver la IP real
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// Rutas de la API
app.use('/api/publico', rutasPublicas);
app.use('/api/sesion', rutasSesion);

// de acá para abajo hay que estar logueado
app.use('/api', requiereSesion);
app.use('/api/turnos', rutasTurnos);
app.use('/api/pacientes', rutasPacientes);
app.use('/api/medicos', rutasMedicos);
app.use('/api/empleados', permitir('admin'), rutasEmpleados);
app.use('/api/usuarios', permitir('admin'), rutasUsuarios);
app.use('/api/feriados', rutasFeriados);
app.use('/api', rutasListas);

app.use('/api', (req, res) => res.status(404).json({ error: 'Esa dirección no existe.' }));

const carpetaPanel = path.join(CONFIG.carpetaProyecto, 'panel-administracion', 'dist');
const carpetaPublica = path.join(CONFIG.carpetaProyecto, 'pagina-publica', 'dist');

// Fotos de los médicos (las usan la web y el panel)
app.use('/img', express.static(path.join(CONFIG.carpetaProyecto, 'pagina-publica', 'public', 'img')));

if (fs.existsSync(carpetaPanel)) {
  app.use('/administracion', express.static(carpetaPanel));
  // cualquier ruta del panel devuelve su index.html
  app.get('/administracion/{*resto}', (req, res) => res.sendFile(path.join(carpetaPanel, 'index.html')));
}
if (fs.existsSync(carpetaPublica)) app.use('/', express.static(carpetaPublica));

// Manejo de errores: todo lo que falla en las rutas cae acá
app.use((error: any, req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ErrorDeDatos) return res.status(error.estado).json({ error: error.message });

  const deLaBase = traducirErrorDeBaseDeDatos(error);
  if (deLaBase) return res.status(deLaBase.estado).json({ error: deLaBase.mensaje });

  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Datos mal enviados.' });

  // error raro: se loguea en consola y al usuario le llega un mensaje genérico
  console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}\n`, error);
  res.status(500).json({ error: 'Ocurrió un error en el servidor. Intentá de nuevo.' });
});

app.listen(CONFIG.puerto, () => {
  console.log(`\n  Servidor del Centro Médico Palacio en http://localhost:${CONFIG.puerto}`);
  console.log(`  Panel:  http://localhost:${CONFIG.puerto}/administracion (si está compilado)\n`);
});
