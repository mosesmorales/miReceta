# Pedacito de Casa: plan de desarrollo por hilos

Recetario web con estilo cute, pensado primero para el celular y completo en escritorio. Frontend en Angular, backend en Laravel, base de datos y fotos en Neon, todo publicado en Vercel.

- **Repositorio:** `mosesmorales/pedacitodecasa` (público, para el portafolio)
- **Nombre visible:** Pedacito de Casa (antes miReceta). Vive en un solo archivo por si después cambia.
- **En Vercel y Neon:** `mireceta`, el nombre original del proyecto. El sitio vive en `pedacitodecasa.vercel.app`
- **Hilos:** Opus 5.6, esfuerzo medio
- **Versiones revisadas:** 28 de diciembre de 2026

---

## 1. Antes de abrir hilos (lo haces tú)

1. **Crea el repositorio** `pedacitodecasa` en GitHub: público y **con README**, para que ya exista la rama `main`.
2. **Dale acceso a Claude.** En [github.com/settings/installations](https://github.com/settings/installations) abre la app de Claude y confirma que `pedacitodecasa` esté en la lista.
3. **Sube este archivo** al repositorio como `docs/PLAN.md`.
4. **Crea el proyecto** en Claude con "Project coordinator" encendido y agrega el repositorio en Context.
5. En **Project settings > General > Threads** elige **Opus 5.6** y esfuerzo **medio**.
6. En **Project settings > General > Project instructions** pega el bloque de la sección 2.
7. Confirma que los conectores de **Vercel** y **Neon** estén conectados en tu cuenta. Los hilos los usan desde ahí.
8. Pega en la conversación del proyecto el mensaje de la **Fase 0** (sección 10).

---

## 2. Instrucciones del proyecto (copiar y pegar)

```text
Este proyecto construye un recetario web: Angular 22, Laravel 13, Neon y Vercel, en el
repositorio mosesmorales/pedacitodecasa. El plan completo está en docs/PLAN.md. Léelo antes de
empezar y respeta el dueño de cada carpeta (sección 5).

NOMBRES DE HILOS
- Hilo principal: su nombre en mayúsculas. Ejemplo: FRONTEND
- Hilo de apoyo: Tarea - PRINCIPAL. Ejemplo: Fuentes y letras - FRONTEND
- Todo hilo nuevo lleva uno de esos dos formatos en su título.

COORDINACIÓN
- Cada hilo principal es responsable de su área y decide si necesita apoyo.
- Para pedirlo, termina su mensaje con un bloque PEDIDO DE APOYO (sección 4 del plan).
  La conversación del proyecto abre ese hilo con el nombre exacto del pedido.
- Máximo 4 hilos construyendo a la vez, sin contar INTEGRACIÓN. Para seguir con la misma tarea, usa el mismo hilo.

TRABAJO
- Sal siempre de main actualizado. Un PR por tarea, dirigido a main.
- Título del PR: [AREA] Qué cambia. Ejemplo: [FRONTEND] Agrega las 6 combinaciones de letra
- Haz commit y push seguido: un hilo pausado puede perder lo que no subió.
- Antes de decir que terminaste, corre las revisiones de CLAUDE.md y pega el resumen en el PR.
- Si te falta un acceso, un secreto o una decisión, dilo y detente. No inventes ni simules.
- Solo INTEGRACIÓN fusiona PRs. Nadie hace push directo a main ni force-push.

PREGÚNTALE A MOISES ANTES DE
- Borrar datos, tablas, ramas de Neon o proyectos.
- Cambiar variables de entorno de producción.
- Contratar o activar algo que cueste.
- Romper el contrato de la API después de la Fase 1.

ESTILO
- Código y nombres en inglés. Interfaz, PRs y documentos en español de México.
- Nunca escribas un secreto en el chat, en un PR, en un registro ni en el repositorio.
```

---

## 3. Stack

| Parte | Elección | Notas |
| --- | --- | --- |
| Frontend | **Angular 22** (22.3.x) | Componentes standalone, signals, Signal Forms, sin zone.js |
| Lenguaje | TypeScript 6.0 | Angular 22 no acepta otra versión mayor |
| Node | 24 LTS (24.15 o más nuevo) | También sirve 22.22.3 o más nuevo |
| Estilos | Tailwind CSS 4 + variables CSS por tema | Las variables mandan; Tailwind solo las usa |
| Pruebas frontend | Vitest y Playwright | |
| Backend | **Laravel 13** (13.x) | API JSON, sin Blade ni Inertia |
| PHP | **8.5** | Laravel 13 acepta de 8.3 a 8.5 |
| Servidor PHP | FrankenPHP en contenedor | Imagen `dunglas/frankenphp:1-php8.5` |
| Sesión | Laravel Sanctum con cookies | Sin tokens guardados en el navegador |
| Pruebas backend | Pest 5, Larastan, Pint, Deptrac | Pest 5 pide PHP 8.4 o más nuevo |
| Contrato | Scramble → OpenAPI → tipos de TypeScript | |
| Base de datos | Neon, Postgres 18, `aws-us-east-1` | Misma región que las funciones de Vercel (`iad1`) |
| Fotos | Neon Object Storage (compatible con S3) | Disco `s3` de Laravel con `league/flysystem-aws-s3-v3`; `intervention/image` para los tamaños |
| Hosting | **Un** proyecto de Vercel con dos servicios | `web` y `api` en el mismo dominio |

### Por qué así

- **Un solo dominio.** `/api/*` va a Laravel y lo demás a Angular. No hay CORS, y las cookies de sesión funcionan sin trucos. Además, Angular ya manda por su cuenta el encabezado CSRF que Laravel espera.
- **Laravel en contenedor.** Vercel documenta esta forma de publicar Laravel con FrankenPHP.
- **Fotos en Neon.** Cada rama de Neon trae su propia base y sus propias fotos, así que las pruebas no tocan producción. El plan gratis incluye 5 GB por proyecto.

### Trampas conocidas

Cada una ya tiene su solución decidida. Respétala.

| Trampa | Solución |
| --- | --- |
| El contenedor no conserva archivos | Fotos en el bucket; sesión y caché en Postgres; registros a `stderr` |
| No hay workers de cola permanentes | `QUEUE_CONNECTION=sync`. La v1 no usa colas |
| `php artisan optimize` durante el build congela variables que aún no existen | En el build solo `event:cache`, `view:cache` y `route:cache` |
| Migrar al arrancar puede correr dos veces a la vez | Las migraciones corren en GitHub Actions |
| Vercel rechaza peticiones de más de 4.5 MB | El navegador achica la foto antes de subirla |
| La conexión con pool de Neon no es para migrar | La app usa la dirección con `-pooler`; las migraciones, la directa |
| El acceso de un bucket no se puede cambiar después de crearlo | Crearlo desde el inicio como `public_read` |
| Las vistas previas cambian de dirección y Sanctum solo confía en las conocidas | Activar `Sanctum::currentRequestHost()` en `config/sanctum.php`, que ya viene comentado |
| `openapi-typescript` 7 pide TypeScript 5 y Angular 22 pide el 6 | Va en `tools/contracts/`, con su propio `package.json` |
| Las letras elegidas no traen ⅓ ni ⅔ (sí traen ½, ¼ y ¾) | Un componente `<app-fraction>` dibuja todas las fracciones igual |

---

## 4. Cómo se organizan los hilos

```text
                    Conversación del proyecto (coordina y abre hilos)
                                        │
   ┌──────────────┬──────────────┬──────┴───────┬──────────────┬──────────────┐
INTEGRACIÓN  INFRAESTRUCTURA   DISEÑO        BACKEND        FRONTEND       CALIDAD
                                  │              │              │              │
                            Temas - DISEÑO  Cuentas - ...  Fuentes y      Seguridad -
                            Estampas - ...  Recetas - ...  letras - ...   CALIDAD
```

**Un detalle de Claude Projects:** según su documentación, quien abre los hilos es la conversación del proyecto. Por eso un hilo principal *pide* apoyo y la conversación lo abre. Para algo chico, como buscar en el código o revisar un archivo, el hilo usa subagentes y no pide otro hilo.

### Pedido de apoyo

```text
PEDIDO DE APOYO
Hilo: Fuentes y letras - FRONTEND
Objetivo: una frase
Carpetas que puede tocar: frontend/src/app/shared/fonts/
Depende de: PR #12 fusionado (o "nada")
Terminado cuando: lista corta y comprobable
```

Pide apoyo solo si la tarea **toca carpetas distintas** a las que ya está usando otro hilo. Si comparten archivos, conviene un solo hilo.

### Hilos principales

| Hilo | Responsable de | Apoyos previstos |
| --- | --- | --- |
| **INTEGRACIÓN** | Revisar, ordenar y fusionar PRs; resolver conflictos | Ninguno |
| **INFRAESTRUCTURA** | Esqueleto, Vercel, Neon, CI, migraciones | Ninguno |
| **DISEÑO** | Temas, colores, ilustraciones, componentes visuales base | `Temas - DISEÑO`, `Estampas - DISEÑO` |
| **BACKEND** | API, modelos, reglas y permisos | `Cuentas - BACKEND`, `Recetas - BACKEND`, `Imágenes - BACKEND` |
| **FRONTEND** | Pantallas, navegación y estado | `Fuentes y letras - FRONTEND`, `Cuentas - FRONTEND`, `Alacena - FRONTEND`, `Editor - FRONTEND`, `Modo cocina - FRONTEND` |
| **CALIDAD** | Pruebas de punta a punta, accesibilidad, rendimiento | `Seguridad - CALIDAD` |

---

## 5. Estructura y dueños

```text
pedacitodecasa/
  CLAUDE.md                     INFRAESTRUCTURA
  vercel.json                   INFRAESTRUCTURA
  docker-compose.yml            INFRAESTRUCTURA   Postgres y almacén S3 locales
  .github/workflows/            INFRAESTRUCTURA   ci.yml y migrate.yml
  docs/PLAN.md                  INTEGRACIÓN
  contracts/openapi.json        BACKEND           generado, nunca a mano
  tools/contracts/              INFRAESTRUCTURA   genera los tipos de TypeScript
  e2e/                          CALIDAD
  backend/
    Dockerfile, Caddyfile       INFRAESTRUCTURA
    app/Modules/
      Accounts/                 Cuentas - BACKEND
      Recipes/                  Recetas - BACKEND
      Images/                   Imágenes - BACKEND
    app/Shared/                 BACKEND
    database/migrations/        BACKEND
  frontend/src/
    styles/themes/              DISEÑO            un .css por tema
    assets/stickers/            DISEÑO
    app/
      core/                     FRONTEND          sesión, cliente de API, rutas
      shared/ui/                DISEÑO            botón, campo, frasco, hoja, aviso
      shared/fonts/             Fuentes y letras - FRONTEND
      shared/fraction/          FRONTEND
      features/
        account/                Cuentas - FRONTEND
        pantry/                 Alacena - FRONTEND
        editor/                 Editor - FRONTEND
        recipe/                 FRONTEND          lectura y enlace público
        cook/                   Modo cocina - FRONTEND
```

**Reglas de módulos** (ESLint y Deptrac las revisan en CI)

- Una `feature` no importa otra `feature`. Lo que comparten vive en `shared/`.
- `shared/` no importa nada de `features/` ni de `core/`.
- En Laravel, un módulo usa a otro solo por su clase de servicio, nunca por sus modelos.
- El controlador recibe y responde, el `FormRequest` valida, el servicio escribe y la `Policy` autoriza.
- Si necesitas un cambio en una carpeta ajena, pídelo. No lo hagas de paso.

---

## 6. Qué tiene la primera versión

**Entra**

1. Registro, inicio y cierre de sesión.
2. Crear, editar, duplicar y borrar recetas, con guardado automático.
3. Ingredientes con cantidad, unidad y grupos ("Para la masa", "Para el relleno").
4. Pasos ordenados, con foto y temporizador opcionales.
5. Foto de portada y galería.
6. **4 temas** y **6 combinaciones de letra**. La cuenta tiene los suyos y cada receta puede usar otros.
7. Alacena: buscar, filtrar por categoría y etiqueta, y marcar favoritas.
8. Cambiar porciones y recalcular cantidades.
9. Modo cocina: un paso a la vez, letra grande, temporizadores y pantalla siempre encendida.
10. Compartir por enlace, que se puede apagar. Imprimir en una hoja limpia.

**No entra todavía:** comentarios, seguidores, recetas públicas en portada, importar desde otras páginas, lista de súper, uso sin internet, recuperar contraseña por correo y vista previa con foto en WhatsApp. Si un hilo ve oportunidad de agregar algo así, lo anota y sigue con lo suyo.

---

## 7. Diseño

### La idea: una alacena de frascos

Cada receta es un **frasco de conserva** en una repisa: la foto se ve dentro del vidrio, el título va en la etiqueta y una tela cubre la tapa. Al tocarlo, se abre la receta. En celular hay 2 frascos por fila; en escritorio, repisas completas.

El tema cambia la tela, la etiqueta, la repisa y las estampas, no solo el color. Todas las ilustraciones son originales, en SVG. No se usan personajes conocidos ni imágenes de otros.

### Los 4 temas

| | **Fresita** | **Conchita** | **Matcha** | **Moras de noche** |
| --- | --- | --- | --- | --- |
| Ambiente | Día de campo | Panadería mexicana | Casa de té | Cocina de madrugada |
| Tela de la tapa | Cuadritos rojos | Costra de concha | Papel japonés | Cielo con estrellas |
| Estampas | Fresas, flores, moños | Conchas, orejas, café | Hojas, tazas, mochis | Moras, lunas, galletas |
| `--bg` | `#FFF6EC` | `#FCE9D8` | `#EEF3DC` | `#1F1738` |
| `--surface` | `#FFFFFF` | `#FFF9F1` | `#FBFCF3` | `#2C2150` |
| `--text` | `#4A1F24` | `#3E2417` | `#24361F` | `#F6EEFF` |
| `--text-muted` | `#8A4B50` | `#7A5240` | `#55694B` | `#C3B3E3` |
| `--primary` | `#C8283C` | `#B8336A` | `#3E7040` | `#FFD36E` |
| `--on-primary` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#1F1738` |
| `--accent` | `#3F7D3A` | `#F2C14E` | `#E58A6B` | `#9B7BEA` |
| `--decor` | `#F7B8BE` | `#F2A7C3` | `#BFD39A` | `#463574` |
| Letra inicial | Redondita | Pastelería | Cuaderno | Caricatura |

El contraste de texto, texto tenue y botones ya está calculado: todos pasan de 4.5:1. `--accent` y `--decor` son **solo para adornar**, nunca para texto ni para indicar algo por sí solos.

### Las 6 combinaciones de letra

| id | Nombre | Títulos | Texto |
| --- | --- | --- | --- |
| `redondita` | Redondita | Fredoka | Nunito |
| `cuaderno` | Cuaderno | Patrick Hand | Nunito |
| `caricatura` | Caricatura | Grandstander | Quicksand |
| `pasteleria` | Pastelería | Pacifico | Lora |
| `maquina` | Máquina de escribir | Special Elite | Bitter |
| `clarita` | Clarita | Atkinson Hyperlegible | Atkinson Hyperlegible |

- Se instalan con `@fontsource/*` y se sirven desde el propio sitio. Ya se revisó que todas traen acentos, ñ, ¿, ¡, ½, ¼ y ¾.
- Solo se descarga la combinación en uso. El selector muestra cada nombre escrito con su letra.

### Reglas de interfaz

- Diseña primero a **360 px** y luego revisa 390, 768 y 1280.
- Botones de al menos 44 × 44 px. En celular, navegación abajo; en escritorio, a un lado.
- Texto de 16 px como mínimo. En modo cocina, de 22 px como mínimo.
- Movimiento corto y con intención: abrir el frasco, pegar una estampa. Con `prefers-reduced-motion`, sin movimiento.
- Todo se puede usar con teclado, y el foco siempre se ve.
- Cada pantalla resuelve cuatro estados: cargando, vacío, error y con datos.
- Textos cálidos y claros. Vacío: "Tu alacena está esperando su primera receta".

---

## 8. Datos

Los `id` son ULID. Todas las tablas llevan `created_at` y `updated_at`.

| Tabla | Campos |
| --- | --- |
| `users` | name, email (único), password, theme_id, font_id |
| `recipes` | user_id, title, description, category, servings, prep_minutes, cook_minutes, difficulty, theme_id?, font_id?, cover_image_id?, is_favorite, share_token? (único), version, deleted_at |
| `ingredients` | recipe_id, position, group_name?, name, quantity? `decimal(8,3)`, unit?, note? |
| `steps` | recipe_id, position, text, timer_seconds?, image_id? |
| `images` | user_id, recipe_id, key_large, key_small, width, height, bytes, position |
| `tags` | user_id, name, slug (único por usuario) |
| `recipe_tag` | recipe_id, tag_id |

Además, las tablas de Laravel para sesión y caché.

- **Categorías fijas:** desayuno, comida, cena, postre, pan, bebida, salsa, botana.
- **Unidades fijas:** g, kg, ml, l, taza, cucharada, cucharadita, pieza, pizca, al gusto.
- `theme_id` y `font_id` vacíos en una receta significan "usa los de mi cuenta".
- `version` sube con cada guardado. Si llega una versión vieja, la API responde `409` y no pisa nada.
- **Topes por cuenta:** 300 recetas. **Por receta:** 8 fotos, 60 ingredientes, 40 pasos.

---

## 9. API

Todo bajo `/api`. Errores con el formato JSON estándar de Laravel.

| Método y ruta | Para qué |
| --- | --- |
| `GET /health` | Revisa la app y la base |
| `GET /sanctum/csrf-cookie` | Cookie CSRF. Requiere configurar el prefijo de Sanctum en `api/sanctum` |
| `POST /auth/register`, `/auth/login`, `/auth/logout` | Sesión, con límite de intentos |
| `GET /me`, `PATCH /me` | Cuenta, tema y letra |
| `GET /recipes?search=&category=&tag=&favorite=&cursor=` | Alacena, paginada |
| `POST /recipes` | Crea un borrador |
| `GET`, `PUT`, `DELETE /recipes/{id}` | Lee, guarda completa o manda a la papelera. Al borrarla, sus fotos se eliminan |
| `POST /recipes/{id}/duplicate` | Duplica |
| `PUT /recipes/{id}/favorite` | Marca o desmarca |
| `POST`, `DELETE /recipes/{id}/share` | Enciende o apaga el enlace |
| `POST /recipes/{id}/images`, `DELETE /images/{id}` | Fotos |
| `GET /tags` | Etiquetas de la cuenta |
| `GET /shared/{token}` | Receta compartida, sin sesión y sin datos de la cuenta |

**Camino de una foto**

1. El navegador la achica a 2000 px de lado como máximo, en JPEG, y la sube. Tope: 4 MB.
2. Laravel revisa que de verdad sea JPEG, PNG o WebP. SVG no se acepta.
3. La vuelve a codificar en WebP en dos tamaños, 1600 y 480 px. Con eso se borra la ubicación que guardan las fotos del celular.
4. La sube al bucket con un nombre al azar y guarda la fila en `images`.

El bucket permite lectura a quien tenga la dirección exacta de la foto. Apagar el enlace de una receta oculta la receta, pero no invalida una dirección de foto que alguien ya haya copiado.

**El contrato:** Scramble genera `contracts/openapi.json` desde Laravel, y de ahí salen los tipos de Angular. Un solo comando, `./scripts/sync-contracts.sh`, hace todo. CI falla si alguien olvidó correrlo.

---

## 10. Fases y mensajes para pegar

Pega cada mensaje en la conversación del proyecto. No abras una fase hasta que INTEGRACIÓN confirme la anterior.

### Fase 0: cimientos (un solo hilo)

Va sola a propósito: si cinco hilos arrancan sin esqueleto, cada uno inventa el suyo.

```text
Abre un hilo llamado INFRAESTRUCTURA con esta tarea. No abras ningún otro todavía.

Construye la Fase 0 de docs/PLAN.md:
1. Monorepo de la sección 5 con Angular 22 en frontend/ y Laravel 13 en backend/.
2. Dockerfile con FrankenPHP y PHP 8.5, con pdo_pgsql, intl, zip y gd o imagick con WebP.
3. vercel.json con los servicios web y api (sección 11).
4. Por MCP: proyecto "mireceta" en Neon (aws-us-east-1, Postgres 18), una rama preview,
   un bucket public_read llamado recipe-images y el proyecto "mireceta" en Vercel.
5. Las variables de la sección 11. No muestres sus valores.
6. CI con las revisiones de los dos lados y migrate.yml.
7. docker-compose.yml con Postgres y un almacén S3 local.
8. CLAUDE.md con comandos, reglas de módulos y variables. Que PHP 8.5 se pueda usar en los
   hilos: si el entorno trae otra versión, corre los comandos dentro de la imagen de Docker.

PRIMERO valida lo riesgoso, antes de construir lo demás: una página de Angular publicada en
Vercel que llame a /api/health, y que ese Laravel lea Neon y suba y lea un archivo del bucket.
Si los contenedores no están disponibles en el plan de Vercel, detente y avísame.

Terminado cuando: la dirección de Vercel muestra "todo listo" con datos reales de Neon, CI pasa
en verde y un clon nuevo arranca con los comandos de CLAUDE.md.
```

**Lo que te toca:** agregar los dos secretos de GitHub de la sección 11, fusionar este primer PR y activar la protección de `main` para que exija CI en verde.

### Fase 1: contrato y base visual

```text
La Fase 0 ya está en main. Abre estos 4 hilos al mismo tiempo, con estos nombres exactos:

INTEGRACIÓN: sigue la sección 12 de docs/PLAN.md. Quédate a cargo de todos los PRs.

BACKEND: crea las migraciones de la sección 8, y las rutas, FormRequests y Resources de la
sección 9 con respuestas de ejemplo, para que el contrato quede publicado cuanto antes en un
primer PR. Los apoyos Cuentas, Recetas e Imágenes se abren en la Fase 2.

DISEÑO: crea las variables de los 4 temas y los componentes de shared/ui: botón, campo,
selector, frasco, hoja, aviso y estado vacío. Agrega una página interna /estilos que muestre
todo con los 4 temas. Haz completo primero Fresita y enséñamelo antes de seguir.

FRONTEND: crea core/ (sesión, cliente de API con los tipos del contrato, rutas y navegación
para celular y escritorio) y el componente de fracciones. Pide el apoyo Fuentes y letras.
```

**Decisión tuya:** aprobar Fresita antes de que DISEÑO haga los otros tres temas.

### Fase 2: funciones

```text
Fase 2 de docs/PLAN.md. Máximo 4 hilos construyendo a la vez, en este orden de prioridad:

1. Recetas - BACKEND: CRUD completo, version y 409, búsqueda, filtros, duplicar y compartir.
2. Cuentas - BACKEND: registro, sesión, límite de intentos, tema y letra de la cuenta.
3. Imágenes - BACKEND: el camino de una foto de la sección 9.
4. Temas - DISEÑO: Conchita, Matcha y Moras de noche, con sus estampas.
5. Cuentas - FRONTEND: entrar, registrarse y ajustes con selector de tema y letra.
6. Alacena - FRONTEND: repisas, búsqueda, filtros y favoritas.
7. Editor - FRONTEND: formulario con guardado automático, reordenar y fotos.

Cuando termine uno, abre el siguiente. Los de FRONTEND pueden empezar con los datos de ejemplo
del contrato, pero solo terminan cuando funcionan con la API real.
```

### Fase 3: lectura, cocina y calidad

```text
Fase 3 de docs/PLAN.md. Abre:

FRONTEND: página de la receta, cambio de porciones, enlace público e impresión.
Modo cocina - FRONTEND: un paso a la vez, temporizadores y pantalla encendida con Wake Lock.
Si el navegador no lo permite, avisa con un mensaje discreto.
CALIDAD: pruebas de Playwright de la sección 13 en tamaño de celular y de escritorio.
Seguridad - CALIDAD: revisa la lista de seguridad de la sección 13 y reporta antes de corregir.
```

### Fase 4: cierre y portafolio

```text
Fase 4 de docs/PLAN.md.

CALIDAD: corrige lo pendiente y mide rendimiento y accesibilidad en la versión publicada.
INTEGRACIÓN: actualiza README con capturas de los 4 temas, el diagrama de la arquitectura, las
decisiones técnicas y cómo correrlo. Crea por el camino normal una cuenta de demostración con
6 recetas inventadas y sus enlaces públicos, y etiqueta v1.0.0.
```

---

## 11. Vercel, Neon y variables

Punto de partida para `vercel.json`. INFRAESTRUCTURA lo valida en la Fase 0:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "services": {
    "web": {
      "root": "frontend/",
      "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
    },
    "api": {
      "root": "backend/",
      "runtime": "container",
      "entrypoint": "Dockerfile"
    }
  },
  "headers": [
    { "source": "/r/(.*)", "headers": [{ "key": "X-Robots-Tag", "value": "noindex" }] }
  ],
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "api" } },
    { "source": "/(.*)", "destination": { "service": "web" } }
  ]
}
```

### Ambientes

| Ambiente | Base y fotos | Se publica |
| --- | --- | --- |
| Local | Docker Compose | — |
| Vista previa | Rama `preview` de Neon, compartida por todos los PRs | Con cada PR |
| Producción | Rama principal de Neon | Con cada fusión a `main` |

### Variables en Vercel

Producción y vista previa llevan valores **distintos**.

| Variable | Valor |
| --- | --- |
| `APP_KEY` | Una por ambiente. No se cambia después |
| `APP_ENV`, `APP_DEBUG` | `production`, `false` |
| `APP_URL` | Dirección del sitio |
| `DB_CONNECTION`, `DB_URL` | `pgsql` y la dirección de Neon **con** `-pooler` y `sslmode=require` |
| `SESSION_DRIVER`, `CACHE_STORE` | `database` |
| `QUEUE_CONNECTION`, `LOG_CHANNEL` | `sync`, `stderr` |
| `FILESYSTEM_DISK` | `s3` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_ENDPOINT` | Credencial de almacenamiento de esa rama de Neon |
| `AWS_USE_PATH_STYLE_ENDPOINT` | `true`. Neon no acepta otra forma |

