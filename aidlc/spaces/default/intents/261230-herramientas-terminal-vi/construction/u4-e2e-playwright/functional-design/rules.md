# Reglas de negocio — Functional Design (u4-e2e-playwright)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR8, NFR1, NFR6; preguntas abiertas de diseño)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US8.1; AC8.1.1–AC8.1.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` y `unit-of-work-story-map.md` (U4 `u4-e2e-playwright`, `library`, S; `TerminalE2ETestBase`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (`TerminalE2ETestBase`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C6: selectores, flujo crítico y fallo de prerequisitos)

## Reglas de negocio (fuente de verdad)

```yaml
rules:
  - id: BR1.1
    statement: "La suite comprueba antes de ejecutar el flujo crítico que el servidor local del visor responde en la URL base configurada; si no arranca, no responde o el puerto está ocupado, la suite falla con un mensaje claro en español que nombra la URL y la acción recomendada (iniciar el servidor local o liberar el puerto) sin dejar la ejecución colgada."
    category: validation
    applies_to: "E2EPrerequisiteCheck; configuración/arranque del servidor de la suite; pruebas E2E"
    trigger: "Se ejecuta Playwright (`npx playwright test` o `npm run test:e2e`) antes de las aserciones del flujo crítico"
    logic: "IF el servidor local del fixture arranca y responde en baseUrl THEN serverReachable=true y continuar; ELSE serverReachable=false, status='missing-server' y fallar con el mensaje de causa y acción recomendada (sin trazas crudas ni JSON)."
    violation: "La suite se detiene antes del flujo crítico con un error de prerequisito legible; no se ejecutan aserciones funcionales ni se modifica el proyecto/CI."
    source: "FR8.2, FR8.3, NFR6; AC8.1.2"

  - id: BR1.2
    statement: "La suite usa un navegador Chrome o Edge instalado en el sistema local (canal 'chrome' por defecto; 'msedge' mediante E2E_BROWSER_CHANNEL), sin descargar ni instalar navegadores; si el canal no está disponible o no puede lanzarse, falla con un mensaje claro en español que indica el navegador que falta y cómo resolverlo."
    category: validation
    applies_to: "E2EEnvironment.browserChannel; E2EPrerequisiteCheck; configuración de Playwright"
    trigger: "Se inicia la ejecución de Playwright antes de las aserciones del flujo crítico"
    logic: "IF el navegador del canal configurado está instalado y puede lanzarse THEN browserAvailable=true; ELSE browserAvailable=false, status='missing-browser' y fallar con un mensaje que nombra Chrome/Edge y la acción recomendada, sin ejecutar descargas ni instalar paquetes."
    violation: "La suite falla con causa clara de navegador faltante; no intenta `playwright install` ni modifica el entorno."
    source: "FR8.2, FR8.3, NFR6; AC8.1.2; supuesto de disponibilidad de Chrome/Edge locales"

  - id: BR1.3
    statement: "Playwright es una suite local de desarrollo: '@playwright/test' se declara como devDependency y la suite nunca se ejecuta en el workflow de CI actual; '.github/workflows/ci.yml' no se modifica y sus gates existentes (lint, formato, BDD, unitarias/cobertura Angular y servidor con piso del 80 % de líneas, builds) permanecen intactos."
    category: constraint
    applies_to: "package.json (devDependencies/scripts); configuración de Playwright; .github/workflows/ci.yml"
    trigger: "Se integra U4 y se ejecuta el workflow de CI existente o la suite local"
    logic: "IF se ejecuta el workflow existente THEN no existe ningún paso de Playwright ni cambio en sus gates; IF se ejecuta la suite local THEN usa devDependencies y no altera el bundle/runtime de la aplicación ni el CI."
    violation: "Cualquier cambio en el workflow que añada Playwright o debilite sus gates incumple la regla y bloquea la integración."
    source: "FR8.1, FR8.3, NFR1; AC8.1.3, AC8.1.4"

  - id: BR2.1
    statement: "La suite dispone de un proyecto fixture estático y sintético (E2EFixtureProject) con un árbol aidlc que define un intent activo y un Gate pendiente ([?]) en '## Stage Progress', con un artefacto existente y contenido estable; el fixture no contiene secretos, tokens ni datos personales y no se modifica durante la suite."
    category: constraint
    applies_to: "e2e/fixtures/project (E2EFixtureProject); servidor local de la suite"
    trigger: "Se prepara el entorno de la suite E2E"
    logic: "IF la suite se ejecuta THEN el servidor local arranca con PROJECT_ROOT/AIDLC_ROOT apuntando al fixture; el estado leído expone el intent y el Gate pendiente con artifactPath existente; las aserciones no escriben en el fixture."
    violation: "Sin fixture válido no se puede observar el Gate/aviso de espera ni el artefacto; la suite falla en la comprobación previa o en el paso correspondiente con causa clara."
    source: "FR8.2; AC8.1.1; C6 (flujo crítico: aviso/Gate y revisar artefacto)"

  - id: BR2.2
    statement: "La suite arranca su propio servidor local del visor sobre un puerto dedicado (por defecto 127.0.0.1:5617, ajustable con E2E_PORT/E2E_BASE_URL) con el entorno del fixture (PROJECT_ROOT, AIDLC_ROOT y sin vigilancia de archivos cuando aplique), espera a que esté listo y lo detiene al finalizar; no usa ni modifica el servidor, los datos ni el árbol aidlc del proyecto real del operador."
    category: policy
    applies_to: "Playwright webServer/global setup de la suite; E2EEnvironment; E2EFixtureProject"
    trigger: "Comienza o termina una ejecución de la suite"
    logic: "IF no hay servidor reutilizable en el puerto dedicado THEN arrancar el servidor local con el entorno del fixture y esperar disponibilidad; IF el puerto está ocupado o el arranque falla THEN status='missing-server' y mensaje claro; al terminar, detener el servidor arrancado por la suite y limpiar temporales."
    violation: "Un fallo de arranque produce el error claro de BR1.1; nunca se apunta a la base de datos/árbol real del proyecto para el fixture."
    source: "FR8.2, FR8.3, NFR6; AC8.1.2; decisión de diseño de configuración Playwright"

  - id: BR2.3
    statement: "Cada ejecución de la suite usa un contexto de navegador limpio y aislado (sin estado persistido entre pruebas); las pruebas no persisten salida de terminal ni archivos en localStorage ni en el servidor y dejan solo los artefactos locales de prueba bajo test-results/ (trazas/screenshots de Playwright) sin secretos."
    category: policy
    applies_to: "Configuración de Playwright (contexto por test); pruebas E2E; fixture"
    trigger: "Se ejecuta cada escenario E2E"
    logic: "IF se ejecuta un escenario THEN crear contexto/página nuevos, sin reutilizar almacenamiento de pruebas previas; los artefactos de Playwright quedan acotados a test-results/ y no se versionan."
    violation: "Estado residual entre pruebas o datos persistidos fuera del fixture invalidan la ejecución; se limpia el contexto al terminar cada prueba."
    source: "NFR1, NFR6; FR8.3; supuesto de ejecución local aislada"

  - id: BR3.1
    statement: "El flujo crítico usa exclusivamente los selectores/roles/nombres accesibles y testids estables del contrato C6: botón robot `data-testid=\"agent-terminal-toggle\"` (aria-label 'Terminal del agente'), panel `data-testid=\"agent-terminal-panel\"`, botón 'Iniciar sesión de terminal', opción de lanzador 'Iniciar con {launcher}', área `main[aria-label=\"Salida de la terminal\"]`, chip de Gate con rol button y nombre 'Gate: {stage}', aviso con rol status y aria-live polite, botones de respuesta ('Responder: Approve', etc.) y 'Revisar artefacto'."
    category: policy
    applies_to: "Prueba E2E del flujo crítico (TerminalE2ETestBase)"
    trigger: "La prueba localiza e interactúa con los controles de la ventana de terminal"
    logic: "IF la prueba necesita un control THEN localizarlo por el selector C6 correspondiente (getByRole/getByTestId/getByLabel); no usar selectores CSS internos frágiles ni coordenadas."
    violation: "Un selector fuera de C6 o una etiqueta renombrada rompe la prueba; el contrato C6 es la fuente de verdad para U4."
    source: "FR8.2; AC8.1.1; C6"

  - id: BR3.2
    statement: "El flujo crítico ejecuta, en una sesión de navegador real contra el servidor local del fixture: abrir /app/terminal y mostrar la ventana del agente; pulsar [> Iniciar] y elegir el lanzador permitido 'Otro (solo terminal)' (comando vacío permitido, sin depender de CLIs de agente externos); comprobar que la sesión está visible en el área xterm; comprobar el chip de Gate pendiente del fixture ('Gate: {pendingGateStage}', aria-pressed=true) y el aviso de espera ('El agente espera tu respuesta: Approve / Request Changes' en role=status con aria-live=polite); responder con 'Approve' y comprobar la confirmación 'Respuesta enviada: Approve' en aria-live; y abrir 'Revisar artefacto' comprobando la navegación a /workspace con path del artefacto del fixture y returnTo=/terminal y la visualización del artefacto."
    category: policy
    applies_to: "Prueba E2E del flujo crítico; E2EFixtureProject; TerminalWindow/AgentTerminalHeader/QuickCommandBar/ReviewArtifactButton/TerminalXtermArea"
    trigger: "Se ejecuta la suite base de Playwright en local"
    logic: "IF los prerequisitos están ok THEN recorrer los pasos en orden con aserciones de Playwright; IF cualquier paso no llega al estado esperado dentro de actionTimeoutMs THEN la prueba falla mostrando el paso y el estado observado."
    violation: "La prueba falla con un mensaje claro del paso incumplido; no se marca como aprobada sin recorrer el flujo real."
    source: "FR8.2; AC8.1.1; C6 flujo crítico"

  - id: BR3.3
    statement: "Las esperas del flujo crítico son deterministas y basadas en auto-waiting de Playwright (expect(locator).toBeVisible(), toHaveURL, toHaveAttribute, toContainText) con los timeouts configurados; no se usan sleeps fijos (waitForTimeout) ni llamadas directas a la API para simular el estado del flujo crítico."
    category: policy
    applies_to: "Pruebas E2E y helpers de TerminalE2ETestBase"
    trigger: "La prueba espera a que la UI alcance un estado"
    logic: "IF se espera un estado de UI THEN usar aserciones auto-esperadas de Playwright; no usar esperas arbitrarias ni saltarse la UI llamando a /api/agent*."
    violation: "Esperas fijas o atajos de API hacen la prueba inestable o no válida como E2E; se rechazan en revisión."
    source: "FR8.2; AC8.1.1; NFR6; buenas prácticas Playwright"

  - id: BR3.4
    statement: "La suite se ejecuta desde la raíz del workspace con `npx playwright test` o `npm run test:e2e` (script local que invoca Playwright) y recorre el flujo crítico; no requiere servicios externos ni variables de entorno obligatorias, y falla con causa clara si faltan navegador o servidor."
    category: policy
    applies_to: "package.json (script test:e2e), playwright.config.ts, suite E2E"
    trigger: "El operador ejecuta la suite en local"
    logic: "IF se ejecuta el comando local THEN Playwright carga la configuración, arranca el servidor del fixture en el puerto dedicado, lanza el navegador del sistema y ejecuta el flujo crítico; IF faltan prerrequisitos THEN aplica BR1.1/BR1.2."
    violation: "Un comando local que no arranque la suite o que dependa de servicios externos incumple FR8.3."
    source: "FR8.2, FR8.3; AC8.1.1, AC8.1.2; decisión de diseño de configuración Playwright"

  - id: BR4.1
    statement: "U4 es un entregable de pruebas no-runtime: vive fuera del bundle de la aplicación (p. ej. e2e/ + playwright.config.ts) y no es importado por src/ ni por server/; '@playwright/test' se añade solo como devDependency (con su actualización de package-lock.json) sin añadir dependencias de runtime ni modificar el comportamiento del visor."
    category: constraint
    applies_to: "package.json, package-lock.json, playwright.config.ts, e2e/, src/, server/"
    trigger: "Se integra U4 en el repositorio"
    logic: "IF se compila la SPA o el servidor THEN no incluyen archivos ni imports de e2e/ ni @playwright/test; IF se revisa package.json THEN @playwright/test está en devDependencies y las dependencias de runtime no cambian."
    violation: "Cualquier import de e2e en runtime, dependencia de runtime nueva o cambio de comportamiento del visor incumple el límite de U4."
    source: "FR8.1, FR8.3; AC8.1.1, AC8.1.3"

  - id: BR4.2
    statement: "La suite y sus archivos respetan las convenciones del proyecto (TypeScript, Prettier con la configuración existente, textos de mensajes en español) y no requieren cambios en el workflow de CI, en los gates existentes ni en la configuración de cobertura; la documentación local de ejecución (prerrequisitos y comandos) queda en la propia suite/README de e2e o code-summary, sin tocar archivos previos del proyecto."
    category: constraint
    applies_to: "Archivos de e2e/, playwright.config.ts, package.json (scripts), documentación local de la suite"
    trigger: "Se revisa y ejecuta U4"
    logic: "IF se ejecuta el workflow de CI THEN no hay pasos nuevos ni cambios en los gates; los archivos de la suite siguen el formato del proyecto y documentan cómo ejecutarla y qué prerequisitos tiene."
    violation: "Cambios en CI o archivos previos del proyecto sin necesidad bloquean la aceptación de U4."
    source: "FR8.3, NFR1, NFR6; AC8.1.3, AC8.1.4"
