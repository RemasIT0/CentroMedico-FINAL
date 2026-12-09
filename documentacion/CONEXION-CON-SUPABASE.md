# Cómo se conecta el sistema con Supabase

Este documento explica cómo se comunican las tres partes del sistema del Centro Médico Palacio:

- **el frontend**: la página pública y el panel de administración, que corren en el navegador;
- **el backend**: el servidor, en la carpeta `servidor/`;
- **la base de datos**: PostgreSQL alojado en Supabase.

![Cómo se conecta el sistema con Supabase](diagrama-conexion.png)

> La idea central: **el navegador nunca habla directo con la base de datos.** Todo pedido pasa por el servidor, que verifica quién lo hace, si tiene permiso y si los datos son válidos. Recién después consulta a Supabase.

---

## 1. Las tres partes

| Parte | Carpeta | Tecnología | Qué hace |
|---|---|---|---|
| Página pública | `pagina-publica/` | React + Vite + Tailwind | Los pacientes ven los médicos y sacan turno con su DNI. |
| Panel | `panel-administracion/` | React + Vite | Admin, médicos y secretaría manejan turnos, pacientes, historias clínicas… |
| Servidor | `servidor/` | Node.js + Express | Recibe los pedidos, controla permisos y reglas, y habla con la base. |
| Base de datos | `base-de-datos/` (los SQL) | PostgreSQL en Supabase | Guarda todo. Sus tablas están en `diagrama-base-de-datos.png`. |

---

## 2. Del servidor a Supabase

### 2.1. La dirección de la base (archivo `.env`)

El servidor necesita saber **dónde está la base** y **con qué contraseña entrar**. Eso está en `servidor/.env`, un archivo privado que **no se sube a GitHub** (está en `.gitignore`). Hay un modelo en `servidor/.env.ejemplo`:

```ini
# En Supabase: botón "Connect" (arriba) > "Session pooler" > copiar la URI
# y reemplazar [YOUR-PASSWORD] por la contraseña de la base.
URL_BASE_DE_DATOS=postgresql://postgres.xxxxx:[CONTRASEÑA]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres

# Conexión cifrada. "si" para Supabase.
BD_SSL=si

# Clave para firmar las sesiones del panel (texto largo al azar).
SECRETO_SESION=...
```

**De dónde sale la dirección en Supabase:**

1. Entrar al proyecto en supabase.com.
2. Tocar el botón **Connect**, arriba.
3. Elegir **Session pooler** y copiar la URI.
4. Reemplazar `[YOUR-PASSWORD]` por la contraseña de la base (la que se eligió al crear el proyecto).

> Se usa el **Session pooler** porque funciona en cualquier red (IPv4). Supabase lo recomienda para servidores como el nuestro.

### 2.2. El archivo que abre la conexión: `servidor/conexion-bd.ts`

Es el **único** lugar del proyecto que se conecta con la base. Usa la librería `pg`, el cliente oficial de PostgreSQL para Node.js:

```ts
import pg from 'pg';

const pool = new pg.Pool({
  connectionString: process.env.URL_BASE_DE_DATOS,   // la dirección del .env
  ssl: { rejectUnauthorized: false },                // conexión cifrada (Supabase la exige)
  max: 10,                                           // hasta 10 conexiones abiertas a la vez
});
```

Un **pool** es un grupo de conexiones que quedan abiertas y se reutilizan. Así no hay que conectarse de nuevo con cada pedido, lo que sería lento.

El resto del servidor nunca toca el pool directamente: usa las funciones que exporta este archivo. Con TypeScript se puede indicar la forma de la fila, por ejemplo `consultarUno<Turno>('SELECT * FROM turnos WHERE id = $1', [id])`.

| Función | Para qué | Ejemplo |
|---|---|---|
| `consultar(sql, valores)` | Devuelve una lista de filas. | Todos los turnos de un día. |
| `consultarUno(sql, valores)` | Devuelve la primera fila, o `null`. | Un paciente por DNI. |
| `insertar(sql, valores)` | Devuelve la fila que crea un `INSERT … RETURNING`. | Un turno nuevo con su `id`. |
| `enTransaccion(async (bd) => …)` | Varias operaciones que se guardan **todas o ninguna**. | Guardar la consulta y marcar el turno como atendido. |

Además, en el mismo archivo:
- Las fechas (`DATE`) llegan como texto `"2026-12-10"` y las horas (`TIME`) como `"16:00"`, para evitar corrimientos por zona horaria.

### 2.3. Las consultas SQL: `servidor/consultas-bd/`

Hay un archivo por tema: `pacientes.ts`, `turnos.ts`, `medicos.ts`, `feriados.ts`…

