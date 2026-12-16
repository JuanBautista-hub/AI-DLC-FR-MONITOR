# Compilación y verificación local

Usar Node.js 22, npm, Git y Chrome para Karma. Si faltan las dependencias, instalar con `npm ci`. Ejecutar desde la raíz del proyecto. Las pruebas de IA usan datos de prueba y no necesitan credenciales externas.

- `npm run build:server`: compila el servidor TypeScript en `dist/`.
- `npm run build:app`: compila Angular en `dist/app/`.
- `npm run build:css`: genera `public/tailwind.css`.
- `npm run lint` y `npm run format:check:all`: verifican estilo y formato.
- `npx cucumber-js`: ejecuta toda la suite BDD; `npx cucumber-js features/ai-project-context.feature features/ai-actions.feature` comprueba específicamente el asistente.
- `npx ng test --watch=false --code-coverage --progress=false` y `npm run verify:coverage`: ejecutan Angular con Chrome Headless y verifican el mínimo de cobertura global.
- `npm run test:server:coverage`: ejecuta el servidor con el umbral global del 80 % de líneas.

Si Karma no encuentra Chrome, indicar su ejecutable mediante `CHROME_BIN`. Si los escenarios de CSS fallan, consultar los componentes señalados antes de reintentar; no desactivar la comprobación.
