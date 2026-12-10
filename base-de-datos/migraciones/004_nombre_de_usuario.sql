-- 004: entrar con nombre de usuario (el correo pasa a ser opcional)

ALTER TABLE usuarios ADD COLUMN usuario VARCHAR(40);

-- usuario sacado del correo
UPDATE usuarios
SET usuario = NULLIF(lower(regexp_replace(split_part(correo, '@', 1), '[^a-zA-Z0-9._-]', '', 'g')), '');

-- si quedó vacío o repetido, se le suma el id
UPDATE usuarios SET usuario = 'usuario' || id WHERE usuario IS NULL;
UPDATE usuarios u SET usuario = u.usuario || u.id
WHERE EXISTS (SELECT 1 FROM usuarios o WHERE o.usuario = u.usuario AND o.id < u.id);

ALTER TABLE usuarios ALTER COLUMN usuario SET NOT NULL;
ALTER TABLE usuarios ALTER COLUMN correo DROP NOT NULL;

-- único sin importar mayúsculas
CREATE UNIQUE INDEX usuarios_usuario_unico ON usuarios (lower(usuario));
