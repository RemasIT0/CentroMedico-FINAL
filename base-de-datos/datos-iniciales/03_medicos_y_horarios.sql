-- =====================================================================
-- DATOS INICIALES: MÉDICOS, SUS ESPECIALIDADES Y SUS HORARIOS
-- ---------------------------------------------------------------------
-- Son los médicos que la página pública tenía cargados a mano en
-- pagina-publica/src/datos/medicos.js. Desde ahora salen de la base y se
-- modifican desde el panel (sección Médicos).
--
-- Se puede ejecutar más de una vez: no duplica médicos, y los horarios
-- solo se cargan a los médicos que todavía no tienen ninguno.
-- Días: 0=domingo 1=lunes 2=martes 3=miércoles 4=jueves 5=viernes 6=sábado
-- =====================================================================

INSERT INTO medicos (codigo, titulo, nombre, apellido, foto, nota_publica, indicaciones) VALUES
  ('marcos-palacio',  'Dr.',  'Marcos Antonio',   'Palacio',      'img/palacio1.jpeg',     'Particulares', NULL),
  ('gaston-palacio',  'Dr.',  'Gastón Antonio',   'Palacio',      'img/palacio2.jpeg',     'Todas las obras sociales', NULL),
  ('gerardo-palacio', 'Dr.',  'Gerardo Marcos',   'Palacio',      'img/palacio3.jpeg',     'Todas las obras sociales',
                                                   'Recordá traer los estudios anteriores y la documentación médica.'),
  ('zelarayan',       'Dra.', 'Norma Daniela',    'Zelarayán',    'img/zalarayan.jpeg',    'Todas las obras sociales', NULL),
  ('sepulveda',       'Lic.', 'María Alejandra',  'Sepúlveda',    'img/sepulveda.jpeg',    NULL, NULL),
  ('manzano',         'Dra.', 'Virginia Paula',   'Manzano',      'img/manzano.jpeg',      'Clínica obesidad y diabetes', NULL),
  ('moyano',          'Dra.', 'María Eugenia',    'Moyano',       'img/moyano.jpeg',       'Ginecología y Obstetricia', NULL),
  ('maldonado',       'Dr.',  'Pablo Ramiro',     'Maldonado',    'img/maldonado.jpeg',    'Todas las obras sociales', NULL),
  ('lara-norry',      'Dr.',  'Rafael',           'Lara Norry',   'img/laranorry.jpeg',    'Todas las obras sociales', NULL),
  ('paz',             'Dr.',  'Juan',             'Paz',          'img/paz.jpeg',          'Todas las obras sociales', NULL),
  ('diaz',            'Dra.', 'Verónica',         'Díaz',         'img/diaz.jpeg',         'Electromiograma', NULL),
  ('norry',           'Dr.',  'Gabriel',          'Norry',        'img/norry.jpeg',        'Todas las obras sociales', NULL),
  ('kollrich',        'Dra.', 'Florencia',        'Kollrich',     'img/nuevokollrich.png', 'Todas las obras sociales', NULL),
  ('de-la-fuente',    'Dra.', 'Jimena',           'De la Fuente', 'img/delafuente.jpeg',   'Ortodoncia', 'Por favor, asistir con ropa cómoda.'),
  ('carrizo',         'Dr.',  'Gustavo',          'Carrizo',      'img/carrizo.jpeg',      'Laparoscopía', NULL),
  ('elias-grane',     'Dra.', 'Lourdes',          'Elías Grane',  'img/eliasgrane.jpeg',   'Clínica - Infectología', NULL),
  ('diaz-alvarez',    'Dra.', 'Noel',             'Diaz Álvarez', 'img/diazalvarez.png',   'Todas las obras sociales', NULL),
  ('fernandez',       'Lic.', 'Paulina',          'Fernández',    'img/fernandez.jpeg',    NULL, NULL)
ON CONFLICT (codigo) DO NOTHING;


