-- =====================================================================
-- 006: MÉDICOS QUE NO USAN EL PANEL ("lo maneja recepción")
-- ---------------------------------------------------------------------
-- Algunos médicos no usan computadora: esperan que la secretaria les
-- haga pasar a los pacientes. Para ellos, la secretaria marca también
-- "Hacer pasar" (en consulta) y "Ya salió" (atendido).
--
--  medicos.maneja_recepcion   cómo trabaja HABITUALMENTE (lo pone el admin)
--  manejo_del_dia             cambio "solo por hoy" (lo puede hacer recepción);
--                             si no hay fila para ese día, vale lo habitual
--  turnos.manejado_por        quién llevó ese turno en el consultorio:
--                             'medico' (desde su panel) o 'recepcion'.
--                             Un turno atendido por recepción y sin consulta
--                             se muestra como "registro en papel".
--
-- Se puede ejecutar más de una vez.
-- =====================================================================

ALTER TABLE medicos ADD COLUMN IF NOT EXISTS maneja_recepcion BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS manejo_del_dia (
  medico_id         INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  fecha             DATE    NOT NULL,
  maneja_recepcion  BOOLEAN NOT NULL,
  PRIMARY KEY (medico_id, fecha)
);

-- Igual que las demás tablas: nadie entra directo desde internet, solo el servidor
ALTER TABLE manejo_del_dia ENABLE ROW LEVEL SECURITY;

ALTER TABLE turnos ADD COLUMN IF NOT EXISTS manejado_por VARCHAR(10)
  CHECK (manejado_por IN ('medico', 'recepcion'));
