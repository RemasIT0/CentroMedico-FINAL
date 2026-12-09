/* =====================================================================
   COMANDO: npm run crear-usuario -- <usuario o correo> <contraseña> [rol]
   ---------------------------------------------------------------------
   Sirve para crear el PRIMER administrador (después, los usuarios se
   crean desde el panel, en la sección Usuarios).

   Ejemplos:
     npm run crear-usuario -- admin MiClaveSegura123 admin
     npm run crear-usuario -- admin@centromedicopalacio.com MiClaveSegura123 admin
   Con un correo, el nombre de usuario es lo que está antes de la @ ("admin").

   Si el usuario ya existe, le cambia la contraseña (sirve si el admin la olvidó).
   ===================================================================== */
import bcrypt from 'bcryptjs';
import { consultarUno, cerrarConexion } from '../conexion-bd.ts';

const [quien, clave, rol = 'admin'] = process.argv.slice(2);

if (!quien || !clave) {
  console.log('Uso: npm run crear-usuario -- <usuario o correo> <contraseña> [admin|medico|secretaria]');
  process.exit(1);
}
if (clave.length < 8) {
  console.log('La contraseña debe tener al menos 8 caracteres.');
  process.exit(1);
}
if (!['admin', 'medico', 'secretaria'].includes(rol)) {
  console.log('El rol debe ser admin, medico o secretaria.');
  process.exit(1);
}

try {
  const claveHash = await bcrypt.hash(clave, 10);
  const correo = quien.includes('@') ? quien.toLowerCase() : null;
  const nombreUsuario = (correo ? correo.split('@')[0] : quien).toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (!/^[a-z0-9._-]{3,40}$/.test(nombreUsuario)) {
    throw new Error('El nombre de usuario debe tener de 3 a 40 letras, números, punto o guion.');
  }
  const existente = await consultarUno<{ id: number }>(
    'SELECT id FROM usuarios WHERE lower(usuario) = $1 OR ($2::TEXT IS NOT NULL AND lower(correo) = $2)',
    [nombreUsuario, correo],
  );
  const usuario = existente
    ? await consultarUno<{ usuario: string; rol: string }>('UPDATE usuarios SET clave_hash = $2, activo = TRUE WHERE id = $1 RETURNING usuario, rol', [existente.id, claveHash])
    : await consultarUno<{ usuario: string; rol: string }>(
      'INSERT INTO usuarios (usuario, correo, clave_hash, rol) VALUES ($1, $2, $3, $4) RETURNING usuario, rol',
      [nombreUsuario, correo, claveHash, rol],
    );
  if (!usuario) throw new Error('La base no devolvió el usuario.');
  console.log(`  ✔ Usuario listo: entra como "${usuario.usuario}"${correo ? ` o con ${correo}` : ''} (rol: ${usuario.rol})`);
  if (rol === 'medico') console.log('  Recordá vincularlo a su ficha de médico desde el panel (sección Usuarios).');
} catch (error) {
  console.error('No se pudo crear el usuario:', (error as Error).message);
  process.exitCode = 1;
} finally {
  await cerrarConexion();
}