**Regla de seguridad:** los valores nunca se pegan dentro del texto SQL. Van aparte, como `$1`, `$2`, y así nadie puede "inyectar" SQL desde un formulario.

```ts
// BIEN: el DNI va aparte
consultar('SELECT * FROM pacientes WHERE dni = $1', [dni]);

// MAL (nunca se hace así): el DNI pegado en el texto
consultar(`SELECT * FROM pacientes WHERE dni = '${dni}'`);
```

### 2.4. Crear las tablas: las migraciones

Las tablas no se crean a mano en Supabase: se crean con los archivos de `base-de-datos/migraciones/`.

| Archivo | Qué hace |
|---|---|
| `001_crear_tablas.sql` | Crea todas las tablas, sus relaciones y reglas. |
| `002_bloquear_acceso_directo.sql` | Activa Row Level Security (ver punto 5). |
| `003_feriados.sql` | Agrega la tabla de feriados. |
| `004_nombre_de_usuario.sql` | Permite entrar con nombre de usuario. |
| `005_tiempos_de_atencion.sql` | Guarda la hora real en que el paciente llegó, lo llamaron y terminó la consulta (para calcular atrasos). |

Para aplicarlas:

```bash
cd servidor
npm run migrar
```

El comando aplica solo las que faltan y las anota en la tabla `migraciones_aplicadas`. Correrlo dos veces no rompe nada.

Los datos iniciales están en `base-de-datos/datos-iniciales/`: especialidades, localidades, obras sociales, médicos con sus horarios y 24 pacientes de ejemplo. Se pueden pegar en el **SQL Editor** de Supabase.

---

## 3. Del navegador al servidor

### 3.1. El panel: `panel-administracion/src/servicios/api.ts`

Es el único archivo del panel que habla con el servidor. Las pantallas lo usan así:

```ts
const pacientes = await api.get('/pacientes?buscar=perez');
await api.post('/turnos', { paciente_id: 3, medico_id: 1, fecha: '2026-12-10', hora: '16:00' });
await api.patch('/turnos/8/estado', { estado: 'en_espera' });
```

Por dentro usa `fetch` contra `/api/...`, mandando y recibiendo **JSON**. Si el servidor responde con un error, `api.ts` lanza un `Error` con el mensaje en español que mandó el servidor, listo para mostrarlo en pantalla. Por ejemplo: *"Ese horario no está disponible. Elegí otro."*

### 3.2. La página pública: `pagina-publica/src/api/turnos.ts`

Funciona igual, pero solo usa las direcciones públicas, que empiezan con `/api/publico/`. No requieren usuario:

| Dirección | Qué hace |
|---|---|
| `GET /api/publico/medicos` | Médicos, especialidades y horarios. |
| `GET /api/publico/pacientes/:dni` | Confirma que el DNI está registrado (devuelve solo nombre y apellido). |
| `GET /api/publico/feriados` | Días sin atención. |
| `POST /api/publico/turnos` | Reserva un turno. Se aceptan hasta 10 intentos por minuto, como protección contra abuso. |

### 3.3. ¿Cómo sabe el navegador dónde está el servidor?

Las direcciones son **relativas** (`/api/...`), así que funcionan igual en la PC y publicado.

- **En desarrollo** (`npm run dev`) hay tres programas:
  - página pública en `localhost:5175`;
  - panel en `localhost:5174`;
  - servidor en `localhost:3000`.

  Vite reenvía todo lo que empieza con `/api` al servidor. Está configurado en cada `vite.config.ts`:

  ```ts
  server: { proxy: { '/api': 'http://localhost:3000' } }
  ```

- **Publicado:** un solo servidor entrega todo:

  | Dirección | Qué entrega |
  |---|---|
  | `/` | La página pública (`pagina-publica/dist`). |
  | `/administracion` | El panel (`panel-administracion/dist`). |
  | `/api` | Los datos. |

---

## 4. El recorrido completo de un pedido

Ejemplo: **la secretaria da un turno** desde el panel.

1. **Pantalla** (`componentes/DarTurno.tsx`): la secretaria elige paciente, médico, día y hora y toca *Confirmar*. El panel ejecuta:
   ```ts
   await api.post('/turnos', { paciente_id: 3, medico_id: 1, fecha: '2026-12-10', hora: '16:00' });
   ```
2. **Viaje:** el navegador manda `POST /api/turnos` con esos datos en JSON. La **cookie de sesión** viaja sola.
3. **Entrada** (`servidor/servidor.ts`): Express ve que la dirección empieza con `/api/turnos` y la manda a `rutas/turnos.ts`. Antes pasa por `requiereSesion`.
4. **¿Quién es?** (`seguridad/sesion.ts`): lee la cookie, verifica la firma y busca al usuario.
   - Sin sesión, responde **401**.
   - Si es médico (no puede dar turnos), responde **403**.
