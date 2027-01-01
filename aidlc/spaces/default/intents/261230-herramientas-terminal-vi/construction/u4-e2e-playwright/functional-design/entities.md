# Entidades — Functional Design (u4-e2e-playwright)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md` (U4 `u4-e2e-playwright`, kind `library`, complejidad S, entregable `TerminalE2ETestBase`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md` (US8.1 → U4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md` (US8.1, AC8.1.1–AC8.1.4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (FR8, NFR6, NFR1; preguntas abiertas de diseño sobre configuración Playwright)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md` (`TerminalE2ETestBase`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C6: selectores accesibles, testids, flujo crítico y fallo de prerequisitos)

## Entidades (fuente de verdad)

```yaml
entities:
  - name: E2EFixtureProject
    description: >-
      Proyecto local sintético y determinista que la suite usa como workspace del
      visor para el flujo crítico, de modo que no depende del intent real ni de
      datos del usuario.
    attributes:
      - name: projectRoot
        type: string
        required: true
        unique: true
        description: Ruta raíz del proyecto fixture dentro de la suite E2E (p. ej. e2e/fixtures/project); se pasa al servidor como PROJECT_ROOT.
        constraints: "Ruta local existente, confinada al repositorio; sin archivos reales del usuario."
      - name: aidlcRoot
        type: string
        required: true
        description: Ruta del árbol aidlc del fixture (projectRoot/aidlc); se pasa como AIDLC_ROOT.
        constraints: "Debe existir y contener el espacio default, el intent fixture y su aidlc-state.md."
      - name: intentSlug
        type: string
        required: true
        unique: true
        description: Slug del intent sintético del fixture (p. ej. e2e-terminal-fixture).
      - name: activeIntent
        type: string
        required: true
        description: Contenido del cursor aidlc/spaces/default/intents/active-intent que apunta a intentSlug.
      - name: pendingGateStage
        type: string
        required: true
        description: Etapa en estado pendiente ([?]) en ## Stage Progress de aidlc-state.md del fixture (p. ej. requirements); de ella se deriva GatePending.id/stage.
      - name: artifactPath
        type: string
        required: true
        description: Ruta relativa al proyecto del artefacto asociado al Gate pendiente (p. ej. aidlc/spaces/default/intents/e2e-terminal-fixture/construction/requirements/requirements.md).
        constraints: "Confinada a projectRoot; el archivo debe existir (artifactExists=true)."
      - name: artifactExists
        type: boolean
        required: true
        default: true
        description: Indica que el archivo del artefacto del Gate existe en disco para habilitar [Revisar artefacto].
      - name: artifactContent
        type: string
        required: true
        description: Contenido sintético y estable del artefacto (texto en español sin secretos ni datos personales).
      - name: syntheticFiles
        type: array
        items: string
        required: false
        default: []
        description: Archivos sintéticos adicionales opcionales del fixture (p. ej. una ruta de proyecto de ejemplo); no se usan para datos reales.
    constraints:
      - "El fixture es estático, versionado en el repositorio y sintético; no contiene tokens, credenciales, datos personales ni salida real del usuario."
      - "La suite no modifica los archivos del fixture como parte de sus aserciones; el servidor lo lee en modo de solo lectura para contexto/Gates y el flujo no escribe archivos en el proyecto."
    relationships:
      - entity: E2EEnvironment
        cardinality: "1..1"
        direction: "E2EEnvironment configura la ejecución de E2EFixtureProject"

  - name: E2EEnvironment
    description: >-
      Configuración local de ejecución de Playwright (puerto/servidor, navegador
      del entorno y tiempos de espera) que la suite usa para arrancar el visor
      con el fixture y abrir el navegador real.
    attributes:
      - name: baseUrl
        type: string
        required: true
        default: "http://127.0.0.1:5617"
        description: URL base del servidor local del visor para la suite (loopback); sobreescribible por variable de entorno E2E_BASE_URL si se usa un servidor externo.
        constraints: "Solo loopback local (127.0.0.1/localhost); sin hosts remotos."
      - name: port
        type: integer
        required: true
        default: 5617
        min: 1024
        max: 65535
        description: Puerto local dedicado de la suite para arrancar el servidor con el fixture; sobreescribible por E2E_PORT.
      - name: browserChannel
        type: string
        required: true
        default: "chrome"
        allowedValues: [chrome, msedge]
        description: Canal de navegador instalado en el sistema que Playwright usa (Chrome por defecto; Edge con E2E_BROWSER_CHANNEL=msedge); no descarga navegadores.
      - name: headless
        type: boolean
        required: true
        default: true
        description: Ejecución sin ventana visible por defecto (headless); puede cambiarse a false desde la configuración local de Playwright.
      - name: serverStartTimeoutMs
        type: integer
        required: true
        default: 180000
        description: Tiempo máximo de espera a que el servidor local del fixture esté listo (incluye el build de la app/servidor).
        constraints: "Valor positivo; sin sondeos fuera de loopback."
      - name: actionTimeoutMs
        type: integer
        required: true
        default: 15000
        description: Tiempo máximo de espera de aserciones/acciones de Playwright en el flujo crítico.
        constraints: "Valor positivo; esperas por auto-waiting, sin sleeps fijos."
    constraints:
      - "Configuración solo local; no usa servicios externos, túneles ni navegadores no instalados."
      - "Los valores por defecto permiten ejecutar la suite sin configuración adicional; las variables de entorno solo ajustan puerto/URL/canal."
    relationships:
      - entity: E2EPrerequisiteCheck
        cardinality: "1..1"
        direction: "E2EPrerequisiteCheck evalúa E2EEnvironment"

  - name: E2EPrerequisiteCheck
    description: >-
      Resultado de la comprobación previa de prerequisitos locales (navegador y
      servidor) que decide si la suite puede ejecutar el flujo crítico o debe
      fallar con una causa clara en español.
    attributes:
      - name: browserChannel
        type: string
        required: true
        description: Canal de navegador evaluado (chrome/msedge) tomado de E2EEnvironment.browserChannel.
      - name: serverUrl
        type: string
        required: true
        description: URL local evaluada para el servidor del visor (E2EEnvironment.baseUrl).
      - name: browserAvailable
        type: boolean
        required: true
        description: true si el navegador del canal configurado está instalado y puede lanzarse; false si falta o no se puede iniciar.
      - name: serverReachable
        type: boolean
        required: true
        description: true si el servidor local del fixture arrancó y responde en serverUrl; false si no arranca, no responde o el puerto está ocupado.
      - name: status
        type: string
        required: true
        allowedValues: [ok, missing-browser, missing-server]
        description: Estado agregado de prerequisitos; exactamente uno de los valores permitidos.
      - name: message
        type: string
        required: false
        nullable: true
        description: Mensaje claro en español con la causa y la acción recomendada cuando status no es ok; null cuando status es ok.
        constraints: "Sin trazas crudas, JSON de error ni secretos; máximo unos cientos de caracteres."
    constraints:
      - "Un estado distinto de ok detiene la ejecución del flujo crítico antes de las aserciones funcionales y hace fallar la suite con ese mensaje."
      - "Nunca instala navegadores ni servidores automáticamente ni modifica el proyecto, el fixture o el workflow de CI."
    relationships:
      - entity: E2EEnvironment
        cardinality: "1..1"
        direction: "Depende de E2EEnvironment"
```

## Resumen de entidades

| Entidad | Identificador | Propósito | Notas de ciclo de vida |
|---|---|---|---|
| `E2EFixtureProject` | `projectRoot` | Workspace sintético determinista con un intent activo y un Gate pendiente con artefacto existente | Estático/versionado; solo lectura durante la suite; lo consume el servidor local arrancado por la suite |
| `E2EEnvironment` | `baseUrl` | Configuración local de puerto/URL, navegador del sistema y tiempos de espera | Valores por defecto locales; sobrescribible por variables de entorno; sin secretos |
| `E2EPrerequisiteCheck` | `status` + `serverUrl` | Resultado de la comprobación previa de navegador/servidor con mensaje claro de fallo | Se evalúa al inicio de la ejecución; si falla detiene el flujo crítico con mensaje en español |

## Diagrama entidad-relación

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

<!-- Respaldo textual: E2EEnvironment configura un E2EFixtureProject (proyecto sintético con aidlc-state.md, intent activo, un Gate pendiente y su artefacto existente) y se evalúa mediante un E2EPrerequisiteCheck que comprueba navegador del sistema y servidor local, con estado ok, missing-browser o missing-server y mensaje claro en español cuando falla. -->
