# Pipeline de CI/CD — Infrastructure Design (u2-header-context)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/performance-design.md` (NFR5.1–NFR5.4; 0 peticiones/temporizadores nuevos)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/security-design.md` (NFR2.1–NFR2.7; confinamiento, navegación, comandos, salida segura)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-design/logical-components.md` (componentes lógicos, fronteras y recursos compartidos)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (componentes de UI y dependencias externas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/functional-design/functional-spec.md` (F1–F6, límites de U2)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C4, C6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/nfr-requirements/tech-stack-decisions.md` (NFR1.1–NFR1.5, NFR6.1, NFR6.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/verification-command.txt` (comando de verificación aprobado)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (pila y workflow existentes)

## Enfoque

U2 **no cambia el pipeline de CI/CD**: se mantiene el único workflow existente `.github/workflows/ci.yml` (GitHub Actions, Node 22) con gates de calidad en `pull_request` y push a `main`, sin etapas de despliegue, empaquetado ni publicación de artefactos. La herramienta es solo local (`requirements.md` NFR6; `team.md ## Deployment`). U2 aporta código Angular (componentes nuevos y extensiones de `TerminalWindow`/`AgentTerminalHeader`), el cambio aditivo mínimo en `WorkspaceViewComponent.returnToList()` (visor), sus pruebas unitarias Angular y escenarios BDD; todos ellos entran en los pasos ya existentes del workflow.

## Pipeline actual (`.github/workflows/ci.yml`, sin cambios)

`permissions: contents: read` · `runs-on: ubuntu-latest` · `CHROME_BIN: /usr/bin/google-chrome`

| # | Etapa | Comando | Gate / criterio | Relación con U2 |
|---|---|---|---|---|
| 1 | Checkout | `actions/checkout@v4` | Código de la rama/PR | Incluye los cambios de U2 |
| 2 | Node | `actions/setup-node@v4` (node-version 22, cache npm) | Runtime fijado | Sin cambios para U2 |
| 3 | Install | `npm ci` | Dependencias reproducibles desde lockfile | Sin dependencias nuevas en U2 (Q2 = A de NFR Requirements y NFR Design) |
| 4 | Lint | `npm run lint` | ESLint (flat config) sin errores | Verifica componentes nuevos, extensiones y `WorkspaceViewComponent` |
| 5 | Format | `npm run format:check:all` | Prettier (`src/app/**/*.ts`, `server/**/*.{js,ts}`, `features/steps/**/*.ts`, configs, `package.json`, `angular.json`, CI) | Verifica archivos nuevos y modificados de U2 |
| 6 | BDD | `npx cucumber-js` | Escenarios Gherkin en español (`features/**`) en verde | Nuevos escenarios BDD de U2 (selección de Gate/aviso/comandos rápidos/estados) |
| 7 | Unit tests (Angular) | `npx ng test --watch=false --include='src/app/**/*.spec.ts'` | Karma + Jasmine sin fallos | Specs de `SystemStatusChip`, `GateChipGroup`, `ReviewArtifactButton`, `QuickCommandBar`, `WaitingNoticeBar`, `AgentTerminalHeader`, `TerminalWindow`, `WorkspaceViewComponent.returnToList` |
| 8 | Coverage (Angular, 80 % line floor) | `npx ng test --watch=false --code-coverage` | Genera cobertura Angular | La cobertura de U2 se mide aquí |
| 9 | Verify Angular coverage floor | `npm run verify:coverage` | Umbral 80 % de líneas (`karma.conf.cjs` + `scripts/check-coverage.mjs`) | U2 mantiene el piso sin tocar umbrales |
| 10 | Coverage (server, 80 % line floor) | `npm run test:server:coverage` | `node:test` con `--test-coverage-lines=80` sobre `server/**/*.ts` | U2 no modifica servidor; la suite de servidor sigue verde |
| 11 | Build Angular | `npm run build:app` | `ng build` produce `dist/app/browser` | Compila los componentes nuevos (`strictTemplates: true`) |
| 12 | Build CSS | `npm run build:css` | Tailwind compila `public/tailwind.css` | Usa tokens/clases existentes; sin CSS nuevo de pipeline |

