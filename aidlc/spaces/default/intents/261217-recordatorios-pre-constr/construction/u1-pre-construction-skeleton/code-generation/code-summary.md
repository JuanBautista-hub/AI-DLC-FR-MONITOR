# Code Summary — u1-pre-construction-skeleton

## Archivos creados/modificados

### Código de aplicación (workspace)

- `server/infra/config.ts` (modificado): constantes `preConstructionRemindersKey = 'preconstruction.reminders'` y `preConstructionArtifactsDir = 'inception/pre-construction'`.
- `server/services/pre-construction-reminders.ts` (creado): dominio y persistencia local bajo `preconstruction.reminders` (defaults y fusión campo a campo, validación, actualización parcial sin `status`, máquina de estados `pending`/`drafted`/`approved`/`skipped`, aplicabilidad por intent, prompts exactos por herramienta y suscripción a cambios).
- `server/services/pre-construction-design.ts` (creado): lectura de solo lectura y confinada de `database-schema.md` y `ui-mockups.md` en `<record>/inception/pre-construction/` del intent seleccionado, con rechazo de rutas fuera de la carpeta canónica y symlinks; nunca escribe en el árbol `aidlc/`.
- `server/routes/pre-construction-routes.ts` (creado): API HTTP C1 (`GET/PUT /reminders`, `POST /reminders/continue`, `POST /reminders/{reminder}/disable`, `POST /reminders/{reminder}/approve`, `GET /artifacts`) con mismo origen + `x-viewer-token` y errores RFC 9457 (400/403/404/409/500), y stream SSE C2 `GET /events?intent=` con snapshot inicial `reminders`/`artifacts`, heartbeat de 25 s, solo mismo origen, `Last-Event-ID` ignorado y sondeo de cambios en disco.
- `server/routes/route-adapters.ts` y `server/routes/routes.ts` (modificados): registro del manejador `/api/pre-construction/...` antes de los manejadores existentes.
- `src/app/pre-construction/models/pre-construction.models.ts` (creado): tipos (`ReminderKey`, `ReminderStatus`, `ReminderTool`, `ApplicabilityState`, `DesignArtifact`, `ReminderConfiguration`, `Applicability`, `Prompts`, `RemindersState`, `DesignArtifacts`, `Problem`) y funciones puras (adaptación de respuestas, `parseProblem`, etiquetas, confirmación, aplicabilidad/banner y detección de Construction).
- `src/app/pre-construction/services/pre-construction-reminders.service.ts` (creado): servicio Angular raíz con signals (`configuration`, `applicability`, `prompts`, `loading`, `error`, `bannerVisible`, artefactos), acciones `load`, `copyPrompt`, `continueToConstruction`, `disableReminder`, `approveReminder`, `retry`, timeout de 5 s conservando el último estado válido, consumo del SSE nuevo y del SSE/estado existente del visor.
- `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts` (creado): banner accesible «Opcional / Sugerido», agrupación de ambos recordatorios, acciones con `data-testid`, confirmación de proyecto en «No volver a recordar» y error no intrusivo con reintentar.
- `src/app/app-shell/app-shell.component.ts` (modificado): integración global del banner y carga del intent seleccionado.

### Pruebas

- `features/pre-construction.feature` y `features/steps/pre-construction.steps.ts` (creados): 9 escenarios BDD en español.
- `server/tests/pre-construction-reminders.test.js` (creado): dominio, validación, defaults, máquina de estados, aplicabilidad y prompts (BR1.1–BR1.5, BR2.1–BR2.7, BR3.1).
- `server/tests/pre-construction-design.test.js` (creado): lectura confinada de artefactos, ausencia, ilegible y rechazo de rutas/symlinks (BR4.3, BR2.1, BR2.2).
- `server/tests/pre-construction-routes.test.js` (creado): integración de rutas HTTP y SSE (C1/C2, RFC 9457, mismo origen/token, snapshot/eventos/`Last-Event-ID`).
- `src/app/pre-construction/models/pre-construction.models.spec.ts`, `src/app/pre-construction/services/pre-construction-reminders.service.spec.ts` y `src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.spec.ts` (creados): 26 pruebas Angular (modelos, servicio y banner).

## Decisiones clave de implementación

- **Persistencia inyectable**: `createPreConstructionReminders({ store, design })` permite sustituir el almacén en pruebas; el singleton usa `server/infra/db.ts` sin modificarlo.
- **Intent en `PUT /reminders` y `disable`**: C1 no envía `intent` en esas rutas; se acepta `?intent=` opcional y se usa el intent activo como respaldo para construir `RemindersState`.
- **Detección de artefactos**: `getState`/`approve` evalúan `pending → drafted` y `drafted → pending` contra los artefactos del intent; el SSE nuevo sondea el cambio en disco (`AIDLC_PRE_CONSTRUCTION_POLL_MS`) y emite `reminders`/`artifacts`.
- **Timeout en pruebas Angular**: reloj de Jasmine en lugar de `fakeAsync` porque `karma.conf.cjs` no carga `zone.js/testing`; no se tocaron archivos de configuración de runner.

## Resumen de cobertura de pruebas

- BDD: 9 escenarios en verde (salida Red registrada antes de implementar).
- Servidor: 51 pruebas de la unidad en verde; suite completa de servidor 165/165 en verde.
- Angular: 26 pruebas de la unidad en verde y `app-shell` 6/6 en verde.
- Build: `npm run build:server` y `npm run build:app` correctos; sin relajar umbrales de cobertura.

## Pruebas escritas pero no ejecutadas en esta etapa

- Ninguna prueba escrita en esta unidad quedó sin ejecutar. La suite Angular completa (todas las specs del proyecto) no se ejecutó en esta etapa; la verifica Build and Test.

## Desviaciones del plan

- **Detección de cambios de artefactos para SSE mediante sondeo**: `watcher.ts` está fuera de los archivos del plan; el SSE nuevo detecta el cambio en disco con sondeo del servicio de recordatorios.
- **Código 409 en `continue`**: el contrato C1 lista 409 por estado, pero BR2.3 y el plan solo exigen 404 si el intent no existe; se implementó conforme a reglas/plan (sin 409 de estado).
- **Step 13**: el plan asigna `code-summary.md`, `source-manifest.json` y `traceability.json` a este paso; los tres los escribió el orquestador en lugar del desarrollador (el plan quedó con la casilla Step 13 marcada por el orquestador).
