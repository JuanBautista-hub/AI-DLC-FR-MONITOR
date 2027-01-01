# Pipeline de CI/CD — Infrastructure Design (u3-window-tools)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/nfr-design/performance-design.md` (NFR5.1–NFR5.4; red existente, addons xterm, PiP sin red)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/nfr-design/security-design.md` (NFR2.1–NFR2.8; confinamiento, saneamiento, dependencias xterm)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/nfr-design/logical-components.md` (componentes lógicos, fronteras y recursos compartidos)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (componentes de UI y dependencias externas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/functional-design/functional-spec.md` (F1–F9, límites de U3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C6; C5 contrato de extensión de U3, C6 selectores E2E)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/nfr-requirements/tech-stack-decisions.md` (NFR1.1–NFR1.5, NFR6.1–NFR6.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/nfr-requirements/nfr-requirements-questions.md` (Q1 = A addons xterm; Q2 = A overlay de rutas)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/verification-command.txt` (comando de verificación aprobado)
- `.github/workflows/ci.yml` (workflow de calidad existente, leído completo: sin etapas de despliegue)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md` (scripts de build/pruebas y workflow existentes)

## Enfoque

U3 **no cambia el pipeline de CI/CD**: se mantiene el único workflow existente `.github/workflows/ci.yml` (GitHub Actions, `ubuntu-latest`, Node 22, `CHROME_BIN=/usr/bin/google-chrome`, `permissions: contents: read`) con gates de calidad en `pull_request` y push a `main`, sin etapas de despliegue, empaquetado ni publicación de artefactos. La herramienta es solo local (`requirements.md` NFR6; `team.md ## Deployment`). U3 aporta código Angular/modelos puros nuevos y ampliados, escenarios BDD y specs unitarias, y actualiza `package.json`/`package-lock.json` con los dos addons oficiales de xterm aprobados (Q1 = A: `@xterm/addon-search` y `@xterm/addon-serialize`), que se instalan en el paso existente `npm ci` a partir del lockfile y se empaquetan localmente en el build Angular (sin CDN ni paso nuevo de workflow).

## Pipeline actual (`.github/workflows/ci.yml`, sin cambios)

`permissions: contents: read` · `runs-on: ubuntu-latest` · `CHROME_BIN: /usr/bin/google-chrome`

| # | Etapa | Comando | Gate / criterio | Relación con U3 |
|---|---|---|---|---|
| 1 | Checkout | `actions/checkout@v4` | Código de la rama/PR | Incluye los cambios de U3 |
| 2 | Node | `actions/setup-node@v4` (node-version 22, cache npm) | Runtime fijado | Sin cambios para U3 |
| 3 | Install | `npm ci` | Dependencias reproducibles desde lockfile | Instala los dos addons nuevos del lockfile (`@xterm/addon-search`, `@xterm/addon-serialize`); sin CDN ni pasos nuevos; requiere `package-lock.json` actualizado y consistente |
| 4 | Lint | `npm run lint` | ESLint (flat config) sin errores | Verifica componentes nuevos/ampliados, modelos puros y `TerminalViewComponent` de U3 |
| 5 | Format | `npm run format:check:all` | Prettier (`src/app/**/*.ts`, `server/**/*.{js,ts}`, `features/steps/**/*.ts`, configs, `package.json`, `angular.json`, CI) | Verifica archivos nuevos y modificados de U3 (incluido `package.json`) |
| 6 | BDD | `npx cucumber-js` | Escenarios Gherkin en español (`features/**`) en verde | Nuevos escenarios BDD de U3 (modelos puros: rutas/indicador compacto/menús/comandos/búsqueda/acciones/copy) |
| 7 | Unit tests (Angular) | `npx ng test --watch=false --include='src/app/**/*.spec.ts'` | Karma + Jasmine sin fallos | Specs de `TerminalSearchBar`, `WindowMenu`, `MoreCommandsMenu`, `ConfirmationDialog` (ampliado), `AgentTerminalHeader`, `QuickCommandBar`, `TerminalXtermArea`, `TerminalWindow`, `TerminalViewComponent` y modelos puros de U3 |
| 8 | Coverage (Angular, 80 % line floor) | `npx ng test --watch=false --code-coverage` | Genera cobertura Angular | La cobertura de los archivos nuevos/ampliados de U3 se mide aquí |
| 9 | Verify Angular coverage floor | `npm run verify:coverage` | Umbral 80 % de líneas (`karma.conf.cjs` + `scripts/check-coverage.mjs`) | U3 mantiene el piso sin tocar umbrales ni `karma.conf.cjs` |
| 10 | Coverage (server, 80 % line floor) | `npm run test:server:coverage` | `node:test` con `--test-coverage-lines=80` sobre `server/**/*.ts` | U3 no modifica servidor; la suite de servidor existente sigue verde |
| 11 | Build Angular | `npm run build:app` | `ng build` produce `dist/app/browser` | Compila los componentes nuevos/ampliados con `strictTemplates: true` y empaqueta localmente los addons xterm importados por `TerminalXtermArea` |
| 12 | Build CSS | `npm run build:css` | Tailwind compila `public/tailwind.css` | Usa tokens/clases existentes (incluidos estilos del overlay/barra compacta/menús/diálogo); sin CSS nuevo de pipeline |

