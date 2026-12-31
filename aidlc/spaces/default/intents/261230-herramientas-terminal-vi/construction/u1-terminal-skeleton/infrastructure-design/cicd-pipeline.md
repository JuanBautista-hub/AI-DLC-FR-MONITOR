# Pipeline de CI/CD — Infrastructure Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/performance-design.md`, `security-design.md`, `scalability-design.md`, `reliability-design.md`, `observability-design.md`, `logical-components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/tech-stack-decisions.md` (NFR1.1–NFR1.4, NFR6.1, NFR6.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/infrastructure-design/infrastructure-design-questions.md` (Q2 = A, Q3 = A)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/delivery-planning/verification-command.txt` (comando de verificación aprobado)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md`

## Enfoque

U1 **no cambia el pipeline** (Q2 = A): se mantiene el único workflow existente `.github/workflows/ci.yml` (GitHub Actions, Node 22) que ejecuta gates de calidad en `pull_request` y push a `main`. No hay etapas de despliegue, empaquetado ni publicación de artefactos: la herramienta es solo local (`requirements.md` NFR6, `team.md ## Deployment`).

## Pipeline actual (`.github/workflows/ci.yml`, sin cambios)

`permissions: contents: read` · `runs-on: ubuntu-latest` · `CHROME_BIN: /usr/bin/google-chrome`

| # | Etapa | Comando | Gate / criterio |
|---|---|---|---|
| 1 | Checkout | `actions/checkout@v4` | Código de la rama/PR |
| 2 | Node | `actions/setup-node@v4` (node-version 22, cache npm) | Runtime fijado |
| 3 | Install | `npm ci` | Dependencias reproducibles desde lockfile |
| 4 | Lint | `npm run lint` | ESLint (flat config) sin errores |
| 5 | Format | `npm run format:check:all` | Prettier (`src/app/**/*.ts`, `server/**/*.{js,ts}`, `features/steps/**/*.ts`, configs, `package.json`, `angular.json`, CI) |
| 6 | BDD | `npx cucumber-js` | Escenarios Gherkin en español (`features/**`) en verde |
| 7 | Unit tests (Angular) | `npx ng test --watch=false --include='src/app/**/*.spec.ts'` | Karma + Jasmine sin fallos |
| 8 | Coverage (Angular, 80 % line floor) | `npx ng test --watch=false --code-coverage` | Genera cobertura Angular |
| 9 | Verify Angular coverage floor | `npm run verify:coverage` | Umbral 80 % de líneas (`karma.conf.cjs` + `scripts/check-coverage.mjs`) |
| 10 | Coverage (server, 80 % line floor) | `npm run test:server:coverage` | `node:test` con `--test-coverage-lines=80` sobre `server/**/*.ts` |
| 11 | Build Angular | `npm run build:app` | `ng build` produce `dist/app/browser` |
| 12 | Build CSS | `npm run build:css` | Tailwind compila `public/tailwind.css` |

### Mapa etapa → gate

| Gate de calidad (NFR1) | Etapas del pipeline |
|---|---|
| Piso del 80 % de líneas en Angular y servidor | 8, 9 (Angular) y 10 (servidor) |
| BDD antes de implementar + TDD unitario | 6 (BDD), 7 (Angular), 10 (servidor) |
| ESLint + Prettier | 4, 5 |
| Builds (Angular y CSS) | 11, 12 |
| Sin despliegue ni Playwright en CI | No hay etapas 13+; Playwright se añade en U4 como `devDependency` local (NFR6.4) |

## Construcción y ejecución local

1. `npm start` → `prestart` ejecuta `npm run build:css` y `npm run build:app`; después `npm run build:server` (`tsc -p tsconfig.server.json`) y `node dist/server.js`.
2. El servidor escucha en `127.0.0.1:5600` (`PORT` configurable) y sirve la SPA en `/app/`; la sesión PTY usa `node-pty` del sistema.
3. La verificación de cada Unit/checkpoint usa el comando de verificación aprobado en Delivery Planning (`verification-command.txt`), alineado con los gates de CI:
   `npm run lint && npm run format:check:all && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app && npm run build:css`
4. La suite E2E con Playwright (U4) se ejecuta solo en local con `npx playwright test`; no se añade a CI en esta primera versión.

## Estrategia de despliegue y rollback

| Aspecto | Decisión | Motivo |
|---|---|---|
| Estrategia de despliegue | Ninguna (sin despliegue): ejecución local con `npm start` | Herramienta local; `requirements.md` NFR6; Q2 = A |
| Blue-green / canary / rolling | No aplican | No hay entornos desplegados ni tráfico que conmutar |
| Promoción de entornos | No hay promoción; el CI es efímero y solo de calidad | Un único entorno local |
| Rollback | Revertir el commit/PR en la rama del proyecto (GitHub Flow: rama de feature → PR a `main`); volver a ejecutar `npm start` con la versión anterior | No hay artefacto desplegado; el control de versiones es el mecanismo de rollback |
| Feature flags | No se introducen | Sin despliegue gradual |
| Gestión de artefactos | Sin repositorio de artefactos ni imágenes: el build vive en `dist/` y `public/tailwind.css` locales | Solo local |

## Secretos y configuración en CI/CD

- El workflow no usa secretos: `permissions: contents: read` y ningún paso de publicación/despliegue; no hay tokens de despliegue ni credenciales de nube.
- El token del visor (`config.token`) es aleatorio por proceso, en memoria del servidor local, y solo se entrega en `GET /api/overview` a peticiones `sameOrigin`; no se usa en CI ni se persiste.
- Sin archivos de configuración nuevos para U1: la configuración del servidor vive en `server/infra/config.ts` y la del visor en `data/` (existente); no se añaden secretos ni rotación en CI/CD.
- Convenciones de commit del equipo: Conventional Commits en español (`feat(ui): ...`); ningún PR se integra sin pasar los gates de `team.md ## Testing Posture` y `## Code Style`.
