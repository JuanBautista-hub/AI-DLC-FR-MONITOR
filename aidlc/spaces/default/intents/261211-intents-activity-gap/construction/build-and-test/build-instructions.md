# Build Instructions — intents-activity-gap

## Prerequisites

- Node.js >= 18 (verificado en la máquina de desarrollo).
- Dependencias ya instaladas en `node_modules/` (`npm install` solo si falta `node_modules`).
- Chrome Headless disponible para Karma (`ng test`).
- No se requieren variables de entorno ni servicios externos: el visor corre local en `127.0.0.1:5600`.

## Build

```bash
npm run build:app
```

Compila la aplicación Angular en `dist/app`. El servidor sirve ese build bajo `/app`.

Para el arranque completo (Tailwind + Angular + servidor):

```bash
npm start
```

## Verificación del build

- `npm run build:app` debe terminar con `Application bundle generation complete` y código de salida 0.
- Avisos conocidos y no bloqueantes: `src/index.html` declara hojas de estilo (`C:\vendor\fontawesome\css\all.min.css`, `C:\tailwind.css`) que Angular no copia; el servidor las resuelve por sus rutas estáticas.

## Pruebas

```bash
npx ng test --watch=false --code-coverage
npm run test:bdd
node --test server/routes-intents.test.js server/store-sync.test.js server/files-save.test.js
```

## Solución de problemas

- **Chrome no arranca en Karma**: verificar que Chrome Headless esté instalado; `ng test` lo usa por defecto.
- **Falta `dist/app`**: ejecutar `npm run build:app`; el servidor responde 503 bajo `/app` sin build.
- **ESLint/Prettier no disponibles**: el repositorio no declara esas dependencias; `npx --no-install eslint --version` y `npx --no-install prettier --version` fallan por paquetes ausentes.
