/* =====================================================================
   RUTAS DE PACIENTES (panel). Empiezan con /api/pacientes
   ---------------------------------------------------------------------
   GET    /?buscar=texto      busca por DNI, nombre o apellido
   GET    /:id                ficha: datos, turnos y (si puede) historial clínico
   POST   /                   crea un paciente           (admin, secretaria)
   PUT    /:id                modifica sus datos         (admin, secretaria)
   DELETE /:id                lo elimina                 (admin; solo si no tiene turnos)
   POST   /:id/antecedentes   agrega un antecedente      (admin, médico)
   DELETE /:id/antecedentes/:antecedenteId

   QUIÉN VE EL HISTORIAL CLÍNICO (consultas y antecedentes):
     admin       siempre
     medico      solo de sus pacientes (los que tienen o tuvieron turno con él)
     secretaria  nunca: ve datos personales y turnos
   ===================================================================== */
import { Router } from 'express';
import type { UsuarioSesion } from '../tipos.ts';
import * as pacientesBD from '../consultas-bd/pacientes.ts';
import * as turnosBD from '../consultas-bd/turnos.ts';
import * as historialBD from '../consultas-bd/historial-clinico.ts';
import { registrar } from '../consultas-bd/actividad.ts';
import { permitir, puedeVerDatosClinicos } from '../seguridad/sesion.ts';
import { leerCampos, leerId, ErrorDeDatos } from '../utilidades/validar.ts';
import type { Reglas } from '../utilidades/validar.ts';
import { fechaDeHoy } from '../utilidades/fechas.ts';

const rutas = Router();

const CAMPOS_PACIENTE = {
  dni: { tipo: 'dni', obligatorio: true, nombre: 'DNI' },
  nombre: { tipo: 'texto', max: 100, obligatorio: true },
  apellido: { tipo: 'texto', max: 100, obligatorio: true },
  fecha_nacimiento: { tipo: 'fecha', nombre: 'fecha de nacimiento' },
  sexo: { tipo: 'opcion', valores: ['F', 'M', 'X'] },
  telefono: { tipo: 'texto', max: 30, nombre: 'teléfono' },
  correo: { tipo: 'correo' },
  direccion: { tipo: 'texto', max: 200, nombre: 'dirección' },
  localidad_id: { tipo: 'entero', min: 1, nombre: 'localidad' },
  obra_social_id: { tipo: 'entero', min: 1, nombre: 'obra social' },
  numero_afiliado: { tipo: 'texto', max: 50, nombre: 'número de afiliado' },
} as const satisfies Reglas;

// ¿Este usuario puede ver el historial clínico de este paciente?
async function puedeVerHistorial(usuario: UsuarioSesion, pacienteId: number): Promise<boolean> {
  if (!puedeVerDatosClinicos(usuario)) return false;
  if (usuario.rol === 'admin') return true;
  return usuario.medico_id !== null && pacientesBD.esPacienteDelMedico(pacienteId, usuario.medico_id);
}

rutas.get('/', async (req, res) => {
  const texto = String(req.query.buscar || '').trim().slice(0, 100);
  // El médico solo encuentra a sus pacientes
  const medicoId = req.usuario.rol === 'medico' ? (req.usuario.medico_id ?? -1) : null;
  res.json(await pacientesBD.buscar(texto, { medicoId }));
});

rutas.get('/:id', async (req, res) => {
  const id = leerId(req.params.id);
  const paciente = await pacientesBD.obtener(id);
  if (!paciente) throw new ErrorDeDatos('El paciente no existe.', 404);

  const verHistorial = await puedeVerHistorial(req.usuario, id);
  if (req.usuario.rol === 'medico' && !verHistorial) throw new ErrorDeDatos('No es paciente tuyo.', 403);

  res.json({
    ...paciente,
    turnos: await turnosBD.listar({ pacienteId: id }),
    puede_ver_historial: verHistorial,
    consultas: verHistorial ? await historialBD.listarConsultas(id, req.usuario.medico_id ?? null) : [],
    antecedentes: verHistorial ? await historialBD.listarAntecedentes(id) : [],
  });
});

