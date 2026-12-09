/* =====================================================================
   CONSULTAS A LA BASE: USUARIOS (quiénes entran al panel)
   ===================================================================== */
import { consultar, consultarUno, enTransaccion } from '../conexion-bd.js';

// Nombre para mostrar: el del médico o empleado vinculado, o el correo
const NOMBRE_VISIBLE = `
  COALESCE(m.titulo || ' ' || m.nombre || ' ' || m.apellido,
           e.nombre || ' ' || e.apellido,
           u.correo)`;

// Para el inicio de sesión (incluye el hash de la contraseña: no se envía al navegador)
export const buscarPorCorreo = (correo) =>
  consultarUno('SELECT id, clave_hash, activo FROM usuarios WHERE correo = $1', [correo]);

// Datos del usuario con sesión abierta. "medico_id" indica si tiene agenda propia.
export const buscarParaSesion = (id) =>
  consultarUno(
    `SELECT u.id, u.correo, u.rol, u.activo, m.id AS medico_id, ${NOMBRE_VISIBLE} AS nombre
     FROM usuarios u
     LEFT JOIN medicos m   ON m.usuario_id = u.id
     LEFT JOIN empleados e ON e.usuario_id = u.id
     WHERE u.id = $1`,
    [id],
  );

export const listar = () =>
  consultar(
    `SELECT u.id, u.correo, u.rol, u.activo, u.creado_en,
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
export const crear = ({ correo, claveHash, rol, medicoId, empleadoId }) =>
  enTransaccion(async (bd) => {
    const usuario = await bd.consultarUno(
      'INSERT INTO usuarios (correo, clave_hash, rol) VALUES ($1, $2, $3) RETURNING id',
      [correo, claveHash, rol],
    );
    await vincular(bd, usuario.id, medicoId, empleadoId);
    return usuario;
  });

export const modificar = (id, { rol, activo, medicoId, empleadoId }) =>
  enTransaccion(async (bd) => {
    await bd.consultar('UPDATE usuarios SET rol = $2, activo = $3 WHERE id = $1', [id, rol, activo]);
    await bd.consultar('UPDATE medicos   SET usuario_id = NULL WHERE usuario_id = $1', [id]);
    await bd.consultar('UPDATE empleados SET usuario_id = NULL WHERE usuario_id = $1', [id]);
    await vincular(bd, id, medicoId, empleadoId);
  });

async function vincular(bd, usuarioId, medicoId, empleadoId) {
  if (medicoId) await bd.consultar('UPDATE medicos SET usuario_id = $1 WHERE id = $2', [usuarioId, medicoId]);
  if (empleadoId) await bd.consultar('UPDATE empleados SET usuario_id = $1 WHERE id = $2', [usuarioId, empleadoId]);
}

export const cambiarClave = (id, claveHash) =>
  consultar('UPDATE usuarios SET clave_hash = $2 WHERE id = $1', [id, claveHash]);
