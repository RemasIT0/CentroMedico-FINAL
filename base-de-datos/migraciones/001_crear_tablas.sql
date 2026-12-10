-- 001: crea todas las tablas. Es PostgreSQL común, anda en Supabase o en cualquier otro.
-- Se corre con npm run migrar. Una migración ya aplicada no se toca: los cambios van en un archivo nuevo.


-- Listas (las que se eligen en los formularios)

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
  activa  BOOLEAN NOT NULL DEFAULT TRUE   -- se desactivan, no se borran
);

CREATE TABLE especialidades (
  id      SERIAL PRIMARY KEY,
  nombre  VARCHAR(100) NOT NULL UNIQUE
);


-- Usuarios del panel. Roles: admin, medico, secretaria (esta no ve datos clínicos)
-- La contraseña no se guarda, se guarda su hash (bcrypt)
CREATE TABLE usuarios (
  id          SERIAL PRIMARY KEY,
  correo      VARCHAR(150) NOT NULL UNIQUE,
  clave_hash  VARCHAR(100) NOT NULL,
  rol         VARCHAR(20)  NOT NULL CHECK (rol IN ('admin', 'medico', 'secretaria')),
  activo      BOOLEAN      NOT NULL DEFAULT TRUE,
  creado_en   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);


-- Personal

CREATE TABLE medicos (
  id                  SERIAL PRIMARY KEY,
  -- código para los links de la web, ej: gaston-palacio
  codigo              VARCHAR(60)  NOT NULL UNIQUE,
  titulo              VARCHAR(10)  NOT NULL DEFAULT 'Dr.',   -- Dr., Dra., Lic.
  nombre              VARCHAR(100) NOT NULL,
  apellido            VARCHAR(100) NOT NULL,
  dni                 VARCHAR(15)  UNIQUE,
  matricula           VARCHAR(30),
  telefono            VARCHAR(30),
  correo              VARCHAR(150),
  foto                VARCHAR(255),
  nota_publica        VARCHAR(255),                -- ej: "Todas las obras sociales"
  indicaciones        TEXT,                        -- se le muestran al paciente
  duracion_turno_min  INTEGER NOT NULL DEFAULT 30 CHECK (duracion_turno_min BETWEEN 5 AND 240),
  turnos_online       BOOLEAN NOT NULL DEFAULT TRUE, -- si aparece en la web
  activo              BOOLEAN NOT NULL DEFAULT TRUE,
  usuario_id          INTEGER UNIQUE REFERENCES usuarios(id) ON DELETE SET NULL
);

-- médico <-> especialidad (muchos a muchos)
CREATE TABLE medico_especialidad (
  medico_id        INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  especialidad_id  INTEGER NOT NULL REFERENCES especialidades(id) ON DELETE CASCADE,
  PRIMARY KEY (medico_id, especialidad_id)
);

-- Horarios de atención (de acá salen los cupos). Puede haber dos franjas el mismo día.
CREATE TABLE horarios_medico (
  id           SERIAL PRIMARY KEY,
  medico_id    INTEGER  NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  dia_semana   SMALLINT NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),  -- 0 = domingo
  hora_inicio  TIME     NOT NULL,
  hora_fin     TIME     NOT NULL,
  CHECK (hora_fin > hora_inicio)
);

-- Vacaciones o licencias (esos días no hay cupos)
CREATE TABLE ausencias_medico (
  id           SERIAL PRIMARY KEY,
  medico_id    INTEGER NOT NULL REFERENCES medicos(id) ON DELETE CASCADE,
  fecha_desde  DATE    NOT NULL,
  fecha_hasta  DATE    NOT NULL,
  motivo       VARCHAR(200),
  CHECK (fecha_hasta >= fecha_desde)
);

-- Empleados (solo los que usan el sistema tienen usuario)
CREATE TABLE empleados (
  id             SERIAL PRIMARY KEY,
  nombre         VARCHAR(100) NOT NULL,
  apellido       VARCHAR(100) NOT NULL,
  dni            VARCHAR(15)  UNIQUE,
  puesto         VARCHAR(60)  NOT NULL,       -- secretaria, limpieza...
  telefono       VARCHAR(30),
  correo         VARCHAR(150),
  fecha_ingreso  DATE,
  activo         BOOLEAN NOT NULL DEFAULT TRUE,
  usuario_id     INTEGER UNIQUE REFERENCES usuarios(id) ON DELETE SET NULL
);


-- Pacientes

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

-- Antecedentes (alergias, cirugías...). Es dato clínico, la secretaria no lo ve.
CREATE TABLE antecedentes (
  id           SERIAL PRIMARY KEY,
  paciente_id  INTEGER NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
  tipo         VARCHAR(20) NOT NULL CHECK (tipo IN ('alergia', 'enfermedad', 'cirugia', 'medicacion', 'otro')),
  descripcion  TEXT NOT NULL,
  creado_por   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  creado_en    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- Turnos y consultas

-- Turno = reserva de un cupo.
-- Estados: pendiente -> en_espera -> atendiendo -> atendido (o ausente / cancelado)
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
  creado_por       INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,  -- NULL = sacado por la web
  creado_en        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- No deja dos turnos del mismo médico a la misma hora (los cancelados no cuentan)
CREATE UNIQUE INDEX turnos_cupo_unico
  ON turnos (medico_id, fecha, hora)
  WHERE estado <> 'cancelado';

CREATE INDEX turnos_por_fecha    ON turnos (fecha, hora);
CREATE INDEX turnos_por_paciente ON turnos (paciente_id);

-- Consulta = lo que anota el médico (dato clínico)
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


-- Registro de actividad: quién hizo qué y cuándo
CREATE TABLE registro_actividad (
  id           BIGSERIAL PRIMARY KEY,
  usuario_id   INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,  -- NULL = la web
  accion       VARCHAR(20) NOT NULL,     -- crear, modificar, eliminar...
  tabla        VARCHAR(50) NOT NULL,
  registro_id  INTEGER,
  detalle      TEXT,
  fecha        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX registro_por_fecha ON registro_actividad (fecha DESC);
