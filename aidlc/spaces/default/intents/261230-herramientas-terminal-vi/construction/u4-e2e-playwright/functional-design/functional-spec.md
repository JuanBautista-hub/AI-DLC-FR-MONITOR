# Especificación funcional — Functional Design (u4-e2e-playwright)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` (U4 `u4-e2e-playwright`, kind `library`, complejidad S, entregable `TerminalE2ETestBase`; límites, pruebas y CI intactos)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md` (US8.1 → U4 vía interfaz; interfaz local, no runtime)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US8.1; AC8.1.1–AC8.1.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR8, NFR1, NFR6; preguntas abiertas de diseño sobre configuración de Playwright)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (`TerminalE2ETestBase`, entregable de pruebas no-runtime)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C6: selectores/testids/nombres accesibles, flujo crítico y fallo por navegador/servidor ausentes)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/functional-design/entities.md` (E2EFixtureProject, E2EEnvironment, E2EPrerequisiteCheck)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/functional-design/rules.md` (BR1.1–BR4.2)

## Propósito y alcance de esta unidad

Esta especificación describe el comportamiento de la Unit `u4-e2e-playwright` (kind `library`, complejidad S): el entregable de pruebas no-runtime `TerminalE2ETestBase`, consistente en una suite local de Playwright (`@playwright/test` como `devDependency`) que recorre en un navegador real el flujo crítico de `/app/terminal`: abrir la ventana del agente, iniciar con un lanzador permitido, ver la sesión en xterm, observar el aviso de espera/Gate pendiente y responder o revisar el artefacto. La suite es ejecutable solo en local (Chrome/Edge del sistema y servidor local del visor), no se ejecuta en CI y no modifica el workflow ni los gates existentes. No añade código de runtime ni cambia el comportamiento de la aplicación.

**Historias que implementa U4:** US8.1 completa (AC8.1.1 feliz, AC8.1.2 error/borde por falta de navegador o servidor, AC8.1.3 borde CI intacto sin Playwright, AC8.1.4 calidad/CI con los gates existentes).

**Límites:**

- No se modifica `src/` ni `server/` ni el bundle de la aplicación: la suite vive fuera (`e2e/` + `playwright.config.ts`) y no es importada por runtime.
- No se modifica `.github/workflows/ci.yml` ni se añade Playwright al CI; los gates de lint, formato, BDD, unitarias/cobertura Angular y servidor (piso 80 %) y builds siguen intactos.
- No se añaden dependencias de runtime; solo `@playwright/test` como `devDependency` (y su actualización de `package.json`/`package-lock.json`) y un script local opcional `test:e2e`.
- No se descargan ni instalan navegadores automáticamente (`playwright install` no es requisito): se usa el Chrome/Edge instalado en el sistema; si falta, la suite falla con causa clara (BR1.2).
- No se usan servicios externos, túneles ni el árbol `aidlc/` real del operador para el fixture; la suite usa un fixture sintético propio (BR2.1).

**Términos:**

- **`TerminalE2ETestBase`**: entregable de pruebas de U4 (configuración Playwright, fixture, pruebas del flujo crítico y helpers locales).
- **Fixture E2E (`E2EFixtureProject`)**: proyecto local sintético versionado en el repositorio con un árbol `aidlc/` que declara un intent activo y un Gate pendiente (`[?]`) con un artefacto existente; el servidor de la suite lo usa como `PROJECT_ROOT`/`AIDLC_ROOT`.
- **Servidor de la suite**: proceso local del visor arrancado por Playwright sobre un puerto dedicado (por defecto `127.0.0.1:5617`) con el entorno del fixture; se detiene al terminar.
- **Prerequisito**: comprobación previa de navegador del sistema (Chrome/Edge) y servidor local del visor (arranque/respuesta); si falla, la suite se detiene con un mensaje claro en español (BR1.1/BR1.2).
- **Lanzador permitido determinista**: `Otro (solo terminal)` (comando vacío permitido, solo shell), que no depende de que `opencode`/`claude`/`kiro-cli` estén instalados y cuyo botón accesible es `Iniciar con Otro (solo terminal)` (C6).

## Flujos de uso

### F1 — Preparación local y comprobación de prerequisitos (AC8.1.1, AC8.1.2)

