# Sabero Tasks

Next.js con TypeScript y PostgreSQL 17 local. Node.js **24.0.1** y pnpm **12.6.0** están fijados en el proyecto.

## Arranque

Copia `.env.example` a `.env` si todavía no existe. Las variables `DB_*` configuran la conexión de Next.js. Compose usa el nombre del servicio `db` y el puerto interno 5432 dentro de Docker. Desde el equipo, PostgreSQL queda en `127.0.0.1:55432`.

```sh
docker compose up --build -d
```

Abre [Sabero Tasks](http://127.0.0.1:3300/sign-in). El servicio `migrate` aplica las migraciones y carga los datos de prueba antes de iniciar la app. El volumen conserva los datos al detener los contenedores.

Para ejecutar solo la base en Docker y desarrollar Next.js en el equipo:

```sh
docker compose up -d db
docker compose run --rm migrate
pnpm install --frozen-lockfile
pnpm dev
```

Si tu instalación usa Compose como ejecutable independiente, sustituye `docker compose` por `docker-compose`.

## Cuentas de prueba

Contraseña compartida **`Sabero-test-local-2026!`**.

| Perfil | Correo |
| --- | --- |
| Super Admin | `qa-admin@example.test` |
| Scrum Master | `qa-scrum@example.test` |
| Developer | `qa-developer@example.test` |
| Usuario sin espacio | `qa-outsider@example.test` |

El Scrum Master y el Developer pertenecen a **Espacio de prueba**. Los datos ficticios se cargan una sola vez cuando `SEED_DEMO=true`. Usa esas cuentas únicamente en el entorno local.

## Acceso y datos

Next.js valida el correo y la contraseña contra PostgreSQL. La sesión usa una cookie HTTP-only y la base guarda el hash del token. Tiene un límite total de 8 horas y 30 minutos sin renovación. Las solicitudes protegidas renuevan la sesión como máximo una vez cada 15 minutos. El rol y la membresía se comprueban en el servidor y PostgreSQL aplica RLS y operaciones autorizadas con el rol de aplicación.

`/sign-in` es estática. Perfil, administración, invitaciones y tareas se renderizan por solicitud. El SQL versionado y las pruebas de permisos están en `database/migrations` y `database/tests`.

## Interfaz

Usa Geist Sans y la paleta de `src/app/globals.css` en todas las pantallas. El azul real identifica navegación y acciones principales, el azul marino da jerarquía al texto y el rojo queda para acentos de marca. Usa superficies blancas sobre fondo gris azulado, bordes suaves, botones con foco visible y estados con texto. Usa los componentes compartidos de `src/components/ui` para encabezados, formularios y modales.

Para crear una tarea, abre un espacio, entra en **Todas las tareas** y pulsa **Nueva tarea**. Completa el título, elige un responsable si corresponde y pulsa **Crear tarea**. Esta acción está disponible para Scrum Master y Super Admin. En **Administración** usa **Nuevo espacio** para crear el espacio y copiar su código de invitación.

## Verificación

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm test:db
pnpm exec playwright install chromium
pnpm test:e2e
pnpm test:session
pnpm build
```

`test:db` usa el PostgreSQL de Compose. Los recorridos de Playwright levantan bases descartables separadas.
# sabero-task
