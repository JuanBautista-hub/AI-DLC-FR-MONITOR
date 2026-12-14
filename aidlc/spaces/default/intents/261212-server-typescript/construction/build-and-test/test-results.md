# Resultados de Build and Test

## Build

- Comando: `npm run build:server`
- Estado: **éxito** (código 0, `tsc` sin errores).

## Pruebas unitarias (backend)

- Comando: `npm run test:server` (compila y ejecuta `server/**/*.test.js`)
- Resultado: **77 pruebas, 77 aprobadas, 0 fallidas, 0 omitidas**.
- Nivel: Node (`node:test`), sin navegador.

## Cobertura

- Comando: `npm run test:server:coverage` (fuentes TypeScript `server/**/*.ts`, con `tsx`).
- Resultado: **87,29 % de líneas** (ramas 72,99 %, funciones 71,94 %). Piso 80 % cumplido.

## BDD (Cucumber)

- Comando: `npm run test:bdd`
- Resultado: **76 escenarios, 76 aprobados; 939 pasos, 939 aprobados**.
- Incluye `features/migration.feature` (persistencia/mtime/backup, MCP, error SSE de análisis).

## Lint y formato

- `npx eslint server`: sin hallazgos.
- Prettier (`server/**/*.{js,ts}`): sin hallazgos.

## Fallos

Ninguno.

## Notas de entorno

- Todas las pruebas backend corren en Node; ninguna requiere un navegador real. El frontend Angular no forma parte del alcance de esta migración y no se ejecutó aquí.
