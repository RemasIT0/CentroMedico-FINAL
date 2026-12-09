-- =====================================================================
-- DATOS DE EJEMPLO: 24 PACIENTES
-- ---------------------------------------------------------------------
-- Pacientes inventados para probar el panel (buscar, dar turnos, fichas).
-- Los DNI, teléfonos y correos son ficticios.
--
-- Se puede ejecutar más de una vez: si un DNI ya existe, ese paciente
-- se saltea (no se duplica ni se pisa).
--
-- La localidad y la obra social se buscan por NOMBRE, así no depende
-- de los números de id que haya en cada base. Si alguna no existe,
-- el paciente queda cargado igual, sin ese dato.
--
-- Para borrarlos después (solo si todavía no tienen turnos ni consultas):
--   DELETE FROM pacientes WHERE dni BETWEEN '90000001' AND '90000024';
-- =====================================================================

INSERT INTO pacientes
  (dni, nombre, apellido, fecha_nacimiento, sexo, telefono, correo, direccion,
   localidad_id, obra_social_id, numero_afiliado)
SELECT
  p.dni, p.nombre, p.apellido, p.nacimiento::date, p.sexo, p.telefono, p.correo, p.direccion,
  (SELECT id FROM localidades    WHERE nombre = p.localidad   LIMIT 1),
  (SELECT id FROM obras_sociales WHERE nombre = p.obra_social LIMIT 1),
  p.afiliado
FROM (VALUES
  -- dni         nombre            apellido      nacimiento    sexo  teléfono          correo                          dirección                      localidad                obra social          n° afiliado
  ('90000001', 'Carlos',          'Ríos',       '1975-03-14', 'M', '3865 42-1903', 'carlos.rios@ejemplo.com',    'San Martín 1250',            'Concepción',            'SWISS MEDICAL',     'SM-0045871'),
  ('90000002', 'Marta',           'Sosa',       '1958-07-02', 'F', '3865 42-3441', NULL,                         'Belgrano 330',               'Concepción',            'PAMI',              '150289334601'),
  ('90000003', 'Pablo',           'Luna',       '1990-11-23', 'M', '3865 42-4020', 'pablo.luna@ejemplo.com',     'Mitre 845',                  'Aguilares',             'Particular',        NULL),
  ('90000004', 'Ana María',       'Gómez',      '1982-01-30', 'F', '381 555-1234', 'anamaria.gomez@ejemplo.com', 'Av. Mate de Luna 2210',      'Concepción',            'OSDE',              '61-224987-01'),
  ('90000005', 'Luis Alberto',    'Pérez',      '1949-09-18', 'M', '3865 42-2333', NULL,                         'Las Heras 72',               'Monteros',              'PAMI',              '150194721103'),
  ('90000006', 'Rocío',           'Medina',     '1996-05-11', 'F', '3865 42-9554', 'rocio.medina@ejemplo.com',   'Lamadrid 518',               'Concepción',            'SANCOR SALUD',      '4471259'),
  ('90000007', 'Jorge Daniel',    'Herrera',    '1968-12-05', 'M', '3865 43-1180', NULL,                         'Ruta 38 km 680',             'Famaillá',              'OSPRERA',           '27-11882-5'),
  ('90000008', 'Silvia',          'Juárez',     '1971-04-27', 'F', '3865 43-2275', 'silvia.juarez@ejemplo.com',  '24 de Septiembre 1044',      'Concepción',            'SUBSIDIO DE SALUD', '8812457'),
  ('90000009', 'Matías',          'Coronel',    '2001-08-19', 'M', '3865 43-5562', 'matias.coronel@ejemplo.com', 'Catamarca 210',              'Juan Bautista Alberdi', 'Particular',        NULL),
  ('90000010', 'Graciela',        'Villagra',   '1955-02-08', 'F', '3865 43-7790', NULL,                         'España 966',                 'Concepción',            'PAMI',              '150155803402'),
  ('90000011', 'Federico',        'Albornoz',   '1987-06-15', 'M', '3865 44-0213', 'fede.albornoz@ejemplo.com',  'Sarmiento 1502',             'Aguilares',             'GALENO',            'GA-339180'),
  ('90000012', 'Lucía',           'Paz',        '1999-10-03', 'F', '3865 44-1847', 'lucia.paz@ejemplo.com',      'Rivadavia 417',              'Concepción',            'MEDIFE',            '0090218835'),
  ('90000013', 'Ramón',           'Ledesma',    '1962-03-22', 'M', '3865 44-3301', NULL,                         'Junín 88',                   'La Cocha',              'UOM (OSUOMRA-Forjar Salud)', '55120347'),
  ('90000014', 'Norma Beatriz',   'Acosta',     '1960-09-09', 'F', '3865 44-6128', NULL,                         'Av. Roca 1330',              'Concepción',            'SUBSIDIO DE SALUD', '7720931'),
  ('90000015', 'Valentina',       'Ruiz',       '2010-12-12', 'F', '3865 44-8835', NULL,                         'Chacabuco 640',              'Concepción',            'OSDE',              '61-881245-03'),
  ('90000016', 'Diego Martín',    'Figueroa',   '1979-07-07', 'M', '3865 45-0472', 'diego.figueroa@ejemplo.com', 'Maipú 255',                  'Simoca',                'SWISS MEDICAL',     'SM-0118342'),
  ('90000017', 'Claudia',         'Romano',     '1984-11-29', 'F', '3865 45-2690', 'claudia.romano@ejemplo.com', 'Moreno 905',                 'Concepción',            'SANCOR SALUD',      '5530874'),
  ('90000018', 'Héctor',          'Barrionuevo','1945-05-20', 'M', '3865 45-4419', NULL,                         'Colón 120',                  'Bella Vista',           'PAMI',              '150145206701'),
  ('90000019', 'Florencia',       'Díaz',       '1993-01-17', 'F', '3865 45-6083', 'flor.diaz@ejemplo.com',      'Alberdi 788',                'Concepción',            'Particular',        NULL),
  ('90000020', 'Sergio',          'Navarro',    '1970-08-31', 'M', '3865 45-7724', NULL,                         'Bolívar 1411',               'Monteros',              'OSPRERA',           '27-30915-2'),
  ('90000021', 'Camila',          'Ibarra',     '2005-04-04', 'F', '3865 45-9156', 'camila.ibarra@ejemplo.com',  'San Juan 377',               'Concepción',            'GALENO',            'GA-402275'),
  ('90000022', 'Raúl Eduardo',    'Gutiérrez',  '1952-10-26', 'M', '3865 46-1208', NULL,                         'Tucumán 560',                'Aguilares',             'PAMI',              '150152609905'),
  ('90000023', 'Mariana',         'Toledo',     '1988-02-14', 'F', '3865 46-3345', 'mariana.toledo@ejemplo.com', 'Av. Independencia 2075',     'Concepción',            'MEDIFE',            '0090377410'),
  ('90000024', 'Alex',            'Soria',      '1998-06-21', 'X', '3865 46-5571', 'alex.soria@ejemplo.com',     'Laprida 233',                'Alpachiri',             'Particular',        NULL)
) AS p (dni, nombre, apellido, nacimiento, sexo, telefono, correo, direccion, localidad, obra_social, afiliado)
ON CONFLICT (dni) DO NOTHING;

-- Para ver cuántos quedaron cargados:
-- SELECT COUNT(*) FROM pacientes WHERE dni BETWEEN '90000001' AND '90000024';
