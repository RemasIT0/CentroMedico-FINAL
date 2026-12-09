/* =====================================================================
   CONSULTAS A LA BASE: EMPLEADOS (secretaría, limpieza, etc.)
   ===================================================================== */
import { consultar, consultarUno, insertar } from '../conexion-bd.ts';
import type { Fila } from '../tipos.ts';

export const CAMPOS = ['nombre', 'apellido', 'dni', 'puesto', 'telefono', 'correo', 'fecha_ingreso', 'activo'];

export const listar = () =>
  consultar(
    `SELECT e.*, u.usuario AS usuario_nombre, u.activo AS usuario_activo, u.rol AS usuario_rol
     FROM empleados e
     LEFT JOIN usuarios u ON u.id = e.usuario_id
     ORDER BY e.activo DESC, e.apellido, e.nombre`,
  );

export const crear = (datos: Fila) =>
  insertar(
    `INSERT INTO empleados (${CAMPOS.join(', ')})
     VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
    CAMPOS.map((campo) => datos[campo]),
  );

export const modificar = (id: number, datos: Fila) =>
  consultar(
    `UPDATE empleados SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 2}`).join(', ')} WHERE id = $1`,
    [id, ...CAMPOS.map((campo) => datos[campo])],
  );

export const eliminar = (id: number) => consultar('DELETE FROM empleados WHERE id = $1', [id]);
