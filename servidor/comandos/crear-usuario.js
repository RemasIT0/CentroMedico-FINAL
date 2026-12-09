/* =====================================================================
   COMANDO: npm run crear-usuario -- <correo> <contraseña> [rol]
   ---------------------------------------------------------------------
   Sirve para crear el PRIMER administrador (después, los usuarios se
   crean desde el panel, en la sección Usuarios).

   Ejemplo:
     npm run crear-usuario -- admin@centromedicopalacio.com MiClaveSegura123 admin

   Si el correo ya existe, le cambia la contraseña (sirve si el admin la olvidó).
   ===================================================================== */
import bcrypt from 'bcryptjs';
import { consultarUno, cerrarConexion } from '../conexion-bd.js';

const [correo, clave, rol = 'admin'] = process.argv.slice(2);

if (!correo || !clave) {
  console.log('Uso: npm run crear-usuario -- <correo> <contraseña> [admin|medico|secretaria]');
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
  const usuario = await consultarUno(
    `INSERT INTO usuarios (correo, clave_hash, rol) VALUES ($1, $2, $3)
     ON CONFLICT (correo) DO UPDATE SET clave_hash = EXCLUDED.clave_hash, activo = TRUE
     RETURNING id, rol`,
    [correo.toLowerCase(), claveHash, rol],
  );
  console.log(`  ✔ Usuario listo: ${correo} (rol: ${usuario.rol})`);
  if (rol === 'medico') console.log('  Recordá vincularlo a su ficha de médico desde el panel (sección Usuarios).');
} catch (error) {
  console.error('No se pudo crear el usuario:', error.message);
  process.exitCode = 1;
} finally {
  await cerrarConexion();
}