### Secretos en GitHub (los pones tú)

`PRODUCTION_DB_DIRECT_URL` y `PREVIEW_DB_DIRECT_URL`: las direcciones de Neon **sin** `-pooler`. Las encuentras en la consola de Neon, en Connect, apagando Connection pooling.

### Migraciones

- `migrate.yml` corre `php artisan migrate --force`: en cada PR contra `preview` y en cada fusión contra producción.
- La migración y el despliegue pueden terminar en cualquier orden. Por eso cada migración **solo agrega** y debe funcionar con la versión anterior del código.
- Para quitar una columna: primero un PR que deje de usarla y después otro que la borre.
- Una migración ya fusionada no se edita. Se crea otra.

---

## 12. Cómo trabaja INTEGRACIÓN

**Orden para fusionar:** INFRAESTRUCTURA → contrato → BACKEND → DISEÑO → FRONTEND → CALIDAD. Un PR a la vez.

**Por cada PR**

1. El título, la descripción y las carpetas corresponden a su área.
2. CI está en verde con `main` actualizado dentro de la rama.
3. Leer el cambio completo. Un CI verde no basta.
4. Si cambió el contrato, los tipos generados vienen en el mismo PR.
5. Si trae migración, solo agrega.
6. Si es visual, abrir la vista previa a 360 y 1280 px, con un tema claro y con Moras de noche.
7. Fusionar con *squash* y confirmar que producción responde en `/api/health`.
8. Avisar en la conversación qué entró y qué hilos deben actualizar su rama.

