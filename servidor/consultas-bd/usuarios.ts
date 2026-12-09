/* =====================================================================
   CONSULTAS A LA BASE: USUARIOS (quiénes entran al panel)
   ===================================================================== */
import { consultar, consultarUno, enTransaccion } from '../conexion-bd.ts';
import type { ConexionTransaccion } from '../conexion-bd.ts';
import type { Rol, UsuarioSesion } from '../tipos.ts';

// Ficha de médico o de empleado con la que se vincula un usuario
type Vinculo = { medicoId: number | null; empleadoId: number | null };

// Nombre para mostrar: el del médico o empleado vinculado, o el nombre de usuario
const NOMBRE_VISIBLE = `
  COALESCE(m.titulo || ' ' || m.nombre || ' ' || m.apellido,
           e.nombre || ' ' || e.apellido,
           u.usuario)`;

// Para el inicio de sesión (incluye el hash de la contraseña: no se envía al navegador).
// Se entra con el nombre de usuario o, si lo tiene cargado, con el correo.
export const buscarParaIngresar = (usuarioOCorreo: string) =>
  consultarUno<{ id: number; clave_hash: string; activo: boolean }>(
    `SELECT id, clave_hash, activo FROM usuarios
     WHERE ${usuarioOCorreo.includes('@') ? 'lower(correo)' : 'lower(usuario)'} = lower($1)`,
    [usuarioOCorreo],
  );

export const buscarClave = (id: number) => consultarUno<{ id: number; clave_hash: string }>('SELECT id, clave_hash FROM usuarios WHERE id = $1', [id]);

// Datos del usuario con sesión abierta. "medico_id" indica si tiene agenda propia.
export const buscarParaSesion = (id: number) =>
  consultarUno<UsuarioSesion>(
    `SELECT u.id, u.usuario, u.correo, u.rol, u.activo, m.id AS medico_id, ${NOMBRE_VISIBLE} AS nombre
     FROM usuarios u
     LEFT JOIN medicos m   ON m.usuario_id = u.id
     LEFT JOIN empleados e ON e.usuario_id = u.id
     WHERE u.id = $1`,
    [id],
  );

export const listar = () =>
  consultar(
    `SELECT u.id, u.usuario, u.correo, u.rol, u.activo, u.creado_en,
            m.id AS medico_id, e.id AS empleado_id, ${NOMBRE_VISIBLE} AS nombre,
            -- Última vez que entró al panel y última vez que hizo algo
            (SELECT max(r.fecha) FROM registro_actividad r WHERE r.usuario_id = u.id AND r.accion = 'ingresar') AS ultima_conexion,
            (SELECT max(r.fecha) FROM registro_actividad r WHERE r.usuario_id = u.id) AS ultima_actividad
     FROM usuarios u
     LEFT JOIN medicos m   ON m.usuario_id = u.id
     LEFT JOIN empleados e ON e.usuario_id = u.id
     ORDER BY u.activo DESC, ultima_actividad DESC NULLS LAST, nombre`,
  );

// Crea el usuario y, si corresponde, lo vincula con su ficha de médico o de empleado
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

async function vincular(bd: ConexionTransaccion, usuarioId: number, medicoId: number | null, empleadoId: number | null) {
  if (medicoId) await bd.consultar('UPDATE medicos SET usuario_id = $1 WHERE id = $2', [usuarioId, medicoId]);
  if (empleadoId) await bd.consultar('UPDATE empleados SET usuario_id = $1 WHERE id = $2', [usuarioId, empleadoId]);
}

// ¿Esa ficha de médico o de empleado ya tiene OTRO usuario? Devuelve su nombre de usuario o null.
export async function usuarioDeLaFicha({ medicoId, empleadoId }: Vinculo, excepto: number | null = null): Promise<string | null> {
  const tabla = medicoId ? 'medicos' : 'empleados';
  const fila = await consultarUno<{ usuario: string }>(
    `SELECT u.usuario FROM ${tabla} f JOIN usuarios u ON u.id = f.usuario_id
     WHERE f.id = $1 AND ($2::INT IS NULL OR u.id <> $2)`,
    [medicoId || empleadoId, excepto],
  );
  return fila?.usuario ?? null;
}

export const cambiarClave = (id: number, claveHash: string) =>
  consultar('UPDATE usuarios SET clave_hash = $2 WHERE id = $1', [id, claveHash]);

// Bloquear o devolver el acceso al panel (la próxima vez que pida algo, requiereSesion lo deja afuera)
export const cambiarAcceso = (id: number, activo: boolean) =>
  consultar('UPDATE usuarios SET activo = $2 WHERE id = $1', [id, activo]);

export const rolDe = (id: number) => consultarUno<{ rol: Rol }>('SELECT rol FROM usuarios WHERE id = $1', [id]);
