-- =====================================================================
-- MIGRACIÓN 003: FERIADOS
-- ---------------------------------------------------------------------
-- Días en que el centro no atiende. En esas fechas no se ofrecen cupos
-- ni en la página web ni en recepción (ver servidor/logica/cupos.js).
--
-- Los carga el administrador desde el panel (sección "Feriados"), así
-- que también sirve para cierres propios del centro: feriados
-- provinciales, días no laborables, vacaciones de todo el centro.
--
-- Abajo se cargan los feriados nacionales de 2026 y 2027 (los mismos
-- que antes estaban escritos en la página web). Los "trasladables" de
-- 2027 se calcularon con la regla de la Ley 27.399; el Gobierno puede
-- moverlos por decreto, así que conviene revisarlos con el calendario
-- oficial: https://www.argentina.gob.ar/interior/feriados
-- =====================================================================

CREATE TABLE feriados (
  id      SERIAL PRIMARY KEY,
  fecha   DATE         NOT NULL UNIQUE,
  nombre  VARCHAR(120) NOT NULL
);

ALTER TABLE feriados ENABLE ROW LEVEL SECURITY;

INSERT INTO feriados (fecha, nombre) VALUES
  -- 2026
  ('2026-01-01', 'Año Nuevo'),
  ('2026-02-16', 'Carnaval'),
  ('2026-02-17', 'Carnaval'),
  ('2026-03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'),
  ('2026-04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'),
  ('2026-04-03', 'Viernes Santo'),
  ('2026-05-01', 'Día del Trabajador'),
  ('2026-05-25', 'Día de la Revolución de Mayo'),
  ('2026-06-15', 'Paso a la Inmortalidad del Gral. Güemes (trasladado del 17/6)'),
  ('2026-06-20', 'Paso a la Inmortalidad del Gral. Belgrano'),
  ('2026-07-09', 'Día de la Independencia'),
  ('2026-08-17', 'Paso a la Inmortalidad del Gral. San Martín'),
  ('2026-10-12', 'Día del Respeto a la Diversidad Cultural'),
  ('2026-11-23', 'Día de la Soberanía Nacional (trasladado del 20/11)'),
  ('2026-12-08', 'Inmaculada Concepción de María'),
  ('2026-12-25', 'Navidad'),
  -- 2027
  ('2027-01-01', 'Año Nuevo'),
  ('2027-02-08', 'Carnaval'),
  ('2027-02-09', 'Carnaval'),
  ('2027-03-24', 'Día Nacional de la Memoria por la Verdad y la Justicia'),
  ('2027-03-26', 'Viernes Santo'),
  ('2027-04-02', 'Día del Veterano y de los Caídos en la Guerra de Malvinas'),
  ('2027-05-01', 'Día del Trabajador'),
  ('2027-05-25', 'Día de la Revolución de Mayo'),
  ('2027-06-20', 'Paso a la Inmortalidad del Gral. Belgrano'),
  ('2027-06-21', 'Paso a la Inmortalidad del Gral. Güemes (trasladado del 17/6)'),
  ('2027-07-09', 'Día de la Independencia'),
  ('2027-08-16', 'Paso a la Inmortalidad del Gral. San Martín (trasladado del 17/8)'),
  ('2027-10-11', 'Día del Respeto a la Diversidad Cultural (trasladado del 12/10)'),
  ('2027-11-20', 'Día de la Soberanía Nacional'),
  ('2027-12-08', 'Inmaculada Concepción de María'),
  ('2027-12-25', 'Navidad')
ON CONFLICT (fecha) DO NOTHING;