**Conflictos:** los simples los resuelve INTEGRACIÓN. Si resolverlos cambia el comportamiento, regresa el PR al hilo dueño con la explicación.

**Puede fusionar sin preguntar**, excepto lo que está en "Pregúntale a Moises antes de" (sección 2) y las dependencias nuevas que no aparecen en este plan.

**Si producción falla:** regresar en Vercel al despliegue anterior, avisar y después buscar la causa.

### Plantilla de PR

```markdown
## Qué cambia
## Cómo probarlo
## Revisiones
- [ ] Lint, tipos y pruebas (pegar resumen)
- [ ] Contrato sincronizado, si cambió la API
- [ ] Capturas a 360 y 1280 px, si es visual
## Pendiente o dudas
```

---

## 13. Cuándo está terminado

**Pruebas de punta a punta**

1. Registrarse, crear una receta con foto, recargar y verla completa.
2. Cambiar tema y letra, y que sigan ahí en otra sesión.
3. Cambiar de 4 a 6 porciones y que las cantidades sean correctas.
4. Editar la misma receta en dos pestañas sin que una pise a la otra.
5. Compartir, abrir sin sesión, apagar el enlace y que ya no abra.
6. Recorrer el modo cocina completo con un temporizador.

**Seguridad**

- Una cuenta no puede leer, editar ni borrar recetas o fotos de otra. Hay prueba para **cada** ruta.
- Entrar y registrarse tienen límite de intentos.
- Los textos de una receta nunca se interpretan como HTML.
- Una foto falsa o demasiado grande se rechaza.
- El enlace público no revela correo ni identificadores internos.
- No hay secretos en el repositorio ni en su historial.

