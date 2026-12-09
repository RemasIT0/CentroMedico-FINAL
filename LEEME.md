# Centro Médico Palacio — Sistema completo

Página web pública (los pacientes sacan turno) + panel de administración
(recepción, médicos y administración) + servidor + base de datos.

## Qué hay en cada carpeta

| Carpeta | Qué es |
|---|---|
| `pagina-publica/` | La página web del centro (React). Inicio y asistente para sacar turnos. |
| `panel-administracion/` | El sistema interno (React). Agenda del médico, turnos del día, pacientes, médicos, etc. |
| `servidor/` | El backend (Node + Express). **Es lo único que habla con la base de datos** y decide quién puede ver qué. |
| `documentacion/` | Diagrama de la base de datos y explicación de cómo se conecta todo con Supabase (`CONEXION-CON-SUPABASE.md`). |
| `base-de-datos/migraciones/` | Archivos SQL que crean las tablas, en orden (001, 002...). |
| `base-de-datos/datos-iniciales/` | Especialidades, localidades, obras sociales y médicos con sus horarios. |

```
   Paciente (navegador)          Recepción / Médico (navegador)
          │                                 │
   pagina-publica                 panel-administracion
          │   /api/publico/...              │   /api/...  (con sesión)
          └──────────────┬──────────────────┘
                     servidor  ← controla permisos y cupos
                         │
                PostgreSQL (hoy Supabase)
```

## TypeScript

Las tres partes están escritas en **TypeScript** (`.ts` y `.tsx`): es JavaScript con tipos. Los tipos avisan antes de ejecutar si, por ejemplo, se escribe `turno.medicoId` en vez de `turno.medico_id`.

- **Servidor**: Node 22 ejecuta los `.ts` directamente (no hay paso de compilación). Los tipos de los datos de la base están en `servidor/tipos.ts`.
- **Panel y página pública**: Vite compila los `.ts`/`.tsx`. Los tipos de lo que manda el servidor están en `panel-administracion/src/tipos.ts` y `pagina-publica/src/api/turnos.ts`.
- En cada carpeta, `npm run revisar-tipos` revisa los tipos sin ejecutar nada. `npm run build` también los revisa antes de compilar.

## Archivos importantes para entender el sistema

**Conexión con la base de datos**
- `servidor/conexion-bd.ts`: el único lugar donde se abre la conexión.
- `servidor/consultas-bd/`: todas las consultas SQL, un archivo por tema (pacientes, turnos, médicos...).
- `servidor/.env`: la dirección de la base y la clave secreta. No se comparte.

**Reglas del negocio**
- `servidor/logica/cupos.ts`: cómo se calculan los cupos de turnos a partir de los horarios del médico.
- `servidor/seguridad/sesion.ts`: inicio de sesión y permisos por rol.
- `servidor/rutas/`: qué direcciones existen y quién puede usar cada una.
  - `publico.ts`: lo que usa la página web, sin sesión.
  - `turnos.ts`: incluye los estados del turno y el registro de la consulta.
  - `pacientes.ts`: incluye quién ve el historial clínico.

**Cómo se conectan las páginas con el servidor**
- `pagina-publica/src/api/turnos.ts`: lo que usa la página pública.
- `panel-administracion/src/servicios/api.ts`: lo que usa el panel.

## Roles

| Rol | Qué puede hacer |
|---|---|
| **admin** | Todo: médicos, horarios, empleados, obras sociales, usuarios, historial clínico. |
| **medico** | Su agenda (quién atiende ahora y quién sigue), sus pacientes y su historial, registrar consultas. |
| **secretaria** | Dar turnos, marcar llegadas, cargar pacientes y ausencias de médicos. Con los médicos que no usan el panel, hacer pasar y marcar la salida. **No ve datos clínicos.** |

El admin puede **bloquear el acceso** de cualquier usuario que no sea administrador (Usuarios → "Bloquear acceso"). El usuario no se borra y se le puede devolver el acceso; si estaba usando el panel, queda afuera en el acto.