1. El operador ejecuta la suite desde la raíz del workspace con `npx playwright test` o `npm run test:e2e` (script local que invoca Playwright; BR3.4). No se requieren variables de entorno obligatorias: los valores por defecto son `baseUrl = http://127.0.0.1:5617`, `port = 5617`, `browserChannel = chrome`, `headless = true`, `serverStartTimeoutMs = 180000`, `actionTimeoutMs = 15000` (E2EEnvironment). Opcionalmente `E2E_PORT`/`E2E_BASE_URL` ajustan puerto/URL y `E2E_BROWSER_CHANNEL=msedge` usa Edge.
2. Playwright carga `playwright.config.ts`, prepara el servidor local de la suite con el entorno del fixture (`PROJECT_ROOT=<fixture>/project`, `AIDLC_ROOT=<fixture>/project/aidlc`, `PORT=<port>`, sin vigilancia de archivos si procede; BR2.2) y espera a que el servidor esté listo.
   - Si el servidor no arranca, el puerto está ocupado o no responde en `baseUrl`, la comprobación de prerequisitos falla con `status = missing-server` y un mensaje claro en español que nombra la URL y la acción recomendada (iniciar/liberar el servidor local), sin trazas crudas ni JSON (BR1.1, AC8.1.2).
   - Si el fixture o el servidor fallan antes de tiempo, la suite no ejecuta las aserciones funcionales y termina con error legible.
3. Antes de las aserciones funcionales, la suite comprueba el navegador del canal configurado (Chrome por defecto, Edge si `E2E_BROWSER_CHANNEL=msedge`): si no está instalado o no puede lanzarse, falla con `status = missing-browser` y mensaje claro que nombra el navegador y cómo resolverlo (instalar Chrome/Edge o ajustar `E2E_BROWSER_CHANNEL`), sin descargar ni instalar navegadores (BR1.2, AC8.1.2).
4. Cada escenario crea un contexto/página nuevos de Playwright, sin reutilizar estado persistido entre pruebas; los artefactos de prueba (traces/screenshots si se activan) quedan bajo `test-results/` sin secretos (BR2.3).
5. La suite no toca el árbol `aidlc/` ni los datos del proyecto real del operador: usa el fixture sintético versionado (`e2e/fixtures/project` o equivalente), que contiene un `aidlc-state.md` con `active-intent`, `## Stage Progress` con una etapa en `[?]` (`pendingGateStage`) y el archivo de artefacto existente con contenido estable sin secretos ni datos personales (BR2.1).
6. El fixture es de solo lectura durante la suite: las aserciones no escriben archivos en él ni en `src/`/`server/`; al terminar, Playwright detiene el servidor arrancado por la suite y no quedan procesos ni archivos temporales fuera de `test-results/` (BR2.2, BR2.3).

### F2 — Flujo crítico E2E en navegador real (AC8.1.1)

La prueba del flujo crítico usa exclusivamente los selectores/roles/nombres accesibles y testids del contrato C6 (BR3.1) y esperas deterministas de Playwright (`expect(locator)...`, sin `waitForTimeout` ni atajos por API; BR3.3):

1. **Abrir `/app/terminal`**: navegar a la ruta local del visor (`/app/terminal` en `baseUrl`) y comprobar que el botón robot `[data-testid="agent-terminal-toggle"]` (aria-label `Terminal del agente`) y/o la ventana del agente están disponibles; pulsar el botón robot si la ventana no está ya abierta y verificar que el panel `[data-testid="agent-terminal-panel"]` es visible.
2. **Iniciar sesión**: pulsar el botón `[> Iniciar]` (`role=button`, name `Iniciar sesión de terminal`), esperar el menú de lanzadores y elegir la opción permitida `Otro (solo terminal)` (`role=button`, name `Iniciar con Otro (solo terminal)`) — lanzador permitido con comando vacío que solo abre shell y no depende de agentes externos instalados (BR3.2).
3. **Ver la sesión en la terminal**: esperar a que el área `main[aria-label="Salida de la terminal"]` muestre la sesión activa (contenedor/área xterm visible y operativa tras el inicio correcto); la ventana refleja la sesión activa (controles de ventana/estado disponibles) y la sesión PTY permanece abierta.
4. **Observar el aviso de espera/Gate**: con el Gate pendiente del fixture detectado y la sesión activa, comprobar:
   - el chip de Gate con `role=button` y nombre `Gate: {pendingGateStage}` visible y con `aria-pressed="true"` (seleccionado por defecto al ser el primero);
   - la barra de aviso `role=status` con `aria-live="polite"` visible con el texto exacto `El agente espera tu respuesta: Approve / Request Changes` (un solo Gate pendiente en el fixture);
   - el botón `Revisar artefacto` habilitado (el fixture tiene `artifactPath` existente) y los comandos rápidos habilitados con sesión + Gate.
