-- =====================================================================
-- MIGRACIÓN 001: CREAR LAS TABLAS DEL SISTEMA
-- ---------------------------------------------------------------------
-- SQL estándar de PostgreSQL. Funciona igual en Supabase, en un
-- PostgreSQL propio o en cualquier proveedor (AWS RDS, Neon, etc.).
-- Por eso NO usamos funciones exclusivas de Supabase: para mudar la base
-- alcanza con ejecutar estos mismos archivos en el servidor nuevo.
--
-- Cómo se ejecuta: desde la carpeta "servidor", con  npm run migrar
-- (aplica en orden las migraciones que todavía no se aplicaron).
--
-- REGLA: una migración ya aplicada NO se modifica. Si hace falta un
-- cambio (agregar una columna, una tabla...), se crea un archivo nuevo:
-- 002_..., 003_..., etc.
-- =====================================================================


-- ---------------------------------------------------------------------
-- TABLAS DE REFERENCIA (listas que se eligen en los formularios)
-- ---------------------------------------------------------------------

CREATE TABLE localidades (
  id             SERIAL PRIMARY KEY,
  nombre         VARCHAR(100) NOT NULL,
  provincia      VARCHAR(100) NOT NULL,
  codigo_postal  VARCHAR(10),
  UNIQUE (nombre, provincia)
);

CREATE TABLE obras_sociales (
  id      SERIAL PRIMARY KEY,
  nombre  VARCHAR(150) NOT NULL UNIQUE,
  activa  BOOLEAN NOT NULL DEFAULT TRUE   -- las que ya no se atienden se desactivan, no se borran
);

CREATE TABLE especialidades (
  id      SERIAL PRIMARY KEY,
  nombre  VARCHAR(100) NOT NULL UNIQUE
);


-- ---------------------------------------------------------------------
-- USUARIOS: quiénes pueden entrar al panel de administración
-- ---------------------------------------------------------------------
-- Roles:
--   admin       ve y modifica todo
--   medico      ve su agenda, sus pacientes y registra las consultas
--   secretaria  gestiona turnos y pacientes, SIN ver datos clínicos
-- La contraseña NUNCA se guarda: se guarda un "hash" (bcrypt) que
-- permite comprobarla pero no recuperarla.
CREATE TABLE usuarios (
  id          SERIAL PRIMARY KEY,
  correo      VARCHAR(150) NOT NULL UNIQUE,
  clave_hash  VARCHAR(100) NOT NULL,
  rol         VARCHAR(20)  NOT NULL CHECK (rol IN ('admin', 'medico', 'secretaria')),
  activo      BOOLEAN      NOT NULL DEFAULT TRUE,
  creado_en   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);


-- ---------------------------------------------------------------------
-- PERSONAL
-- ---------------------------------------------------------------------

CREATE TABLE medicos (
  id                  SERIAL PRIMARY KEY,
  -- Identificador que usa la página web en sus enlaces
  -- (ej: especialidadesturnos.html?medico=gaston-palacio). Sin espacios ni acentos.
  codigo              VARCHAR(60)  NOT NULL UNIQUE,
  titulo              VARCHAR(10)  NOT NULL DEFAULT 'Dr.',   -- Dr., Dra., Lic.
  nombre              VARCHAR(100) NOT NULL,
  apellido            VARCHAR(100) NOT NULL,
  dni                 VARCHAR(15)  UNIQUE,
  matricula           VARCHAR(30),
  telefono            VARCHAR(30),
  correo              VARCHAR(150),
  foto                VARCHAR(255),                -- ruta de la imagen en la página pública
  nota_publica        VARCHAR(255),                -- ej: "Todas las obras sociales"
  indicaciones        TEXT,                        -- lo que se le muestra al paciente al sacar turno
  duracion_turno_min  INTEGER NOT NULL DEFAULT 30 CHECK (duracion_turno_min BETWEEN 5 AND 240),
  turnos_online       BOOLEAN NOT NULL DEFAULT TRUE, -- si aparece en la página para sacar turno
  activo              BOOLEAN NOT NULL DEFAULT TRUE,
  usuario_id          INTEGER UNIQUE REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Un médico puede tener varias especialidades, y una especialidad varios médicos
CREATE TABLE medico_especialidad (
  medico_id        INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  especialidad_id  INTEGER NOT NULL REFERENCES especialidades(id) ON DELETE CASCADE,
  PRIMARY KEY (medico_id, especialidad_id)
);

-- Días y horas en que atiende cada médico. De acá salen los CUPOS de turnos.
-- Puede haber dos franjas el mismo día (ej: martes 08:00-12:00 y 16:00-20:00).
CREATE TABLE horarios_medico (
  id           SERIAL PRIMARY KEY,
  medico_id    INTEGER  NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  dia_semana   SMALLINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),  -- 0=domingo, 1=lunes ... 6=sábado
  hora_inicio  TIME     NOT NULL,
  hora_fin     TIME     NOT NULL,
  CHECK (hora_fin > hora_inicio)
);

-- Vacaciones, licencias o días en que el médico no atiende.
-- Durante estas fechas no se ofrecen cupos.
CREATE TABLE ausencias_medico (
  id           SERIAL PRIMARY KEY,
  medico_id    INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  fecha_desde  DATE    NOT NULL,
  fecha_hasta  DATE    NOT NULL,
  motivo       VARCHAR(200),
  CHECK (fecha_hasta >= fecha_desde)
);

