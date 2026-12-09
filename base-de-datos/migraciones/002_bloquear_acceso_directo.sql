-- =====================================================================
-- MIGRACIÓN 002: BLOQUEAR EL ACCESO DIRECTO A LAS TABLAS
-- ---------------------------------------------------------------------
-- Supabase crea sola una API pública para cada tabla. Si no se bloquea,
-- cualquiera que tenga la "anon key" del proyecto podría leer pacientes.
--
-- Activar "Row Level Security" (RLS) SIN crear ninguna regla bloquea esa
-- API por completo. Nuestro servidor no se ve afectado, porque se conecta
-- como dueño de las tablas, y el dueño no está alcanzado por RLS.
--
-- Resultado: a los datos SOLO se llega a través de nuestro servidor,
-- que es el que controla quién puede ver qué.
--
-- Es SQL estándar de PostgreSQL: en otra base también funciona (y no
-- molesta aunque no tenga una API automática).
-- =====================================================================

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