5. **Responder y revisar el artefacto** (la prueba cubre ambos caminos del flujo crítico C6):
   - **Responder**: pulsar `Responder: Approve` (`role=button`, name `Responder: Approve`); comprobar la confirmación `Respuesta enviada: Approve` en la región `aria-live="polite"` (toast de `TerminalFeedback`) y que la sesión sigue activa (la terminal y los controles permanecen).
   - **Revisar artefacto**: pulsar `Revisar artefacto` (`role=button`, name `Revisar artefacto`; el nombre accesible habilitado es `Revisar artefacto de {pendingGateStage}`, que casa como subcadena con el selector C6); comprobar que la URL navega a `/workspace` con los parámetros `path=<artifactPath del fixture>` y `returnTo=/terminal` y que el visor muestra el contenido del artefacto del fixture (el texto sintético estable es visible).
6. Si cualquier paso no alcanza el estado esperado dentro de `actionTimeoutMs`, la prueba falla mostrando el paso incumplido y el estado observado (sin ocultar el error), y la ejecución termina sin modificar el proyecto, el fixture ni el CI (BR3.2).

### F3 — Fallos de prerequisitos con causa clara (AC8.1.2)

1. **Navegador ausente o no lanzable**: la suite no ejecuta el flujo crítico y falla antes de las aserciones con un mensaje en español que identifica el canal/navegador (`Chrome` o `Edge`) como causa y sugiere instalar el navegador o cambiar `E2E_BROWSER_CHANNEL`; no intenta descargar navegadores ni modificar el entorno.
2. **Servidor ausente, sin respuesta o puerto ocupado**: la suite falla antes de las aserciones con un mensaje en español que identifica la URL/puerto y sugiere iniciar/liberar el servidor local; no se queda esperando indefinidamente (respeta `serverStartTimeoutMs`/timeout de Playwright).
3. **Ausencia de causas crudas**: los mensajes de prerequisito no muestran trazas crudas, JSON de error ni secretos; el detalle técnico puede quedar en los artefactos de Playwright bajo `test-results/`.
4. **Sin cambios de CI**: ninguno de estos fallos altera `.github/workflows/ci.yml` ni los gates existentes (BR1.3, BR4.2).

### F4 — Ejecución local y CI intacto (AC8.1.3, AC8.1.4)

1. La suite se ejecuta solo en local (`npx playwright test` o `npm run test:e2e`); el workflow de CI actual (instalación `npm ci`, lint, formato, BDD, unitarias/cobertura Angular y servidor con piso 80 %, builds de Angular y CSS) no añade ningún paso de Playwright ni cambia sus comandos/umbrales (BR1.3, BR4.2).
2. `@playwright/test` se declara como `devDependency` en `package.json` y se refleja en `package-lock.json`; no se añade ninguna dependencia de runtime ni cambia el bundle/servidor (BR4.1).
3. `npm ci` en CI sigue siendo reproducible y no descarga navegadores para Playwright (no hay `playwright install` en el workflow); la suite no se ejecuta en CI en esta primera versión.
4. Los archivos de la suite (`e2e/`, `playwright.config.ts`, fixture sintético y script local) se formatean conforme a la configuración del proyecto (Prettier) y documentan en su propio README o en el resumen de la unidad los prerequisitos y comandos de ejecución local, sin modificar archivos previos del proyecto ni el workflow (BR4.2).

## Máquinas de estado

### Ejecución de la suite y prerequisitos

```mermaid
stateDiagram-v2
    [*] --> Preparando
    Preparando --> ServidorListo: servidor local del fixture arranca y responde en baseUrl
    Preparando --> FaltaServidor: no arranca, no responde o puerto ocupado
    ServidorListo --> NavegadorListo: canal Chrome/Edge disponible y lanzable
    ServidorListo --> FaltaNavegador: canal no disponible o fallo de lanzamiento
    NavegadorListo --> FlujoCritico: prerequisitos ok
    ServidorListo --> FaltaNavegador: fallo antes de aserciones
    Preparando --> FaltaNavegador: canal no disponible
    FlujoCritico --> Aprobado: todos los pasos y aserciones OK
    FlujoCritico --> FalloFlujo: paso o aserción incumplida
    FaltaServidor --> [*]: error claro de prerequisito
    FaltaNavegador --> [*]: error claro de prerequisito
    Aprobado --> [*]: servidor detenido y artefactos en test-results
    FalloFlujo --> [*]: servidor detenido y artefactos en test-results
```

