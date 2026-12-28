# Pruebas de punta a punta

Recorren el sitio como una persona, en un celular de 360 px y en escritorio, contra la API, la base y el almacén de fotos locales. Cubren la lista de la sección 13 de [docs/PLAN.md](../docs/PLAN.md).

Con el clon ya preparado (ver [CLAUDE.md](../CLAUDE.md)) y `docker compose up -d --wait`:

```bash
cd e2e
npm ci
npx playwright install chromium   # solo la primera vez; en los hilos de Claude ya viene
npm test
npm test -- look --project=celular   # una prueba en un tamaño
npm run format:check && npm run typecheck
```

Si la API y el sitio ya están corriendo, los usa; si no, los enciende.

- **Solo corren en local.** Crean cuentas y recetas, así que la dirección no se puede cambiar.
- Cada prueba crea su propia cuenta y se presenta con una dirección IP al azar, para no chocar con los límites de intentos. Eso solo funciona en local: Vercel ignora ese encabezado.
- Toda prueba falla si hay un error en la consola del navegador o una respuesta 500.
- La versión de `@playwright/test` va fija en la que traen los hilos de Claude. Con otra, no encuentran el navegador.
