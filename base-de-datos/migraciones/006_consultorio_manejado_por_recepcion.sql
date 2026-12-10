-- 006: médicos que no usan el panel ("lo maneja recepción")
-- maneja_recepcion = lo habitual, manejo_del_dia = cambio solo por hoy

ALTER TABLE medicos ADD COLUMN IF NOT EXISTS maneja_recepcion BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS manejo_del_dia (
  medico_id         INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  fecha             DATE    NOT NULL,
  maneja_recepcion  BOOLEAN NOT NULL,
  PRIMARY KEY (medico_id, fecha)
);

-- igual que las otras tablas
ALTER TABLE manejo_del_dia ENABLE ROW LEVEL SECURITY;

ALTER TABLE turnos ADD COLUMN IF NOT EXISTS manejado_por VARCHAR(10)
  CHECK (manejado_por IN ('medico', 'recepcion'));