## Cómo funcionan los cupos y los turnos

1. En el panel (Médicos → ficha), el admin carga los **horarios** de cada médico y la **duración del turno**.
2. Con eso el servidor arma los **cupos**. Por ejemplo, de 16:00 a 18:00 con turnos de 30 minutos da 16:00, 16:30, 17:00 y 17:30.
3. A los cupos se les restan las **ausencias** (vacaciones), los que **ya pasaron** y los **ya reservados**.
4. La página pública y la recepción solo pueden reservar cupos libres. Si dos personas reservan el mismo cupo al mismo tiempo, la base de datos acepta solo una (índice `turnos_cupo_unico`).
5. Estados del turno a lo largo del día: **pendiente → en espera** (lo marca recepción cuando el paciente llega) **→ atendiendo** (el médico lo llama) **→ atendido** (el médico registra la consulta). También puede quedar en **no vino** o **anulado**; un turno anulado libera el cupo.
6. Al **dar o reprogramar un turno**, el panel muestra directamente los **días que tienen cupos libres** (próximos 60 días) y cuántos quedan en cada uno; al tocar un día aparecen sus horarios.
7. En **Turnos**, una **tira de dos semanas** muestra cuántos turnos hay cada día (y si alguno hay que reprogramar). Si el día elegido está vacío, un botón lleva al próximo día con turnos.
8. **Cuando una consulta dura más o menos que el turno:** se anota la hora real de cada paso (llegó, lo llamaron, terminó). Con eso, hoy, recepción y el médico ven quién está en consulta y hace cuánto, si se va **atrasado** y a qué hora aproximada se atendería cada paciente que espera. Si el médico termina antes y el siguiente ya llegó, puede llamarlo antes de su hora. Los cupos no cambian solos: en la ficha del médico se ve cuánto duran **de verdad** sus consultas (últimos 60 días) y, si suele pasarse o terminar antes, se sugiere ajustar la duración del turno.
9. **Médicos que no usan el panel ("lo maneja recepción"):** si un médico prefiere que recepción le haga pasar a los pacientes, el admin marca en su ficha **"No usa el panel"** (columna `medicos.maneja_recepcion`). Para un día suelto, en **Turnos** la secretaria activa **"Hoy lo maneja recepción"** en la fila del médico; vale solo ese día (tabla `manejo_del_dia`) y al día siguiente vuelve a lo habitual. Esos días la secretaria ve **Hacer pasar** (→ atendiendo) y **Ya salió** (→ atendido), así el tablero y el atraso siguen funcionando. El médico puede usar el panel igual cualquier día. Cada turno guarda quién lo manejó (`turnos.manejado_por`: `medico` o `recepcion`); en la historia del paciente, un turno atendido sin consulta cargada figura como **registro en papel**.

---

## Puesta en marcha (primera vez)

Hace falta tener instalado **Node.js 22.18** o más nuevo (desde esa versión Node ejecuta TypeScript sin instalar nada más).

### 1. Crear la base de datos en Supabase

1. Entrar a https://supabase.com y crear una cuenta.
2. Crear un proyecto con **New project**:
   - Nombre: `centro-medico-palacio`.
   - **Database Password**: inventar una contraseña larga y guardarla bien, porque se usa en el paso 3.
   - Región: **South America (São Paulo)**, que es la más cercana.
3. Cuando el proyecto esté listo, tocar el botón **Connect** (arriba) y elegir **Session pooler**. Copiar la dirección que aparece, que tiene esta forma:
   `postgresql://postgres.xxxx:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`

### 2. Instalar todo

En una terminal, desde la carpeta `FINAL DDS`:

```
cd servidor             && npm install && cd ..
cd panel-administracion && npm install && cd ..
cd pagina-publica       && npm install && cd ..
```

### 3. Configurar el servidor

1. En `servidor/`, copiar `.env.ejemplo` con el nombre `.env`.
2. Abrir `.env` y completar:
   - `URL_BASE_DE_DATOS`: la dirección del paso 1, con `[YOUR-PASSWORD]` reemplazado por la contraseña de la base.
   - `SECRETO_SESION`: un texto largo al azar. Para generar uno:
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

