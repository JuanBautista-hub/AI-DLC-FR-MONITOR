## Developer Code Scan Results

Revisión estática focalizada y de profundidad Minimal, sobre `aidlc-viewer` en la raíz del proyecto. Instantánea `518c4ccdf9e7fb860b52a626c6591ddcc3baa834`, `2026-12-11T02:57:34Z`; límites: `src/app`, `server`, `package.json`, `angular.json`. Los rangos citados delimitan las secciones pertinentes de cada archivo, no una revisión global de cada módulo.

Reglas activas consultadas: `org.md`, `team.md`, `project.md` y `phases/inception.md`. Se distinguió evidencia de propuesta; no se decidió un contrato nuevo. Para cambios posteriores, la memoria afirma Angular por componentes y RFC 9457 para errores; las prácticas de pruebas e integración no se ejecutan en este análisis documental.

### Scan Coverage

- **Analyzed deeply**:
  - `angular.json`
  - `package.json`
  - `server/activity.js`
  - `server/agent.js`
  - `server/aidlc.js`
  - `server/approval-history.js`
  - `server/lib/fs-utils.js`
  - `server/routes.js`
  - `server/store.js`
  - `server/watcher.js`
  - `src/app/app.routes.ts`
  - `src/app/intents/models/intent-view.models.ts`
  - `src/app/intents/services/viewer-data.service.ts`
  - `src/app/intents/services/viewer-state.service.ts`
  - `src/app/pipeline/models/pipeline-view.models.ts`
  - `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts`
  - `src/app/pipeline/pipeline-view/pipeline-view.component.ts`
  - `src/app/pipeline/stage-artifacts/stage-artifacts.component.ts`
- **Skimmed only**:
  - `src/app/` (inventario y búsquedas fuera de los archivos listados).
  - `server/` (inventario y búsquedas fuera de los archivos listados).
  - Cobertura previa no revalidada: `./`; referencia superficial heredada: `package-lock.json` (no se abrió).
- **Left out** (sin abrir para inspeccionar la aplicación):
  - `node_modules/`, `.angular/`, `dist/`, `coverage/`.
  - `data/`, `backups/`, CSS compilado.
  - Instalación, ajustes, sesiones y pruebas. Las reglas, estado y CodeKB anterior son insumos metodológicos; se contrastó un shard del intent como muestra de datos, no como código ni como cobertura de la huella.

### Packages Found

- `aidlc-viewer@1.0.0` — paquete npm privado: visor local, aplicación Angular/TypeScript y servidor Node/CommonJS (`package.json:2-15`, `server/routes.js:1-15,53-71`).

### Build System

- **Type**: npm; build de CSS y Angular antes de `node server.js`.
- **Config Files**: `package.json`, `angular.json`.
- **Build Dependencies**: `@angular/build:application` → `dist/app` con base `/app/`; enrutador sirve el build de navegador con fallback SPA. Tailwind CLI genera CSS legado (`package.json:7-16`, `angular.json:15-34`, `server/routes.js:53-71,103-115`).

### APIs Discovered

- Tres lecturas de datos directas (`/api/overview`, `/api/intent?name=`, `/api/stage?intent=&phase=&stage=`) y un canal SSE (`/api/events`). El detalle para el intent seleccionado es el origen de la vista; el panel de documentos usa la etapa seleccionada, que puede diferir de la activa (`server/routes.js:127-131,260-275`; `src/app/intents/services/viewer-data.service.ts:34-84`; `src/app/pipeline/pipeline-view/pipeline-view.component.ts:73-110,121-157`).
- Señales auxiliares: `/api/activity` proyecta solo id, fecha, evento, etapa y actor del intent activo (200 por defecto), no archivos ni identidad de unidad. `/api/approvals/history` pagina decisiones ya resueltas de todos los intents, no intervalos de ejecución; muestra un precedente de lectura completa y caché por firma de shards. `/api/agent/files` lista menciones de ruta del terminal, no operaciones correlacionadas (`server/activity.js:17-18,104-144`; `server/approval-history.js:36-54,179-193,374-417`; `server/routes.js:136-144,174-186,226-234`).

### Frameworks & Libraries

- Rangos declarados: Angular `^20.3.0`, CDK `~20.2.0`, TypeScript `~5.9.3`, RxJS `^7.8.2`, Tailwind `^4.3.5`, `node-pty` `^1.1.0`; Node `>=18` declarado, compatibilidad efectiva del toolchain no comprobada (`package.json:22-57`).

### Test Coverage

- **Test Directories**: `src/app/pipeline/`, `src/app/document/` y `features/`, según los scripts; sin inspección de los casos (`package.json:13-20`).
- **Test Frameworks**: Jasmine/Karma en ChromeHeadless y Cucumber para BDD, según `angular.json:71-83`, `package.json:13-20,42-57`.
- **Coverage Config**: `codeCoverage: false` por defecto en el target Angular; no hay medición en esta pasada. No se ejecutaron la app, builds ni pruebas.

### Code Quality Indicators

- **Linting**: no hay script `lint` en el manifiesto revisado; configuración externa no revisada.
- **CI/CD**: no evaluado; el pipeline de esta solicitud es la cronología del intent, no CI.
- **Documentation**: comentarios explican la separación estado/datos/presentación, la procedencia del audit y el recorte; documentación del proyecto fuera del foco no revalidada.

### Technical Debt Signals

