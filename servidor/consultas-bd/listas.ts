/* =====================================================================
   CONSULTAS A LA BASE: LISTAS DE REFERENCIA
   (obras sociales, localidades y especialidades)
   ===================================================================== */
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';
import type { Especialidad } from '../tipos.ts';

// --- Obras sociales ---
export const listarObrasSociales = () =>
  consultar('SELECT id, nombre, activa FROM obras_sociales ORDER BY activa DESC, nombre');

export const crearObraSocial = (nombre: string) =>
  insertar('INSERT INTO obras_sociales (nombre) VALUES ($1) RETURNING id', [nombre]);

export const modificarObraSocial = (id: number, { nombre, activa }: { nombre: string; activa: boolean }) =>
  consultar('UPDATE obras_sociales SET nombre = $2, activa = $3 WHERE id = $1', [id, nombre, activa]);

// --- Localidades ---
export const listarLocalidades = () =>
  consultar('SELECT id, nombre, provincia, codigo_postal FROM localidades ORDER BY nombre');

export const crearLocalidad = (
  { nombre, provincia, codigo_postal }: { nombre: string; provincia: string; codigo_postal: string | null },
) =>
  insertar(
    'INSERT INTO localidades (nombre, provincia, codigo_postal) VALUES ($1, $2, $3) RETURNING id',
    [nombre, provincia, codigo_postal],
  );

// --- Especialidades ---
export const listarEspecialidades = () =>
  consultar<Especialidad>('SELECT id, nombre FROM especialidades ORDER BY nombre');

export const crearEspecialidad = (nombre: string) =>
  insertar('INSERT INTO especialidades (nombre) VALUES ($1) RETURNING id', [nombre]);

export const buscarEspecialidadPorNombre = (nombre: string) =>
  consultarUno<Especialidad>('SELECT id, nombre FROM especialidades WHERE nombre = $1', [nombre]);