5. **¿Se puede?** (`rutas/turnos.ts` y `logica/cupos.ts`): valida los datos y aplica las reglas:
   - el médico existe y está activo;
   - el paciente no tiene otro turno con ese médico ese día;
   - el horario está dentro de su agenda, no es feriado, el médico no está ausente y el cupo está libre.
6. **SQL** (`consultas-bd/turnos.ts`):
   ```sql
   INSERT INTO turnos (paciente_id, medico_id, especialidad_id, fecha, hora, origen, creado_por)
   VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id
   ```
   Los valores van aparte: `[3, 1, …, '2026-12-10', '16:00', 'panel', id de la secretaria]`.
7. **Supabase** guarda la fila. Si justo en ese segundo otra persona tomó el mismo horario, el índice `turnos_cupo_unico` **rechaza** el segundo turno. Nunca quedan dos pacientes en el mismo cupo.
8. **Registro:** el servidor anota en `registro_actividad` que esa secretaria dio el turno.
9. **Respuesta:** el servidor responde **201** con el turno creado, en JSON. El panel muestra *"Listo"* y actualiza la lista.

Si algo falla en cualquier paso, la respuesta trae un mensaje claro y la pantalla lo muestra.

---

## 5. Seguridad: por qué nadie puede saltear al servidor

| Riesgo | Cómo se evita |
|---|---|
| Que alguien lea la base con la API automática de Supabase | Supabase crea una API pública para cada tabla. La migración `002` activa **Row Level Security** en todas las tablas sin crear reglas, y eso bloquea esa API por completo. Nuestro servidor no se ve afectado: se conecta como dueño de las tablas. |
| Que se filtre la contraseña de la base | Está solo en `servidor/.env`. No se sube a GitHub y nunca llega al navegador. |
| Que se lean las contraseñas de los usuarios | Se guardan cifradas con **bcrypt** (`clave_hash`). Ni el administrador puede verlas. |
| Que alguien robe la sesión | La cookie es **httpOnly**, así que JavaScript no puede leerla. Es **sameSite=strict**, así que no se envía desde otros sitios. Está **firmada** con `SECRETO_SESION` y vence a las 10 horas. |
| Que alguien saltee un permiso escondiendo o mostrando botones | Los permisos se controlan **en el servidor** (`permitir('admin', 'secretaria')`), no solo en la pantalla. |
| Inyección SQL | Los valores siempre van aparte (`$1, $2`). |
| Muchos intentos de contraseña | Se aceptan hasta 10 ingresos fallidos cada 15 minutos. |
| Dos reservas del mismo horario a la vez | Lo frena la base (`turnos_cupo_unico`), no solo el servidor. |

---

## 6. Cómo comprobar que la conexión funciona

1. Con el `.env` completo, arrancar el servidor:
   ```bash
   cd servidor
   npm run dev
   ```
   Si arranca sin errores y muestra en qué puerto escucha, la configuración está bien.
2. Abrir `http://localhost:3000/api/publico/medicos`. Si aparece la lista de médicos en JSON, **el servidor está leyendo Supabase**.
3. Entrar al panel, dar un turno y buscarlo en Supabase: **Table Editor → turnos**. Ahí aparece la fila nueva.

**Errores comunes:**

| Mensaje | Causa |
|---|---|
| `password authentication failed` | La contraseña de la URI está mal. Se puede cambiar en Supabase: *Project Settings → Database → Reset password*. |
| `ENOTFOUND` o `timeout` | La dirección está mal copiada, o la red no deja salir. Probar con la URI del **Session pooler**. |
| `self-signed certificate` o errores de SSL | Revisar que `BD_SSL=si`. |
| `relation "turnos" does not exist` | Falta crear las tablas: correr `npm run migrar`. |

---

## 7. ¿Y si algún día se deja Supabase?

Como el servidor usa **PostgreSQL estándar** (no las librerías propias de Supabase), cambiar de proveedor es sencillo:
1. Crear la base nueva.
2. Cambiar `URL_BASE_DE_DATOS` en el `.env`.
3. Correr `npm run migrar`.

No hay que tocar código.

---

**Archivos de esta carpeta:**

| Archivo | Qué es |
|---|---|
| `diagrama-base-de-datos.png` | Las 16 tablas con colores por área y sus relaciones. Su fuente editable es `diagrama-base-de-datos.html`. |
| `diagrama-conexion.png` | El recorrido navegador → servidor → Supabase. Su fuente editable es `diagrama-conexion.html`. |
| `CONEXION-CON-SUPABASE.md` | Este documento. |