-- Especialidad de cada médico
INSERT INTO medico_especialidad (medico_id, especialidad_id)
SELECT m.id, e.id
FROM (VALUES
  ('marcos-palacio', 'Otorrinolaringología'), ('gaston-palacio', 'Otorrinolaringología'),
  ('gerardo-palacio', 'Cardiología'),         ('zelarayan', 'Gastroenterología'),
  ('sepulveda', 'Psicología'),                ('manzano', 'Clínica Médica'),
  ('moyano', 'Ginecología'),                  ('moyano', 'Obstetricia'),
  ('maldonado', 'Reumatología'),              ('lara-norry', 'Neurología'),
  ('paz', 'Neurología'),                      ('diaz', 'Neurología'),
  ('norry', 'Dermatología'),                  ('kollrich', 'Dermatología'),
  ('de-la-fuente', 'Odontología'),            ('carrizo', 'Cirugía General'),
  ('elias-grane', 'Infectología'),            ('diaz-alvarez', 'Endocrinología'),
  ('fernandez', 'Nutrición')
) AS dato(codigo, especialidad)
JOIN medicos m        ON m.codigo = dato.codigo
JOIN especialidades e ON e.nombre = dato.especialidad
ON CONFLICT DO NOTHING;


-- Horarios de atención (de acá salen los cupos de turnos)
INSERT INTO horarios_medico (medico_id, dia_semana, hora_inicio, hora_fin)
SELECT m.id, dato.dia, dato.inicio::TIME, dato.fin::TIME
FROM (VALUES
  ('marcos-palacio', 2, '16:30', '20:30'), ('marcos-palacio', 3, '16:30', '20:30'), ('marcos-palacio', 5, '16:30', '20:30'),
  ('gaston-palacio', 1, '16:00', '20:30'), ('gaston-palacio', 2, '16:00', '20:30'),
  ('gaston-palacio', 4, '14:00', '18:30'), ('gaston-palacio', 5, '16:00', '20:30'),
  ('gerardo-palacio', 1, '16:00', '20:30'), ('gerardo-palacio', 2, '14:00', '18:30'),
  ('gerardo-palacio', 3, '16:00', '20:30'), ('gerardo-palacio', 4, '14:00', '18:30'),
  ('zelarayan', 2, '14:00', '18:30'), ('zelarayan', 4, '14:00', '18:30'),
  ('sepulveda', 1, '16:30', '20:30'), ('sepulveda', 3, '16:30', '20:30'), ('sepulveda', 5, '16:30', '20:30'),
  ('manzano', 2, '16:00', '20:30'),
  ('moyano', 1, '16:00', '20:30'),
  ('maldonado', 3, '16:00', '20:30'),
  ('lara-norry', 1, '16:00', '20:30'),
  ('paz', 6, '16:00', '20:30'),
  ('diaz', 3, '14:00', '20:30'),
  ('norry', 3, '18:00', '20:30'),
  ('kollrich', 1, '16:00', '20:30'),
  ('de-la-fuente', 1, '16:00', '20:30'), ('de-la-fuente', 2, '16:00', '20:30'), ('de-la-fuente', 3, '16:00', '20:30'),
  ('de-la-fuente', 4, '16:00', '20:30'), ('de-la-fuente', 5, '16:00', '20:30'),
  ('carrizo', 1, '16:00', '20:30'), ('carrizo', 3, '16:00', '20:30'), ('carrizo', 5, '16:00', '20:30'),
  ('elias-grane', 2, '16:00', '20:30'), ('elias-grane', 5, '16:00', '20:30'),
  ('diaz-alvarez', 3, '16:00', '20:30'),
  ('fernandez', 1, '16:00', '20:30')
) AS dato(codigo, dia, inicio, fin)
JOIN medicos m ON m.codigo = dato.codigo
WHERE NOT EXISTS (SELECT 1 FROM horarios_medico h WHERE h.medico_id = m.id);