### 4. Crear las tablas, cargar los datos y crear el primer administrador

Desde la carpeta `servidor`:

```
npm run migrar
npm run cargar-datos-iniciales
npm run crear-usuario -- tu-correo@ejemplo.com UnaClaveSegura123 admin
```

Con eso se crea el primer administrador. Entra al panel con su **nombre de usuario** (lo que está antes de la @ del correo, por ejemplo `tu-correo`) o con el correo completo.

**Opcional, para mostrar el sistema:** `npm run cargar-historias-de-ejemplo` les carga a los 24 pacientes de ejemplo alergias, antecedentes, consultas con distintos médicos y turnos próximos (todo ficticio, con fechas calculadas desde el día en que se corre). Se puede correr de nuevo sin duplicar nada, y `npm run cargar-historias-de-ejemplo -- --borrar` lo quita.

Al resto del personal se le da acceso desde el panel: en **Empleados** (o en la ficha de cada **Médico**) aparece quién no tiene usuario, con el botón **Darle acceso**. El nombre de usuario se sugiere solo (por ejemplo, "Laura Díaz" → `ldiaz`) y el correo es opcional.

### 5. Arrancar (modo desarrollo)

Abrir tres terminales:

| Terminal | Comando | Abre en |
|---|---|---|
| 1 | `cd servidor` y luego `npm run dev` | http://localhost:3000 |
| 2 | `cd panel-administracion` y luego `npm run dev` | http://localhost:5174/administracion/ |
| 3 | `cd pagina-publica` y luego `npm run dev` | http://localhost:5173 |

Entrar al panel con el usuario del paso 4. Desde **Usuarios** se crean los demás:

- **Médico**: vincularlo a su ficha de médico, así ve su agenda.
- **Secretaría**: conviene vincularla a su ficha de empleado.

### 6. Publicar (producción)

```
cd pagina-publica       && npm run build && cd ..
cd panel-administracion && npm run build && cd ..
cd servidor             && npm start
```

El servidor sirve todo junto:

- La página pública en `/`.
- El panel en `/administracion`.
- La API en `/api`.

En el hosting hay que cargar las mismas variables del `.env` y además `NODE_ENV=production`.

---

## Cambiar de base de datos (cuando Supabase quede chico)

El sistema usa **PostgreSQL estándar**, sin funciones propias de Supabase, así que se puede mudar a cualquier PostgreSQL: un servidor propio, AWS RDS, Neon, etc.

1. Crear la base PostgreSQL nueva.
2. Pasar los datos con las herramientas de PostgreSQL:
   - `pg_dump` sobre la base de Supabase.
   - `psql` o `pg_restore` sobre la base nueva.
3. Cambiar `URL_BASE_DE_DATOS` en `servidor/.env`. Si la base está en la misma PC y sin cifrado, poner `BD_SSL=no`.
4. Ejecutar `npm run migrar`. No repite nada: solo aplica las migraciones que falten.

No hay que tocar ningún archivo de código.

### Agregar una tabla o columna más adelante

Crear un archivo nuevo en `base-de-datos/migraciones/`, por ejemplo `004_agregar_algo.sql`, y ejecutar `npm run migrar`.

**Nunca modificar una migración que ya se aplicó.**

---

## Pendientes conocidos

- **Feriados**: están en la tabla `feriados` (migración 003, con los nacionales de 2026 y 2027). Los carga el administrador en el panel, sección **Feriados**. Cada año hay que agregar los del año siguiente y revisar los trasladables con el calendario oficial.
- **Staff de la página de inicio**: las tarjetas de la página de inicio siguen escritas a mano en `pagina-publica/src/datos/medicos.ts` (STAFF). El asistente de turnos, en cambio, ya toma los médicos de la base.
- **Fotos de médicos**: en la base se guarda la ruta de la foto (`img/apellido.jpeg`). El archivo de la foto hay que ponerlo en `pagina-publica/public/img/`.
