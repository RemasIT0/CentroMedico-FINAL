-- 005: hora real de cada paso del turno (llegó, lo llamaron, terminó)
-- para calcular el atraso. Los cupos no cambian.

ALTER TABLE turnos ADD COLUMN IF NOT EXISTS llego_en     TIMESTAMPTZ;
ALTER TABLE turnos ADD COLUMN IF NOT EXISTS llamado_en   TIMESTAMPTZ;
ALTER TABLE turnos ADD COLUMN IF NOT EXISTS terminado_en TIMESTAMPTZ;
