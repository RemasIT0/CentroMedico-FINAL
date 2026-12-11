// Consultas de empleados
import { consultar, consultarUno, insertar, enTransaccion } from '../conexion-bd.ts';
import type { Fila } from '../tipos.ts';

export const CAMPOS = ['nombre', 'apellido', 'dni', 'puesto', 'telefono', 'correo', 'fecha_ingreso', 'activo'];

// Lista de empleados
export const listar = () =>
  consultar(
    `SELECT e.*, u.usuario AS usuario_nombre, u.activo AS usuario_activo, u.rol AS usuario_rol
     FROM empleados e
     LEFT JOIN usuarios u ON u.id = e.usuario_id
     ORDER BY e.activo DESC, e.apellido, e.nombre`,
  );

// Alta de empleado
export const crear = (datos: Fila) =>
  insertar(
    `INSERT INTO empleados (${CAMPOS.join(', ')})
     VALUES (${CAMPOS.map((_, i) => `$${i + 1}`).join(', ')}) RETURNING id`,
    CAMPOS.map((campo) => datos[campo]),
  );

// Modifica un empleado
export const modificar = (id: number, datos: Fila) =>
  consultar(
    `UPDATE empleados SET ${CAMPOS.map((campo, i) => `${campo} = $${i + 2}`).join(', ')} WHERE id = $1`,
    [id, ...CAMPOS.map((campo) => datos[campo])],
  );

// Un empleado, con el rol de su usuario (si tiene)
export const obtener = (id: number) =>
  consultarUno<{ id: number; nombre: string; apellido: string; usuario_id: number | null; usuario_rol: string | null }>(
    `SELECT e.id, e.nombre, e.apellido, e.usuario_id, u.rol AS usuario_rol
     FROM empleados e LEFT JOIN usuarios u ON u.id = e.usuario_id
     WHERE e.id = $1`,
    [id],
  );

// Borra un empleado. Si tenía usuario, le bloquea el acceso en la misma transacción
export const eliminar = (id: number, usuarioId: number | null) =>
  enTransaccion(async (bd) => {
    if (usuarioId) await bd.consultar('UPDATE usuarios SET activo = FALSE WHERE id = $1', [usuarioId]);
    await bd.consultar('DELETE FROM empleados WHERE id = $1', [id]);
  });