-- Secretarias, personal de limpieza, etc.
-- Solo quienes usan el sistema tienen un usuario (usuario_id).
CREATE TABLE empleados (
  id             SERIAL PRIMARY KEY,
  nombre         VARCHAR(100) NOT NULL,
  apellido       VARCHAR(100) NOT NULL,
  dni            VARCHAR(15)  UNIQUE,
  puesto         VARCHAR(60)  NOT NULL,       -- Secretaria, Limpieza, Mantenimiento...
  telefono       VARCHAR(30),
  correo         VARCHAR(150),
  fecha_ingreso  DATE,
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  usuario_id     INTEGER UNIQUE REFERENCES usuarios(id) ON DELETE SET NULL
);


-- ---------------------------------------------------------------------
-- PACIENTES
-- ---------------------------------------------------------------------

CREATE TABLE pacientes (
  id                SERIAL PRIMARY KEY,
  dni               VARCHAR(15)  NOT NULL UNIQUE,
  nombre            VARCHAR(100) NOT NULL,
  apellido          VARCHAR(100) NOT NULL,
  fecha_nacimiento  DATE,
  sexo              VARCHAR(10)  CHECK (sexo IN ('F', 'M', 'X')),
  telefono          VARCHAR(30),
  correo            VARCHAR(150),
  direccion         VARCHAR(200),
  localidad_id      INTEGER REFERENCES localidades(id),
  obra_social_id    INTEGER REFERENCES obras_sociales(id),
  numero_afiliado   VARCHAR(50),
  creado_en         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Antecedentes clínicos (alergias, enfermedades crónicas, cirugías...).
-- Junto con las consultas forman el HISTORIAL del paciente.
-- Dato clínico: la secretaría no lo ve.
CREATE TABLE antecedentes (
  id           SERIAL PRIMARY KEY,
  paciente_id  INTEGER NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
  tipo         VARCHAR(20) NOT NULL CHECK (tipo IN ('alergia', 'enfermedad', 'cirugia', 'medicacion', 'otro')),
  descripcion  TEXT NOT NULL,
  creado_por   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ---------------------------------------------------------------------
-- TURNOS Y CONSULTAS
-- ---------------------------------------------------------------------

-- Un TURNO es la reserva de un cupo (fecha y hora con un médico).
-- Estados, en el orden en que avanza el día:
--   pendiente   reservado, el paciente todavía no llegó
--   en_espera   llegó y está en la sala de espera (lo marca secretaría)
--   atendiendo  el médico lo llamó y lo está atendiendo
--   atendido    terminó la consulta
--   ausente     no vino
--   cancelado   se canceló (libera el cupo)
CREATE TABLE turnos (
  id               SERIAL PRIMARY KEY,
  paciente_id      INTEGER NOT NULL REFERENCES pacientes(id),
  medico_id        INTEGER NOT NULL REFERENCES medicos(id),
  especialidad_id  INTEGER REFERENCES especialidades(id),
  fecha            DATE    NOT NULL,
  hora             TIME    NOT NULL,
  estado           VARCHAR(20) NOT NULL DEFAULT 'pendiente'
                   CHECK (estado IN ('pendiente', 'en_espera', 'atendiendo', 'atendido', 'ausente', 'cancelado')),
  origen           VARCHAR(10) NOT NULL DEFAULT 'panel' CHECK (origen IN ('web', 'panel')),
  creado_por       INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,  -- NULL = lo sacó el paciente por la web
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PROTECCIÓN DE CUPOS: la base de datos rechaza dos turnos activos del mismo
-- médico a la misma fecha y hora, aunque dos pacientes reserven en el mismo
-- segundo. Los turnos cancelados no cuentan (liberan el cupo).
CREATE UNIQUE INDEX turnos_cupo_unico
  ON turnos (medico_id, fecha, hora)
  WHERE estado <> 'cancelado';

CREATE INDEX turnos_por_fecha    ON turnos (fecha, hora);
CREATE INDEX turnos_por_paciente ON turnos (paciente_id);

-- Una CONSULTA es lo que el médico registra al atender (dato clínico).
CREATE TABLE consultas (
  id            SERIAL PRIMARY KEY,
  turno_id      INTEGER UNIQUE REFERENCES turnos(id) ON DELETE SET NULL,
  paciente_id   INTEGER NOT NULL REFERENCES pacientes(id),
  medico_id     INTEGER NOT NULL REFERENCES medicos(id),
  fecha         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  motivo        TEXT,
  diagnostico   TEXT,
  indicaciones  TEXT,
  notas         TEXT
);

CREATE INDEX consultas_por_paciente ON consultas (paciente_id, fecha DESC);


-- ---------------------------------------------------------------------
-- REGISTRO DE ACTIVIDAD: quién hizo qué y cuándo
-- ---------------------------------------------------------------------
-- Con datos médicos es importante poder saber quién modificó cada cosa.
CREATE TABLE registro_actividad (
  id           BIGSERIAL PRIMARY KEY,
  usuario_id   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,  -- NULL = la página pública
  accion       VARCHAR(20) NOT NULL,     -- crear, modificar, eliminar, ingresar
  tabla        VARCHAR(50) NOT NULL,
  registro_id  INTEGER,
  detalle      TEXT,
  fecha        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX registro_por_fecha ON registro_actividad (fecha DESC);
