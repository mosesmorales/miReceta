# Pedacito de Casa

Recetario web: Angular 22 en `frontend/`, Laravel 13 en `backend/`, Postgres y fotos en Neon, todo publicado en un proyecto de Vercel. El plan, los dueños de cada carpeta y las reglas de trabajo están en `docs/PLAN.md`.

Código y nombres en inglés. Interfaz, PRs y documentos en español de México.

## Arrancar un clon nuevo

Hace falta Docker y Node 24 (`.nvmrc`; con `n` o `nvm`). PHP 8.5 no hace falta: corre dentro de Docker.

En Mac o Windows, activa antes "Enable host networking" en Docker Desktop (Settings > Resources > Network). En Windows, corre todo dentro de WSL.

```bash
scripts/php.sh composer install          # la primera vez construye la imagen, 1 o 2 minutos
docker compose up -d --wait              # Postgres y almacén S3
cp backend/.env.example backend/.env
scripts/php.sh php artisan key:generate
scripts/php.sh php artisan migrate
npm --prefix frontend ci
```

Luego, en dos terminales:

```bash
scripts/php.sh php artisan serve         # API en http://127.0.0.1:8000
npm --prefix frontend start              # sitio en http://localhost:4200, manda /api a Laravel
```

`scripts/php.sh` corre cualquier comando de `backend/` con PHP 8.5, sin importar la versión del equipo. En los hilos de Claude también enciende Docker y configura el proxy. Si cambias `backend/Dockerfile`, corre `scripts/build-php.sh`.

En los hilos de Claude, el Node de fábrica es el 22. Para usar el 24: `npm i -g n && n 24 && export PATH=/usr/local/bin:$PATH`.

## Revisiones antes de terminar

Las mismas que corre CI. Pega el resumen en el PR.

```bash
# frontend/
npm run format:check && npm run lint && npm run typecheck && npm run test:ci && npm run build

# raíz del repositorio (las pruebas usan la base mireceta_test de docker compose)
scripts/php.sh composer lint             # Pint; para corregir: composer format
scripts/php.sh composer analyse          # Larastan
scripts/php.sh composer modules          # Deptrac
scripts/php.sh composer test             # Pest
scripts/sync-contracts.sh                # si cambió la API; sube los archivos que genere

# e2e/ (con docker compose arriba; preparación en e2e/README.md)
npm run format:check && npm run typecheck && npm test
```

Si `e2e` falla en CI, el reporte con las trazas queda 7 días en la página de la corrida, como `playwright-report`.

## Reglas de módulos

ESLint y Deptrac las revisan en CI.

- Una `feature` no importa otra `feature`. Lo que comparten vive en `shared/`.
- `shared/` no importa nada de `features/` ni de `core/`.
- En Laravel, un módulo usa a otro solo por las clases de su carpeta `Services/`, nunca por sus modelos. `app/Shared/` no conoce ningún módulo.
- El controlador recibe y responde, el `FormRequest` valida, el servicio escribe y la `Policy` autoriza.
- Un módulo nuevo en `backend/app/Modules/` se agrega también a `backend/deptrac.yaml`.

## Contrato de la API

Laravel → `contracts/openapi.json` → `frontend/src/app/core/api/schema.d.ts`. Los dos archivos se generan; nunca se editan a mano. Scramble deduce los tipos del código: si una respuesta sale como `string`, escribe el tipo en el servicio o usa un `Resource`.

## Trampas

- El contenedor no conserva archivos: fotos al disco `s3`; sesión y caché en Postgres.
- `config:cache` no se corre en el build, porque las variables aún no existen.
- `env()` solo se usa dentro de `config/`.
- Las migraciones solo agregan y no se editan después de fusionarse. Corren en GitHub Actions (`migrate.yml`): cada PR contra `preview`, cada fusión contra producción.
- Al activar `Sanctum::currentRequestHost()` en `config/sanctum.php`, el `sprintf` necesita un tercer `%s`. Sin él, las vistas previas pierden la sesión sin avisar.
- Las variables del bucket se llaman `S3_*` y no `AWS_*` como en el plan: el contenedor de Vercel no le pasa a la app `AWS_ACCESS_KEY_ID` ni `AWS_SECRET_ACCESS_KEY`.
- `/api/health` prueba el bucket de verdad, pero cada contenedor guarda el resultado bueno 10 minutos.
- `vercel.json` manda una Content-Security-Policy, y en local no se aplica: un script en línea, o una imagen, letra o petición a otro dominio, se bloquea solo en Vercel. Por eso `inlineCritical` está apagado en `angular.json`. Si cambia `S3_ENDPOINT` de región, cambia también `img-src`.

## Variables

En local salen de `backend/.env.example`. En Vercel, producción y vista previa llevan valores distintos. Nunca escribas un valor secreto en el repositorio, un PR, un registro o el chat.

| Variable | Dónde cambia |
| --- | --- |
| `APP_KEY` | Secreta. Una por ambiente; no se cambia después |
| `APP_ENV`, `APP_DEBUG`, `LOG_CHANNEL` | `production`, `false`, `stderr` |
| `APP_URL` | Dirección del sitio. Solo en producción; las vistas previas usan la de cada petición |
| `DB_CONNECTION`, `DB_URL` | `pgsql`; la dirección es secreta y va con `-pooler` |
| `SESSION_DRIVER`, `CACHE_STORE`, `QUEUE_CONNECTION` | `database`, `database`, `sync` |
| `FILESYSTEM_DISK`, `S3_BUCKET`, `S3_REGION` | `s3`, `recipe-images`, `us-east-1` |
| `S3_ENDPOINT` | Una por rama de Neon |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Secretas. Una credencial por rama de Neon |

Secretos en GitHub: `PRODUCTION_DB_DIRECT_URL` y `PREVIEW_DB_DIRECT_URL`, con la dirección **sin** `-pooler`.
