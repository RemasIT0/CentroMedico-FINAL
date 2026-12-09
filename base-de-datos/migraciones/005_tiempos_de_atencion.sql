-- =====================================================================
-- MIGRACIÓN 005: HORARIOS REALES DE ATENCIÓN
-- ---------------------------------------------------------------------
-- Los turnos se dan cada X minutos (duracion_turno_min del médico), pero
-- en la realidad una consulta puede durar más o terminar antes. Para que
-- recepción y el médico vean si se va atrasado (y cuánto), se anota la
-- hora REAL de cada paso:
--
--   llego_en      recepción marcó "Llegó"          (estado en_espera)
--   llamado_en    el médico lo llamó al consultorio (estado atendiendo)
--   terminado_en  el médico terminó la consulta     (estado atendido)
--
-- Con estos datos el panel calcula el atraso del día y, en la ficha del
-- médico, cuánto duran sus consultas en promedio.
-- Los cupos NO cambian: se siguen ofreciendo según la duración del turno.
-- =====================================================================

ALTER TABLE turnos ADD COLUMN IF NOT EXISTS llego_en     TIMESTAMPTZ;
ALTER TABLE turnos ADD COLUMN IF NOT EXISTS llamado_en   TIMESTAMPTZ;
ALTER TABLE turnos ADD COLUMN IF NOT EXISTS terminado_en TIMESTAMPTZ;
