# Instrucciones de build — servidor TypeScript

## Entradas

Basado en `code-generation-plan.md`, `unit-test-instructions.md` y `code-summary.md` (bajo `construction/code-generation/`).

## Prerrequisitos

- Node.js >= 18 (verificado en Node 22, Windows).
- Dependencias instaladas con `npm install` (incluye TypeScript, `tsx`, ESLint, Prettier, `@types/express`).

## Compilación

```sh
npm run build:server
```

Compila `server.ts` y `server/**/*.ts` (CommonJS) a `dist/` con `tsc -p tsconfig.server.json`. Un error de tipos detiene la compilación (`noEmitOnError`).

## Build completo de la app

```sh
npm run build
```

Ejecuta Tailwind (`build:css`) y el build Angular (`build:app`).

## Verificación de tipos

```sh
npx tsc -p tsconfig.server.json --noEmit
```

## Problemas comunes

- `Cannot find module './x'`: import relativo movido; los módulos viven en `server/routes/`, `server/services/`, `server/adapters/`, `server/infra/`, `server/lib/`.
- `@types/express` ausente: `npm install`, luego recompilar.
- Datos en `dist/data`: la raíz se resuelve por `package.json`; revisar `AIDLC_DATA_DIR`.