### Mapa etapa → gate (NFR1 y NFR6 de U3)

| Gate de calidad | Etapas del pipeline | Evidencia esperada en U3 |
|---|---|---|
| Piso del 80 % de líneas en Angular y servidor | 8, 9 (Angular) y 10 (servidor) | Specs nuevas/ampliadas de U3 y BDD; servidor sin cambios; cobertura de U3 medida por Karma sin rebajar umbrales |
| BDD antes de implementar + TDD unitario por componente | 6 (BDD), 7 (Angular), 10 (servidor) | Escenarios Gherkin de U3 escritos antes de implementar (modelos puros sin Angular) y specs por componente nuevo/ampliado con happy path y ≥2 casos de error/borde |
| ESLint + Prettier | 4, 5 | Archivos nuevos/modificados de U3 conformes a `.prettierrc.json` y `eslint.config.js` (comillas simples, `;`, 2 espacios, 120 columnas, LF) |
| Builds (Angular y CSS) | 11, 12 | `npm run build:app` con `strictTemplates` en verde y addons empaquetados localmente; `npm run build:css` en verde |
| Contrato C6 para U4 | 6, 7 | Nombres accesibles de U3: `Menú de ventana`, `Más comandos`, `Buscar en la salida de la terminal` (placeholder `Buscar en la salida...`), `Cerrar búsqueda`, `Detener sesión` (diálogo); selectores de U1/U2 (`agent-terminal-toggle`, `agent-terminal-panel`, `gate-chip`, aviso, comandos rápidos, `Revisar artefacto`) sin cambios |
| Dependencias y lockfile reproducibles (Q1 = A) | 3, 11 | `package.json`/`package-lock.json` con solo `@xterm/addon-search` y `@xterm/addon-serialize` como altas runtime; `npm ci` y build en verde sin CDN |
| Contratos y seguridad | 4, 6, 7 | Sin `HttpClient`/`fetch` directo, `innerHTML`/`bypassSecurityTrust`, almacenamiento/telemetría en U3; copy exacto y confinamiento de rutas verificados por BDD/specs |
| Sin despliegue ni Playwright en CI | No hay etapas 13+ | Sin cambios en el workflow; Playwright sigue en local/U4; sin etapas de despliegue |

## Construcción y ejecución local

1. `npm ci` (instala las dependencias del lockfile, incluidos los addons xterm) y `npm start` → `prestart` ejecuta `npm run build:css` y `npm run build:app`; después `npm run build:server` (`tsc -p tsconfig.server.json`) y `node dist/server.js`.
2. El servidor escucha en `127.0.0.1:5600` (`PORT` configurable) y sirve la SPA en `/app/` y el visor en `/workspace`.
3. La verificación de cada Unit/checkpoint usa el comando aprobado en `verification-command.txt`:
   `npm run lint && npm run format:check:all && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app && npm run build:css`
