# Decisiones de pila tecnológica — NFR Requirements (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (flujos y máquinas de estado)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR1–BR7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR1, NFR6; Constraints)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (pila y versiones observadas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/nfr-requirements-questions.md` (Q2 = A, Q3 = A)

## Requisitos — Compatibilidad (NFR6)

| ID | Requisito | Criterio verificable | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR6.1 | Entorno soportado: solo local en Windows con Node >= 18 (CI Node 22) y Chrome/Edge; servidor local en `127.0.0.1:5600` (`PORT` configurable); sin despliegue, contenedores, servicios cloud ni pipeline de despliegue; sin CI de despliegue (solo calidad). | Arranque con `npm start` en la máquina de desarrollo; pruebas y CI con Node 22; sin dependencias de red externa. | NFR6 | BR2.3, BR2.4; `requirements.md` NFR6 |
| NFR6.2 | Frontend en Angular 20 standalone + signals con Tailwind 4 y Font Awesome local; RxJS + `SharedEventStream` para SSE; `@xterm/xterm` + `@xterm/addon-fit` para la terminal; sin dependencias runtime nuevas en U1 (Q2 = A). | `package.json` sin altas de runtime en U1; componentes standalone; `SharedEventStream` reutilizado sin abrir `EventSource` duplicados. | NFR6 | BR6.5, BR7.1, BR7.3; C2 |
| NFR6.3 | Backend Node/Express 5 en TypeScript (CommonJS, `tsconfig.server.json`, `strict: false` con objetivo gradual de `strict: true`), `node-pty` degradable a `available: false`; SSE propio; errores HTTP RFC 9457 (`application/problem+json`, cuerpo legado `{error}` normalizado en `server/lib/http.ts`). | Rutas `/api/agent*` con RFC 9457; degradación de PTY sin romper el servidor; compilación con `npm run build:server`. | NFR6 | BR1.2, BR1.6, BR2.4, BR6.1; C1 |
| NFR6.4 | `@playwright/test` se añade solo como `devDependency` en el Bolt de la base E2E (U4), sin modificar `.github/workflows/ci.yml`; la suite E2E es local y no se ejecuta en CI en esta primera versión. | `package.json` de U1 sin `@playwright/test`; CI sin cambios en U1; alta y suite en U4. | NFR6 | — (`delivery-planning/bolt-plan.md`, U4) |

## Requisitos — Calidad y pruebas (NFR1)

| ID | Requisito | Criterio verificable | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR1.1 | Piso de 80 % de cobertura de líneas en la app Angular y en el servidor, verificado en CI (`ng test --code-coverage` + `npm run verify:coverage` + `karma.conf.cjs`; `npm run test:server:coverage` con `--test-coverage-lines=80`). | El pipeline falla por debajo del 80 % en cualquiera de los dos lados; U1 añade pruebas que mantienen el piso. | NFR1 | BR1.5 |
| NFR1.2 | Metodología `custom`: escenarios BDD (dados/cuando/entonces) antes de implementar y prueba unitaria TDD por unidad; `node:test` en servidor, Karma + Jasmine en Angular, Cucumber + Gherkin en español para BDD. | Escenarios BDD nuevos junto a cada capacidad de U1; `*.spec.ts` y `server/tests/*.test.js` con casos feliz y al menos dos de error/borde. | NFR1 | BR1.5 |
| NFR1.3 | ESLint + Prettier obligatorios antes de integrar y en CI (`npm run lint`, `npm run format:check:all`); Conventional Commits en español; deuda CommonJS/`strict` corregida al tocar cada archivo. | `npm run lint` y `npm run format:check:all` en verde; commits `feat(ui|server|test)...`. | NFR1 | — |
| NFR1.4 | Cuatro niveles de prueba: BDD, unitarias Angular, unitarias de servidor y Playwright E2E base como cuarto nivel permanente; U1 cubre los tres primeros y el E2E base se entrega en U4. | Suites BDD/Angular/servidor ejecutadas por el comando de verificación; E2E base en local tras U4. | NFR1 | BR1.5; `team-practices.md` |

## Decisiones y alternativas

| Decisión | Elección para U1 | Justificación | Alternativas descartadas |
|---|---|---|---|
| Dependencias runtime | Ninguna nueva: reutilizar Angular 20, RxJS, `SharedEventStream`, `@xterm/xterm` + `@xterm/addon-fit`, Express 5 y `node-pty`. | La pila actual cubre todo el alcance de U1 y evita deuda y riesgo de versiones; confirmado en Q2 = A. | Añadir librería de estado/SSE de terceros o un catálogo de launchers externo (rechazado por alcance y por la allowlist propia). |
| Transporte de estado | `GET /api/agent` como único compositor del estado extendido; SSE propio (`/api/events`) solo como señal de refresco. | Contrato C1/C2 ya fijado; evita endpoints y polling adicionales (NFR5). | Endpoint separado de métricas/contexto o payload extendido por SSE (descartado por contrato y por carga). |
| Persistencia de preferencias | `localStorage` con clave `aidlc-viewer:terminal:<space>:<projectKey>`, solo último lanzador e historial. | Ya definido en C3; aislado por proyecto/space; degradación explícita. | SQLite/`data/` del servidor o persistir la sesión (descartado por alcance y por retención de datos). |
| Aplicación del comando en el PTY | Solo allowlist exacta; `''` abre shell sin inyectar nada. | Evita inyección de comandos (NFR2). | Aceptar texto libre o recortar espacios (rechazado en Q1 = A de functional-design y por AC1.1.4). |
| Herramientas de prueba | `node:test`/Karma/Cucumber/ESLint/Prettier ya instalados; `@playwright/test` solo en U4. | Cumple `team-practices.md` y mantiene CI intacto en U1. | Añadir Playwright en U1 (descartado: la suite E2E depende de U1/U2 y vive en U4). |

## Riesgos de pila y mitigaciones

- **`node-pty` como dependencia nativa**: puede no estar disponible en un entorno; se degrada con `available: false` + `ptyError` y la UI lo explica (`BR2.4`).
- **`os.cpus()` en Windows**: `os.loadavg()` no es utilizable; se usa delta de tiempos acumulados y la primera muestra devuelve `cpuPct: null` (`BR4.1`).
- **`localStorage` restringido**: degradación a estado vacío sin bloquear el inicio (`BR5.8`).
- **`strict: false` en el servidor**: deuda conocida; los archivos que se toquen cumplen CommonJS + `'use strict'` (`team-practices.md`).
