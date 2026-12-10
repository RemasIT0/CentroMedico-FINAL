// Consultas de usuarios del panel
import { consultar, consultarUno, enTransaccion } from '../conexion-bd.ts';
import type { ConexionTransaccion } from '../conexion-bd.ts';
import type { Rol, UsuarioSesion } from '../tipos.ts';

type Vinculo = { medicoId: number | null; empleadoId: number | null };

// nombre para mostrar
const NOMBRE_VISIBLE = `
  COALESCE(m.titulo || ' ' || m.nombre || ' ' || m.apellido,
           e.nombre || ' ' || e.apellido,
           u.usuario)`;

// Busca para el login, por usuario o correo (trae el hash, no mandarlo al navegador)
export const buscarParaIngresar = (usuarioOCorreo: string) =>
  consultarUno<{ id: number; clave_hash: string; activo: boolean }>(
    `SELECT id, clave_hash, activo FROM usuarios
     WHERE ${usuarioOCorreo.includes('@') ? 'lower(correo)' : 'lower(usuario)'} = lower($1)`,
    [usuarioOCorreo],
  );

// Hash de la contraseña de un usuario
export const buscarClave = (id: number) => consultarUno<{ id: number; clave_hash: string }>('SELECT id, clave_hash FROM usuarios WHERE id = $1', [id]);

// Datos del usuario logueado
export const buscarParaSesion = (id: number) =>
  consultarUno<UsuarioSesion>(
    `SELECT u.id, u.usuario, u.correo, u.rol, u.activo, m.id AS medico_id, ${NOMBRE_VISIBLE} AS nombre
     FROM usuarios u
     LEFT JOIN medicos m   ON m.usuario_id = u.id
     LEFT JOIN empleados e ON e.usuario_id = u.id
     WHERE u.id = $1`,
    [id],
  );

// Lista de usuarios
export const listar = () =>
  consultar(
    `SELECT u.id, u.usuario, u.correo, u.rol, u.activo, u.creado_en,
            m.id AS medico_id, e.id AS empleado_id, ${NOMBRE_VISIBLE} AS nombre,
            -- último ingreso y última acción
            (SELECT max(r.fecha) FROM registro_actividad r WHERE r.usuario_id = u.id AND r.accion = 'ingresar') AS ultima_conexion,
            (SELECT max(r.fecha) FROM registro_actividad r WHERE r.usuario_id = u.id) AS ultima_actividad
     FROM usuarios u
     LEFT JOIN medicos m   ON m.usuario_id = u.id
     LEFT JOIN empleados e ON e.usuario_id = u.id
     ORDER BY u.activo DESC, ultima_actividad DESC NULLS LAST, nombre`,
  );

// Crea el usuario y lo vincula con su médico o empleado
export const crear = (
  { usuario: nombreUsuario, correo, claveHash, rol, medicoId, empleadoId }:
    { usuario: string; correo: string | null; claveHash: string; rol: Rol } & Vinculo,
) =>
  enTransaccion(async (bd) => {
    const usuario = await bd.insertar<{ id: number; usuario: string }>(
      'INSERT INTO usuarios (usuario, correo, clave_hash, rol) VALUES ($1, $2, $3, $4) RETURNING id, usuario',
      [nombreUsuario, correo, claveHash, rol],
    );
    await vincular(bd, usuario.id, medicoId, empleadoId);
    return usuario;
  });

// Modifica un usuario
export const modificar = (
  id: number,
  { usuario, correo, rol, activo, medicoId, empleadoId }: { usuario: string; correo: string | null; rol: Rol; activo: boolean } & Vinculo,
) =>
  enTransaccion(async (bd) => {
    await bd.consultar(
      'UPDATE usuarios SET usuario = $2, correo = $3, rol = $4, activo = $5 WHERE id = $1',
      [id, usuario, correo, rol, activo],
    );
    await bd.consultar('UPDATE medicos   SET usuario_id = NULL WHERE usuario_id = $1', [id]);
    await bd.consultar('UPDATE empleados SET usuario_id = NULL WHERE usuario_id = $1', [id]);
    await vincular(bd, id, medicoId, empleadoId);
  });

// Lo conecta con la ficha de médico o empleado
async function vincular(bd: ConexionTransaccion, usuarioId: number, medicoId: number | null, empleadoId: number | null) {
  if (medicoId) await bd.consultar('UPDATE medicos SET usuario_id = $1 WHERE id = $2', [usuarioId, medicoId]);
  if (empleadoId) await bd.consultar('UPDATE empleados SET usuario_id = $1 WHERE id = $2', [usuarioId, empleadoId]);
}

// Si esa ficha ya tiene otro usuario, devuelve cuál
export async function usuarioDeLaFicha({ medicoId, empleadoId }: Vinculo, excepto: number | null = null): Promise<string | null> {
  const tabla = medicoId ? 'medicos' : 'empleados';
  const fila = await consultarUno<{ usuario: string }>(
    `SELECT u.usuario FROM ${tabla} f JOIN usuarios u ON u.id = f.usuario_id
     WHERE f.id = $1 AND ($2::INT IS NULL OR u.id <> $2)`,
    [medicoId || empleadoId, excepto],
  );
  return fila?.usuario ?? null;
}

// Cambia la contraseña
export const cambiarClave = (id: number, claveHash: string) =>
  consultar('UPDATE usuarios SET clave_hash = $2 WHERE id = $1', [id, claveHash]);

// Bloquea o devuelve el acceso
export const cambiarAcceso = (id: number, activo: boolean) =>
  consultar('UPDATE usuarios SET activo = $2 WHERE id = $1', [id, activo]);

// Rol de un usuario
export const rolDe = (id: number) => consultarUno<{ rol: Rol }>('SELECT rol FROM usuarios WHERE id = $1', [id]);
