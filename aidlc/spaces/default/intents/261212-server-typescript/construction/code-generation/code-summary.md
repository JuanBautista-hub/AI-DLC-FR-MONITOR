# Resumen de generación de código

## Estado

Migración ejecutada sobre las fuentes TypeScript de `server/`; los archivos `.js` de producción fueron reemplazados por sus fuentes `.ts`. La verificación se hizo con la compilación de producción (`npm run build:server`, que escribe en `dist/`) y la suite backend completa. `dist/` es la salida generada por el compilador; no se editó a mano.

## Archivos modificados o creados

- `tsconfig.server.json`: emite CommonJS desde `server/` a `dist/`, sin `allowJs`.
- `server.ts` (entrada) y `server/app.ts` (arranque).
- Estructura por tipo: `server/routes/` (router y handlers por dominio), `server/services/` (dominio: IA, terminal, proyecto, archivos, aprobaciones, actividad, store, AI-DLC, watcher), `server/adapters/` (puertos, PTY, MCP), `server/infra/` (configuración y persistencia), `server/lib/` (HTTP y filesystem).
- Rutas por dominio en `server/routes/`: `workspace-routes.ts`, `approval-routes.ts`, `ai-routes.ts`, `terminal-routes.ts`; `routes.ts` solo delega.
- Ensamblaje y puertos: `server/routes/route-adapters.ts`, `server/adapters/ports.ts`, `server/adapters/pty-adapter.ts`, `server/services/file-service.ts`. El ensamblaje y `server/app.ts` usan importaciones tipadas, de modo que TypeScript comprueba que cada módulo cumple el puerto que recibe (NFR1).
- `server/lib/http.ts`: errores RFC 9457, `readBody` tipado como `Promise<string>` con límite sin destruir el socket.
- `server/services/ai.ts`: configuración y proveedor inyectables; mensaje público controlado en el evento `error` de SSE.
- `server/services/store.ts`: aprobaciones locales persistidas antes de publicarse e hidratadas al arrancar.
- `server/services/agent.ts`: parada con drenaje y confirmación de cierre; fallos de resize propagados.
- `server/adapters/mcp.ts`: respuestas JSON-RPC separadas de los rechazos del visor.
- Pruebas `server/*.test.js`: cargan la salida compilada; se añadieron pruebas de puertos, rutas por dominio, MCP, almacén, adaptador de archivos y terminal.
- `package.json`: scripts `build:server` y `test:server`; parser TypeScript en ESLint.

## Decisiones y limitaciones

- Baseline antes de cambios: 27 pruebas, 0 fallos.
- Verificación final reproducible con `npm run test:server` (compila a `dist/` y ejecuta): **77 pruebas backend aprobadas, 0 fallos**; `tsc --noEmit`, ESLint y Prettier correctos.
- `server/app.ts` usa Express con tipos (`@types/express`); los `require` internos de varios módulos siguen sin tipado estricto, así que NFR1 queda cubierto en el ensamblaje y parcial en el resto (documentado).
- Cobertura medida sobre las **fuentes TypeScript** (`server/**/*.ts`) con `npm run test:server:coverage` (ejecuta las pruebas con `tsx` contra `server/`, sin contar `dist/`): **87,72 % de líneas**, cumple el mínimo del 80 %.
- Separación de IA (FR2.1): `services/ai-context.ts` (selección/contexto documental), `services/ai-providers.ts` (proveedores, reintentos y streaming normalizado) y `services/ai.ts` (configuración/secretos y orquestación). `analyzeStream` entrega eventos de aplicación y el adaptador HTTP los serializa como SSE.

## Verificación

| Comprobación | Resultado |
|---|---|
| Baseline Node | 27 pruebas, 0 fallos |
| Compilación TypeScript (`--noEmit`) | Aprobada |
| Compilación de producción + suite (`npm run test:server`) | 77 pruebas, 0 fallos |
| ESLint / Prettier | Sin hallazgos en `server/` |
| BDD (`npm run test:bdd`) | 76 escenarios / 939 pasos aprobados (incluye `features/migration.feature`) |
| Cobertura de fuentes TypeScript (`npm run test:server:coverage`) | 87,72 % de líneas; cumple el 80 % |
| Trazabilidad | 18 requisitos/reglas vinculados; 0 en `GAP` |