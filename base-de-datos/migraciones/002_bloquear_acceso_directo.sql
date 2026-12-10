-- 002: bloquea la API automática de Supabase (RLS sin reglas).
-- Así a los datos solo se llega por nuestro servidor.

ALTER TABLE localidades          ENABLE ROW LEVEL SECURITY;
ALTER TABLE obras_sociales       ENABLE ROW LEVEL SECURITY;
ALTER TABLE especialidades       ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios             ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicos              ENABLE ROW LEVEL SECURITY;
ALTER TABLE medico_especialidad  ENABLE ROW LEVEL SECURITY;
ALTER TABLE horarios_medico      ENABLE ROW LEVEL SECURITY;
ALTER TABLE ausencias_medico     ENABLE ROW LEVEL SECURITY;
ALTER TABLE empleados            ENABLE ROW LEVEL SECURITY;
ALTER TABLE pacientes            ENABLE ROW LEVEL SECURITY;
ALTER TABLE antecedentes         ENABLE ROW LEVEL SECURITY;
ALTER TABLE turnos               ENABLE ROW LEVEL SECURITY;
ALTER TABLE consultas            ENABLE ROW LEVEL SECURITY;
ALTER TABLE registro_actividad   ENABLE ROW LEVEL SECURITY;