### Mapa etapa → gate (NFR1 de U2)

| Gate de calidad | Etapas del pipeline | Evidencia esperada en U2 |
|---|---|---|
| Piso del 80 % de líneas en Angular y servidor | 8, 9 (Angular) y 10 (servidor) | Specs nuevas de componentes U2 y extensión de `TerminalWindow`; servidor sin cambios |
| BDD antes de implementar + TDD unitario por componente | 6 (BDD), 7 (Angular), 10 (servidor) | Escenarios Gherkin de U2 y specs por componente con happy path y ≥2 casos de error/borde |
| ESLint + Prettier | 4, 5 | Archivos nuevos/modificados de U2 conformes a `.prettierrc.json` y `eslint.config.js` |
| Builds (Angular y CSS) | 11, 12 | `npm run build:app` con `strictTemplates` en verde |
| Contrato C6 para U4 | 6, 7 | Nombres accesibles `Gate: {stage}`, `Responder: …`, `Revisar artefacto` y patrón del aviso conservados |
| Sin despliegue ni Playwright en CI | No hay etapas 13+ | Sin cambios en el workflow; Playwright sigue en local/U4 |

## Construcción y ejecución local

1. `npm start` → `prestart` ejecuta `npm run build:css` y `npm run build:app`; después `npm run build:server` (`tsc -p tsconfig.server.json`) y `node dist/server.js`.
2. El servidor escucha en `127.0.0.1:5600` (`PORT` configurable) y sirve la SPA en `/app/` y el visor en `/workspace`.
3. La verificación de cada Unit/checkpoint usa el comando aprobado en `verification-command.txt`:
   `npm run lint && npm run format:check:all && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app && npm run build:css`
4. Comprobación manual local de U2 con `npm start` en `/app/terminal`: estados del header (carga, sin sesión, sesión con/sin Gates, `Gate no detectado`, `Gate: error`), selección de Gate y `[Revisar artefacto]` (apertura en `/workspace` y «Volver» a `/app/terminal`), comandos rápidos y `Request Changes`, aviso accesible, y redimensionado de la ventana en los tres rangos (640–767, 768–1023, ≥1024 px).
5. La suite E2E con Playwright (U4) se ejecuta solo en local (`npx playwright test`); U2 no la añade a CI ni modifica el workflow.

## Estrategia de despliegue y rollback

| Aspecto | Decisión | Motivo |
|---|---|---|
| Estrategia de despliegue | Ninguna (sin despliegue): ejecución local con `npm start` | Herramienta local; `requirements.md` NFR6; `team.md ## Deployment` |
| Blue-green / canary / rolling | No aplican | No hay entornos desplegados ni tráfico que conmutar |
| Promoción de entornos | No hay promoción; el CI es efímero y solo de calidad | Un único entorno local |
| Rollback | Revertir el commit/PR en la rama del proyecto (GitHub Flow: rama de feature → PR a `main`); volver a ejecutar `npm start` con la versión anterior | No hay artefacto desplegado; el control de versiones es el mecanismo de rollback; los cambios de U2 son aditivos y no migran datos |
| Feature flags | No se introducen | Sin despliegue gradual |
| Gestión de artefactos | Sin repositorio de artefactos ni imágenes: el build vive en `dist/` y `public/tailwind.css` locales | Solo local |

## Secretos y configuración en CI/CD

- El workflow no usa secretos: `permissions: contents: read` y ningún paso de publicación/despliegue; no hay tokens de despliegue ni credenciales de nube.
- U2 no añade secretos, tokens ni configuración nueva: el token del visor (`config.token`) sigue siendo aleatorio por proceso, en memoria del servidor local, y solo se entrega en `GET /api/overview` a peticiones `sameOrigin`; no se usa en CI ni se persiste.
- Sin archivos de configuración nuevos para U2: la configuración del servidor vive en `server/infra/config.ts` y la del visor en `data/` (existente); no se añaden variables de entorno, secretos ni rotación.
- Convenciones de commit del equipo: Conventional Commits en español (`feat(ui): ...`, `test(ui): ...`); ningún PR se integra sin pasar los gates de `team.md ## Testing Posture` y `## Code Style`.