4. Comprobación manual local de U3 con `npm start` en `/app/terminal`:
   - **Búsqueda**: abrir con `Ctrl+F` y con `[⋮] > Buscar en la terminal` (solo con sesión); escribir término con coincidencias (contador `{i} de {N}` y resaltado), `Siguiente`/`Enter` y `Anterior`/`Shift+Enter` con salto circular; término sin coincidencias (`0 resultados`); `Escape`/`Cerrar búsqueda` limpia resaltado y enfoca xterm; sin sesión `Ctrl+F` se ignora y la opción está deshabilitada con tooltip; error de búsqueda simulado muestra `No se pudo inicializar la búsqueda en la terminal.` sin bloquear la terminal.
   - **Rutas**: salida con ruta del proyecto → clic y activación por teclado (`Tab` al control superpuesto, `Enter`/`Espacio`) abren `/workspace?path=…&returnTo=/terminal` y «Volver» regresa a `/app/terminal`; ruta fuera del proyecto/escape no es activable/no abre; ruta inexistente o fallo de navegación muestra `No se pudo abrir la ruta indicada.`; la sesión PTY sigue activa.
   - **Menús**: `[⋮]` abre `Menú de ventana` con las cinco acciones; `[...]` abre `Más comandos` con `Done`, `Go`, `aidlc --doctor`, `/aidlc --status`, `/aidlc --version` y `Park`; solo un menú a la vez; flechas/`Enter`/`Espacio`/`Escape` y retorno de foco al disparador; sin sesión acciones deshabilitadas con sus tooltips y `[...]` deshabilitado; `Escape` no deja menús abiertos.
   - **Herramientas**: `Exportar buffer` descarga `.txt` local y anuncia `Buffer exportado como archivo .txt.`; `Copiar selección` con y sin selección anuncia `Selección copiada al portapapeles.` / `No hay texto seleccionado para copiar.`; permiso de portapapeles bloqueado muestra la alerta exacta; `Limpiar terminal` borra vista/scrollback manteniendo la sesión y anuncia `Terminal limpia. La sesión sigue activa.`; ninguna acción detiene el PTY.
   - **Detener/cerrar**: menú `Detener sesión` y `[x]` con sesión abren el diálogo con título/mensaje/botones exactos y foco inicial en `Cancelar`; `Escape`/`Cancelar` no detienen y devuelven foco al disparador; confirmar detiene y deja la ventana abierta en vacío (menú) o la oculta y enfoca `agent-terminal-toggle` (`[x]`); fallo simulado de `stop` mantiene el diálogo con `No se pudo detener la sesión. La sesión sigue activa.`, foco en el botón primario y reintento/cancelación; `[x]` sin sesión oculta de inmediato sin diálogo y enfoca el botón robot.
   - **Ventana/PiP**: `[-]` minimiza a barra compacta (título, chip, indicador exacto de Gate, `[^]`), foco en `[^]`, sesión/xterm intactos; `[^]` restaura y enfoca `[-]`; `[#]`/`[<>]` maximiza/restaura con `FitAddon` y foco en el botón; `[PiP]` con navegador compatible abre un espejo de solo lectura actualizado y cierra/refleja estado; sin `documentPictureInPicture` se muestra deshabilitado con el tooltip exacto y la terminal sigue operativa; fallo de apertura muestra la alerta genérica.
   - **Responsive/foco**: anchos 640–767, 768–1023 y ≥1024 px; foco visible y orden lógico (fila 1: `[> Iniciar]`, título, chip, `[-]`, `[#]`, `[PiP]`, `[x]`, `[⋮]`; después fila 2 y barras); sin media queries de viewport; contraste AA en claro/oscuro; comprobar que el foco/teclado no queda atrapado en xterm.
5. La suite E2E con Playwright (U4) se ejecuta solo en local (`npx playwright test`); U3 no la añade a CI ni modifica el workflow. U3 conserva los selectores C6 que U4 consume.

## Estrategia de despliegue y rollback

| Aspecto | Decisión | Motivo |
|---|---|---|
| Estrategia de despliegue | Ninguna (sin despliegue): ejecución local con `npm ci`/`npm start` | Herramienta local; `requirements.md` NFR6; `team.md ## Deployment` |
| Blue-green / canary / rolling | No aplican | No hay entornos desplegados ni tráfico que conmutar |
| Promoción de entornos | No hay promoción; el CI es efímero y solo de calidad | Un único entorno local |
| Rollback | Revertir el commit/PR en la rama del proyecto (GitHub Flow: rama de feature → PR a `main`), incluyendo `package.json`/`package-lock.json`, y volver a ejecutar `npm ci`/`npm start` con la versión anterior; si los addons causaran un problema, el revert del lockfile restaura el árbol de dependencias previo | No hay artefacto desplegado ni datos migrados; el control de versiones es el mecanismo de rollback; los cambios de U3 son aditivos |
| Feature flags | No se introducen | Sin despliegue gradual; las degradaciones de PiP/búsqueda/portapapeles/descarga se controlan por detección de API en runtime |
| Gestión de artefactos | Sin repositorio de artefactos ni imágenes: el build vive en `dist/` y `public/tailwind.css` locales; los addons se resuelven desde `node_modules` instalado por `npm ci` desde el lockfile | Solo local; sin publicación |
| Verificación de dependencias | `npm ci` en CI y local debe completarse; si el registro npm no está disponible en el entorno, Code Generation se detiene y reporta la brecha sin cambiar de librería | Q1 = A y `security-design.md` NFR2.8; evita builds no reproducibles |

## Secretos y configuración en CI/CD

- El workflow no usa secretos: `permissions: contents: read` y ningún paso de publicación/despliegue; no hay tokens de despliegue ni credenciales de nube. `npm ci` usa el registro público por defecto del proyecto y el lockfile; no requiere secretos nuevos ni configuración de autenticación adicional.
- U3 no añade secretos, tokens ni configuración nueva: el token del visor (`config.token`) sigue siendo aleatorio por proceso, en memoria del servidor local, y solo se entrega en `GET /api/overview` a peticiones `sameOrigin`; no se usa en CI ni se persiste. La exportación `.txt` y la copia al portapapeles son locales y no usan credenciales; el PiP no usa red ni secretos.
- Sin archivos de configuración nuevos para U3: la configuración del servidor vive en `server/infra/config.ts` y la del visor en `data/` (existente); no se añaden variables de entorno, secretos ni rotación. Las únicas altas son las dos dependencias runtime de xterm en `package.json`/`package-lock.json` aprobadas en Q1 = A.
- Convenciones de commit del equipo: Conventional Commits en español (`feat(ui): ...`, `test(ui): ...`, `docs(aidlc): ...`); ningún PR se integra sin pasar los gates de `team.md ## Testing Posture` y `## Code Style`.