<!-- Respaldo textual: la suite pasa de Preparando a ServidorListo si el servidor local del fixture arranca y responde; si no, termina en FaltaServidor con error claro. Con servidor listo comprueba el navegador; si falta, termina en FaltaNavegador con error claro. Con ambos prerequisitos ok ejecuta el FlujoCritico, que termina en Aprobado o FalloFlujo; en todos los casos se detiene el servidor arrancado y los artefactos quedan en test-results. -->

### Estados de la comprobación de prerequisitos (`E2EPrerequisiteCheck.status`)

| Estado | Condición | Consecuencia |
|---|---|---|
| `ok` | `browserAvailable = true` y `serverReachable = true` | Se ejecuta el flujo crítico (F2) |
| `missing-browser` | El canal Chrome/Edge configurado no está disponible o no puede lanzarse | Fallo claro antes del flujo crítico con mensaje en español (BR1.2, AC8.1.2) |
| `missing-server` | El servidor local del fixture no arranca, no responde en `baseUrl` o el puerto está ocupado | Fallo claro antes del flujo crítico con mensaje en español (BR1.1, AC8.1.2) |

## Modelo entidad-relación (derivado de `entities.md`)

```mermaid
erDiagram
    E2E_ENVIRONMENT ||--|| E2E_FIXTURE_PROJECT : configura
    E2E_ENVIRONMENT ||--|| E2E_PREREQUISITE_CHECK : evalua
    E2E_FIXTURE_PROJECT {
        string projectRoot
        string aidlcRoot
        string intentSlug
        string activeIntent
        string pendingGateStage
        string artifactPath
        boolean artifactExists
        string artifactContent
    }
    E2E_ENVIRONMENT {
        string baseUrl
        int port
        string browserChannel
        boolean headless
        int serverStartTimeoutMs
        int actionTimeoutMs
    }
    E2E_PREREQUISITE_CHECK {
        string browserChannel
        string serverUrl
        boolean browserAvailable
        boolean serverReachable
        string status
        string message
    }
```

<!-- Respaldo textual: E2EEnvironment (baseUrl, port, browserChannel, headless, timeouts) configura el E2EFixtureProject (projectRoot, aidlcRoot, intentSlug, activeIntent, pendingGateStage, artifactPath, artifactExists, artifactContent) y se evalúa mediante E2EPrerequisiteCheck (browserChannel, serverUrl, browserAvailable, serverReachable, status, message). -->

## Resumen de reglas (derivado de `rules.md`)

| Regla | Resumen | AC/FR |
|---|---|---|
| BR1.1 | Comprobar servidor local del visor antes del flujo crítico; fallo claro con URL/acción si falta o no responde | AC8.1.2; FR8.2, FR8.3; NFR6 |
| BR1.2 | Usar Chrome/Edge del sistema (canal configurable) sin descargar navegadores; fallo claro si falta | AC8.1.2; FR8.2, FR8.3; NFR6 |
| BR1.3 | Playwright solo local y `@playwright/test` como devDependency; CI actual intacto sin pasos ni cambios de gates | AC8.1.3, AC8.1.4; FR8.1, FR8.3; NFR1 |
| BR2.1 | Fixture sintético estático con intent activo, Gate pendiente y artefacto existente; sin secretos ni escrituras | AC8.1.1; FR8.2; C6 |
| BR2.2 | Servidor local propio en puerto dedicado con entorno del fixture, arranque/parada y sin tocar el proyecto real | AC8.1.2; FR8.2, FR8.3; NFR6 |
| BR2.3 | Contexto de navegador limpio por prueba; artefactos solo en `test-results/` | NFR1, NFR6; FR8.3 |
| BR3.1 | Solo selectores/roles/nombres accesibles/testids del contrato C6 | AC8.1.1; FR8.2; C6 |
| BR3.2 | Flujo crítico completo: `/app/terminal` → iniciar con `Otro (solo terminal)` → sesión xterm → Gate/aviso → Approve → revisar artefacto en `/workspace` | AC8.1.1; FR8.2; C6 |
| BR3.3 | Auto-waiting de Playwright; sin sleeps fijos ni atajos por API | AC8.1.1; FR8.2; NFR6 |
| BR3.4 | Comando local `npx playwright test`/`npm run test:e2e` sin servicios externos ni variables obligatorias | AC8.1.1, AC8.1.2; FR8.2, FR8.3 |
| BR4.1 | Entregable no-runtime fuera del bundle; `@playwright/test` solo devDependency; sin cambios de runtime | AC8.1.1, AC8.1.3; FR8.1, FR8.3 |
| BR4.2 | Convenciones del proyecto y CI intacto; documentación local de prerequisitos/ejecución | AC8.1.3, AC8.1.4; FR8.3; NFR1, NFR6 |