```

## Resumen de reglas

| ID | Categoría | Regla | Fuente |
|---|---|---|---|
| BR1.1 | validation | Comprobar servidor local antes del flujo crítico; fallo claro con URL/acción si falta o no responde | AC8.1.2, FR8.2, FR8.3, NFR6 |
| BR1.2 | validation | Usar Chrome/Edge del sistema (canal configurable) sin descargar navegadores; fallo claro si falta | AC8.1.2, FR8.2, FR8.3, NFR6 |
| BR1.3 | constraint | Playwright solo local; `@playwright/test` devDependency; CI sin pasos ni cambios de gates | AC8.1.3, AC8.1.4, FR8.1, FR8.3, NFR1 |
| BR2.1 | constraint | Fixture sintético estático con intent activo, Gate pendiente y artefacto existente; sin secretos y sin escrituras | AC8.1.1, FR8.2, C6 |
| BR2.2 | policy | Servidor local propio en puerto dedicado con entorno del fixture, arranque/parada y sin tocar el proyecto real | AC8.1.2, FR8.2, FR8.3, NFR6 |
| BR2.3 | policy | Contexto de navegador limpio por prueba y artefactos solo en `test-results/` | NFR1, NFR6, FR8.3 |
| BR3.1 | policy | Selectores exclusivamente del contrato C6 (roles, nombres accesibles, testids) | AC8.1.1, FR8.2, C6 |
| BR3.2 | policy | Flujo crítico completo: abrir `/app/terminal`, iniciar con `Otro (solo terminal)`, ver sesión xterm, Gate/aviso, responder Approve y revisar artefacto en `/workspace` | AC8.1.1, FR8.2, C6 |
| BR3.3 | policy | Auto-waiting de Playwright; sin sleeps fijos ni atajos por API | AC8.1.1, FR8.2, NFR6 |
| BR3.4 | policy | Comando local `npx playwright test`/`npm run test:e2e` sin servicios externos ni variables obligatorias | AC8.1.1, AC8.1.2, FR8.2, FR8.3 |
| BR4.1 | constraint | Entregable no-runtime: fuera del bundle, `@playwright/test` solo devDependency; sin cambios de runtime | AC8.1.1, AC8.1.3, FR8.1, FR8.3 |
| BR4.2 | constraint | Convenciones del proyecto y CI intacto; documentación local de ejecución | AC8.1.3, AC8.1.4, FR8.3, NFR1, NFR6 |