// La fecha de nacimiento no puede ser futura ni absurda
function controlarNacimiento(fecha: string | null | undefined) {
  if (!fecha) return;
  if (fecha > fechaDeHoy()) throw new ErrorDeDatos('La fecha de nacimiento no puede ser posterior a hoy.');
  if (fecha < '1900-01-01') throw new ErrorDeDatos('Revisá la fecha de nacimiento: es anterior a 1900.');
}

rutas.post('/', permitir('admin', 'secretaria'), async (req, res) => {
  const datos = leerCampos(req.body, CAMPOS_PACIENTE);
  controlarNacimiento(datos.fecha_nacimiento);
  const paciente = await pacientesBD.crear(datos);
  await registrar(req.usuario.id, 'crear', 'pacientes', paciente.id);
  res.status(201).json(paciente);
});

rutas.put('/:id', permitir('admin', 'secretaria'), async (req, res) => {
  const id = leerId(req.params.id);
  const datos = leerCampos(req.body, CAMPOS_PACIENTE);
  controlarNacimiento(datos.fecha_nacimiento);
  await pacientesBD.modificar(id, datos);
  await registrar(req.usuario.id, 'modificar', 'pacientes', id);
  res.json({ ok: true });
});

rutas.delete('/:id', permitir('admin'), async (req, res) => {
  const id = leerId(req.params.id);
  const paciente = await pacientesBD.obtener(id);
  if (!paciente) throw new ErrorDeDatos('El paciente no existe.', 404);

  // Solo se eliminan pacientes cargados por error. Si ya tiene historia, se explica qué la frena.
  const { turnos, por_venir: porVenir, consultas } = await pacientesBD.contarHistoria(id, fechaDeHoy());
  if (turnos || consultas) {
    const partes = [];
    if (turnos) partes.push(`${turnos === 1 ? '1 turno' : `${turnos} turnos`}${porVenir ? ` (${porVenir} por venir)` : ''}`);
    if (consultas) partes.push(`${consultas === 1 ? '1 consulta registrada' : `${consultas} consultas registradas`}`);
    throw new ErrorDeDatos(
      `No se puede eliminar a ${paciente.apellido}, ${paciente.nombre}: tiene ${partes.join(' y ')}. `
      + 'Su historia tiene que conservarse. Solo se eliminan pacientes cargados por error, que nunca tuvieron turnos.',
      409,
    );
  }
  await pacientesBD.eliminar(id); // si justo le dieron un turno, la base igual lo impide (utilidades/errores-bd.ts)
  await registrar(req.usuario.id, 'eliminar', 'pacientes', id);
  res.json({ ok: true });
});

rutas.post('/:id/antecedentes', permitir('admin', 'medico'), async (req, res) => {
  const pacienteId = leerId(req.params.id);
  if (!(await puedeVerHistorial(req.usuario, pacienteId))) throw new ErrorDeDatos('No es paciente tuyo.', 403);
  const datos = leerCampos(req.body, {
    tipo: { tipo: 'opcion', valores: ['alergia', 'enfermedad', 'cirugia', 'medicacion', 'otro'], obligatorio: true },
    descripcion: { tipo: 'texto', max: 2000, obligatorio: true, nombre: 'descripción' },
  });
  const antecedente = await historialBD.crearAntecedente({ pacienteId, ...datos, usuarioId: req.usuario.id });
  await registrar(req.usuario.id, 'crear', 'antecedentes', antecedente.id);
  res.status(201).json(antecedente);
});

rutas.delete('/:id/antecedentes/:antecedenteId', permitir('admin', 'medico'), async (req, res) => {
  const pacienteId = leerId(req.params.id);
  const antecedente = await historialBD.obtenerAntecedente(leerId(req.params.antecedenteId));
  if (!antecedente || antecedente.paciente_id !== pacienteId) throw new ErrorDeDatos('No existe.', 404);
  if (!(await puedeVerHistorial(req.usuario, pacienteId))) throw new ErrorDeDatos('No es paciente tuyo.', 403);
  await historialBD.eliminarAntecedente(antecedente.id);
  await registrar(req.usuario.id, 'eliminar', 'antecedentes', antecedente.id);
  res.json({ ok: true });
});

export default rutas;