- El timeline Angular muestra fases, conteo y estado, sin reloj ni archivo; `StageView`/`IntentDetail` no tienen duraciones. El adaptador sí conserva `live.file` pero no conserva `info`, `logs` ni `updatedAt` del detalle crudo (`src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts:53-119`; `src/app/intents/models/intent-view.models.ts:25-82,121-152,263-296,318-367`).
- `parseAudit` lee los shards Markdown, extrae `Timestamp`/`Event` y `fields`, ordena lexicográficamente y recorta; el detalle devuelve 400, la lista usa 120 para el intent activo. Un inicio antiguo puede quedar fuera aunque el cierre esté disponible. No valida fecha, no desempaña empates entre shards, y lectura ausente/ilegible puede degradarse a vacío (`server/aidlc.js:83-96,144-170,258-271`; `server/lib/fs-utils.js:8-13`).
- El estado reconciliado no sirve de reloj: `reconcileLive` puede marcar `running` una etapa que estaba `awaiting` o `revising`, el cliente deriva `active/live` por nombre y `updatedAt` indica cuándo se respondió, no cuándo ocurrió una operación (`server/aidlc.js:181-218,258-271`; `src/app/intents/models/intent-view.models.ts:280-295,335-351`).

## Handoff Summary

- **Muestra real al corte**: `audit/juan-07ac06bb82d5.md:3-8,30-106,135-139` del intent registra `WORKFLOW_STARTED` y tres pares de inicio/cierre de inicialización a `02:56:15Z`: diferencia de 0 s con la resolución registrada, no prueba de ejecución instantánea. `reverse-engineering` comenzó a esa misma hora y no tiene cierre al corte `02:57:34Z`: el total y esa etapa llevan **1 min 19 s transcurridos**, no tiempo activo ni duración final. Los primeros `File` identificados son posteriores al corte y corresponden a `ARTIFACT_CREATED` (`:224-246`); son evidencia de creación, no de una operación todavía en curso.
- **Intent-relevant finding**: sí es viable mostrar **tiempo transcurrido** por etapa y total cuando las marcas de inicio/fin son atribuibles a la misma ejecución. El estado contiene `Start Date` para este intent (`aidlc-state.md:4-9`; lector `server/aidlc.js:17-30`); el visor reconoce `STAGE_COMPLETED`, `WORKFLOW_COMPLETED` y espera de aprobación (`server/activity.js:9-15,31-58`). Usar `STAGE_STARTED`/`STAGE_COMPLETED` como pares candidatos y un inicio de workflow documentado (o `Start Date` si se adopta como inicio del intent); no se comprobó la presencia universal de estas marcas en auditorías reales. Para un intento confirmado en curso, el extremo abierto puede ser «ahora» con un reloj local, sin HTTP por segundo; congelar al cierre válido. El total de pared es inicio→fin/ahora, no suma de etapas: incluye huecos, pausas y esperas y no duplica solapamientos. No usar `Last Updated`, `updatedAt`, el último evento cualquiera ni `mtime` como sustitutos silenciosos.
- **Risks / follow-up**: Para derivar tiempo, usar historial pertinente antes del recorte de presentación; validar fechas y correlacionar intent, workflow/ejecución (separar aisladas si hay identificación), fase/etapa, unidad e intento/reintento cuando se informen. Resolver empates, duplicados, reinicios, saltos, fallos y reaperturas sin mezclar pares; pendientes/omitidas no equivalen a 0 y faltantes deben figurar como no disponibles o parciales. Tiempo **activo** no equivale a tiempo transcurrido: restar solo esperas con inicio y fin correlacionados puede dar «tiempo sin esperas registradas», no tiempo real de trabajo. Para sumar actividad, unir intervalos concurrentes si se pretende tiempo de pared activo, no sumar trabajo paralelo dos veces. El historial de aprobaciones no reconstruye todas las pausas; una medición exacta exige instrumentar inicio/fin/pausa/reanudación y decidir cómo tratar espera humana, trabajo concurrente y registros incompletos.
- **Archivo observado frente a actual**: `deriveLive` toma `File`, `Tool`, `Stage` y `Unit` por búsquedas independientes y `live.time` del último registro de cualquier clase (`server/aidlc.js:172-204`): pueden mostrar sucesos distintos, de otra etapa o de un intento anterior. Si existe, elegir el último evento pertinente con `File` y tomar ruta, hora, operación (si consta) y contexto de **esa misma fila**; mostrar «Último archivo registrado», con hora y sin arrastrarlo a otra etapa/unidad/ejecución. Si no hay señal, decirlo. Un `File` no prueba por sí solo que hubo una edición; `mtimeMs` solo describe la última modificación de un artefacto inventariado, no lecturas, actor ni trabajo en curso (`server/aidlc.js:230-255`); `openPath` describe al usuario del visor (`src/app/pipeline/pipeline-view/pipeline-view.component.ts:133-141`). El watcher observa workspace/space/ledger y publica `change` con hora, sin ruta ni operación; SSE no proporciona ticks ni eventos de actividad de archivos correlacionados. Las menciones PTY pueden ser simples referencias, se limitan a la ventana y a archivos abribles dentro de `config.root`, y no indican qué archivo procesa un agente ni cuándo termina (`server/watcher.js:11-36,60-92`; `server/agent.js:20-26,76-154`). Un «archivo en uso ahora» fiable requiere telemetría explícita de inicio/fin por operación, correlación y caducidad; podría haber varios a la vez. No enlazar rutas de audit sin validar la frontera existente (`src/app/intents/models/intent-view.models.ts:454-475`; `server/routes.js:284-299`).
- **Impacto probable, no un plan de cambios**: lector/normalizador de audit y detalle de intent → contrato/modelos compartidos (impacta también a Intents) → contenedor/timeline Angular. `/api/stage` y el visor de documentos son contextos separados; no necesitan convertirse en sensores. Mantener los refrescos SSE `change`/`sync` y distinguir el reloj visual del refresco de datos (`src/app/intents/models/intent-view.models.ts:377-379`; `src/app/intents/services/viewer-state.service.ts:86-114`).
