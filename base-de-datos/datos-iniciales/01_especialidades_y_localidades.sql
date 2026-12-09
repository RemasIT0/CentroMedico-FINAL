-- =====================================================================
-- DATOS INICIALES: ESPECIALIDADES Y LOCALIDADES
-- ---------------------------------------------------------------------
-- Se puede ejecutar más de una vez: lo que ya existe no se duplica
-- (ON CONFLICT DO NOTHING).
-- =====================================================================

INSERT INTO especialidades (nombre) VALUES
  ('Cardiología'), ('Cirugía General'), ('Clínica Médica'), ('Dermatología'), ('Endocrinología'),
  ('Gastroenterología'), ('Ginecología'), ('Infectología'), ('Neurología'), ('Nutrición'),
  ('Obstetricia'), ('Odontología'), ('Otorrinolaringología'), ('Psicología'), ('Reumatología')
ON CONFLICT (nombre) DO NOTHING;

-- Localidades de la zona del centro (Concepción, Tucumán).
-- Se pueden agregar más desde el panel. Códigos postales: verificar los vacíos.
INSERT INTO localidades (nombre, provincia, codigo_postal) VALUES
  ('Concepción',              'Tucumán', '4146'),
  ('Aguilares',               'Tucumán', '4152'),
  ('Monteros',                'Tucumán', '4142'),
  ('Famaillá',                'Tucumán', '4132'),
  ('Juan Bautista Alberdi',   'Tucumán', '4158'),
  ('La Cocha',                'Tucumán', '4162'),
  ('Simoca',                  'Tucumán', '4172'),
  ('Bella Vista',             'Tucumán', '4168'),
  ('Alpachiri',               'Tucumán', NULL),
  ('Medinas',                 'Tucumán', NULL),
  ('Arcadia',                 'Tucumán', NULL),
  ('Santa Ana',               'Tucumán', NULL),
  ('Graneros',                'Tucumán', NULL),
  ('Villa Quinteros',         'Tucumán', NULL),
  ('Lules',                   'Tucumán', '4128'),
  ('Tafí del Valle',          'Tucumán', '4137'),
  ('San Miguel de Tucumán',   'Tucumán', '4000'),
  ('Yerba Buena',             'Tucumán', '4107'),
  ('Tafí Viejo',              'Tucumán', '4103'),
  ('Banda del Río Salí',      'Tucumán', '4109')
ON CONFLICT (nombre, provincia) DO NOTHING;