## Decisiones de diseño funcional

- **Navegador del sistema, sin descargas**: se usa Chrome o Edge instalado en la máquina (canal `chrome` por defecto; `E2E_BROWSER_CHANNEL=msedge` para Edge), coherente con el supuesto de disponibilidad local de Chrome/Edge y con la prohibición de servicios/descargas externas (FR8.3, NFR6); si no está disponible, fallo claro de prerequisito (AC8.1.2).
- **Fixture sintético aislado y servidor propio en puerto dedicado**: la suite no depende del intent real ni modifica el árbol `aidlc/` del operador; arranca el servidor local con `PROJECT_ROOT`/`AIDLC_ROOT`/`PORT` apuntando a un fixture versionado con un Gate pendiente y su artefacto, y lo detiene al terminar. Esto hace determinista el aviso/Gate y `[Revisar artefacto]` y cumple la pregunta abierta de configuración Playwright (navegador, puerto y datos de prueba a criterio del diseño).
- **Lanzador determinista `Otro (solo terminal)`**: es un lanzador permitido (comando vacío, solo shell), no exige CLIs de agente instalados y su botón `Iniciar con Otro (solo terminal)` está en C6; el flujo crítico sigue pasando por el backend real de allowlist/PTY y la UI de U1/U2.
- **Doble camino de cierre del flujo crítico**: la prueba responde con `Approve` (verifica confirmación `Respuesta enviada: Approve` en `aria-live`) y además abre `Revisar artefacto` (verifica navegación a `/workspace?path=<artifactPath>&returnTo=/terminal` y visualización del artefacto), cubriendo el "responde o revisa el artefacto" de AC8.1.1 sin dejar el flujo a medias.
- **Solo local, CI intacto**: sin pasos de Playwright en `.github/workflows/ci.yml`; `@playwright/test` solo `devDependency` (y script local opcional `test:e2e`); archivos de la suite fuera del bundle (`e2e/`, `playwright.config.ts`), sin imports desde `src/`/`server/`. Los archivos previos del proyecto no se tocan.
- **Prerequisitos con mensajes en español**: los fallos por navegador/servidor se detectan antes de las aserciones funcionales y muestran causa y acción recomendada sin trazas crudas ni secretos.

## Assumptions & Open Questions

- Se asume que la máquina local tiene Chrome o Edge instalado (supuesto de `requirements.md`) y que `npm ci`/`npm install` puede instalar `@playwright/test` como devDependency; si no hay navegador o falla el arranque del servidor, aplican BR1.1/BR1.2 con fallo claro (AC8.1.2).
- Se asume que el servidor local puede arrancarse con el entorno del fixture (`PROJECT_ROOT`, `AIDLC_ROOT`, `PORT`; comportamiento existente de `server/infra/config.ts`) usando el build local (`npm start`/`node dist/server.js`); la implementación concreta del arranque (webServer de Playwright o helper local) se decide en NFR/Code Generation sin cambiar el comportamiento aquí especificado.
- El contenido exacto del fixture (slug del intent sintético, etapa pendiente y texto del artefacto) y los textos exactos de los mensajes de prerequisito se fijan en Code Generation dentro de estas reglas, sin usar datos reales del usuario ni secretos.
- No hay preguntas abiertas que requieran decisión de la persona en Functional Design; la configuración de Playwright (navegador, puerto y datos de prueba) estaba delegada al diseño en `requirements.md`/`stories.md`.
