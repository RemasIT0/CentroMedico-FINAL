-- =====================================================================
-- MIGRACIÓN 004: ENTRAR CON NOMBRE DE USUARIO
-- ---------------------------------------------------------------------
-- Cada usuario del panel tiene un nombre de usuario (ej: "lgomez") para
-- entrar. El correo pasa a ser opcional: quien lo tenga cargado puede
-- seguir entrando con el correo.
--
-- A los usuarios que ya existían se les arma el nombre de usuario con la
-- parte del correo anterior a la @ (ej: "admin@centro.com" -> "admin").
-- El administrador lo puede cambiar después desde el panel.
-- =====================================================================

ALTER TABLE usuarios ADD COLUMN usuario VARCHAR(40);

-- Nombre a partir del correo: minúsculas, solo letras, números, punto, guion y guion bajo
UPDATE usuarios
SET usuario = NULLIF(lower(regexp_replace(split_part(correo, '@', 1), '[^a-zA-Z0-9._-]', '', 'g')), '');

-- Si quedó vacío o repetido, se le agrega el número de usuario para que sea único
UPDATE usuarios SET usuario = 'usuario' || id WHERE usuario IS NULL;
UPDATE usuarios u SET usuario = u.usuario || u.id
WHERE EXISTS (SELECT 1 FROM usuarios o WHERE o.usuario = u.usuario AND o.id < u.id);

ALTER TABLE usuarios ALTER COLUMN usuario SET NOT NULL;
ALTER TABLE usuarios ALTER COLUMN correo DROP NOT NULL;

-- Único sin importar mayúsculas: "LGomez" y "lgomez" son el mismo usuario
CREATE UNIQUE INDEX usuarios_usuario_unico ON usuarios (lower(usuario));