**Calidad**

- Lighthouse en celular: accesibilidad 95 o más, rendimiento 85 o más.
- Sin errores en la consola ni desplazamiento horizontal a 360 px.
- Probado en un celular real, subiendo una foto recién tomada. **Esta la haces tú.**

---

## 14. Riesgos

| Riesgo | Qué hacer |
| --- | --- |
| Tu plan de Vercel no permite contenedores, o la función tarda en despertar | Se revisa al inicio de la Fase 0. Alternativa: el runtime comunitario `vercel-php`, que cambia el Dockerfile pero no el código |
| Muchos hilos agotan tu límite de uso | Baja a 2 o 3 a la vez. Se retoman solos cuando se reinicia el límite |
| Dos PRs con migraciones chocan en `preview` | INTEGRACIÓN fusiona primero una y pide tu permiso para reiniciar `preview` desde producción |
| Las fotos cargan lento, porque Neon no usa CDN | Se usa la versión de 480 px en la alacena y caché larga. Si no basta, se pone un CDN enfrente |
| El alcance crece | Lo que no esté en la sección 6 va a una lista para la v2 |

---

## Fuentes

- [Versiones compatibles de Angular](https://angular.dev/reference/versions)
- [Notas de Laravel 13](https://laravel.com/docs/13.x/releases)
- [Laravel en Vercel con Docker](https://vercel.com/kb/guide/laravel-php-with-docker)
- [Servicios de Vercel](https://vercel.com/docs/services)
- [Laravel con Neon](https://neon.com/docs/guides/laravel)
- [Neon Object Storage](https://neon.com/docs/storage/overview)
- [Claude Projects](https://code.claude.com/docs/en/claude-projects)
