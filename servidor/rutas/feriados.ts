/* =====================================================================
   RUTAS DE FERIADOS (panel). Empiezan con /api/feriados
   ---------------------------------------------------------------------
   GET    /?desde=&hasta=   feriados entre dos fechas (por defecto: este año y el que viene)
   POST   /                 carga un feriado o cierre del centro     (admin)
   DELETE /:id              lo quita: ese día vuelve a tener cupos   (admin)

   En un feriado no se ofrecen cupos (servidor/logica/cupos.ts). Si al
   cargarlo ya había turnos dados ese día, se devuelven en
   "turnos_afectados" para avisarles a los pacientes y reprogramarlos.
   ===================================================================== */
import { Router } from 'express';
import * as feriadosBD from '../consultas-bd/feriados.ts';
import * as turnosBD from '../consultas-bd/turnos.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { permitir } from '../seguridad/sesion.ts';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.ts';
import { fechaDeHoy } from '../utilidades/fechas.ts';

const rutas = Router();

rutas.get('/', async (req, res) => {
  const filtros = leerCampos(req.query, { desde: { tipo: 'fecha' }, hasta: { tipo: 'fecha' } });
  const anio = Number(fechaDeHoy().slice(0, 4));
  const desde = filtros.desde || `${anio}-01-01`;
  const hasta = filtros.hasta || `${anio + 1}-12-31`;
  if (hasta < desde) throw new ErrorDeDatos('La fecha "hasta" no puede ser anterior a "desde".');
  res.json(await feriadosBD.listar(desde, hasta));
});

rutas.post('/', permitir('admin'), async (req, res) => {
  const datos = leerCampos(req.body, {
    fecha: { tipo: 'fecha', obligatorio: true },
    nombre: { tipo: 'texto', max: 120, obligatorio: true, nombre: 'nombre del feriado' },
  });
  const feriado = await feriadosBD.crear(datos);
  await registrar(req.usuario.id, 'crear', 'feriados', feriado.id, `${feriado.fecha} ${feriado.nombre}`);
  res.status(201).json({ ...feriado, turnos_afectados: await turnosBD.porAtenderEnFecha(feriado.fecha) });
});

rutas.delete('/:id', permitir('admin'), async (req, res) => {
  const feriado = await feriadosBD.obtener(leerId(req.params.id));
  if (!feriado) throw new ErrorDeDatos('Ese feriado no existe.', 404);
  await feriadosBD.eliminar(feriado.id);
  await registrar(req.usuario.id, 'eliminar', 'feriados', feriado.id, `${feriado.fecha} ${feriado.nombre}`);
  res.json({ ok: true });
});

export default rutas;
