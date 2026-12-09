/* =====================================================================
   CONSULTAS A LA BASE: LISTAS DE REFERENCIA
   (obras sociales, localidades y especialidades)
   ===================================================================== */
import { consultar, consultarUno } from '../conexion-bd.js';

// --- Obras sociales ---
export const listarObrasSociales = () =>
  consultar('SELECT id, nombre, activa FROM obras_sociales ORDER BY activa DESC, nombre');

export const crearObraSocial = (nombre) =>
  consultarUno('INSERT INTO obras_sociales (nombre) VALUES ($1) RETURNING id', [nombre]);

export const modificarObraSocial = (id, { nombre, activa }) =>
  consultar('UPDATE obras_sociales SET nombre = $2, activa = $3 WHERE id = $1', [id, nombre, activa]);

// --- Localidades ---
export const listarLocalidades = () =>
  consultar('SELECT id, nombre, provincia, codigo_postal FROM localidades ORDER BY nombre');

export const crearLocalidad = ({ nombre, provincia, codigo_postal }) =>
  consultarUno(
    'INSERT INTO localidades (nombre, provincia, codigo_postal) VALUES ($1, $2, $3) RETURNING id',
    [nombre, provincia, codigo_postal],
  );

// --- Especialidades ---
export const listarEspecialidades = () =>
  consultar('SELECT id, nombre FROM especialidades ORDER BY nombre');

export const crearEspecialidad = (nombre) =>
  consultarUno('INSERT INTO especialidades (nombre) VALUES ($1) RETURNING id', [nombre]);

export const buscarEspecialidadPorNombre = (nombre) =>
  consultarUno('SELECT id, nombre FROM especialidades WHERE nombre = $1', [nombre]);
