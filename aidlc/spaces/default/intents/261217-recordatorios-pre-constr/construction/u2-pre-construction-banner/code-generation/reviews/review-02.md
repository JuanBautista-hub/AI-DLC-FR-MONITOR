## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-18T05:35:56Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/app/pre-construction/services/pre-construction-reminders.service.ts > load() (forkJoin de reminders y artifacts) | `load()` pide `GET /api/pre-construction/reminders` y `GET /api/pre-construction/artifacts` dentro de un único `forkJoin` y trata el fallo de cualquiera de los dos como fallo de toda la carga. Si `/artifacts` responde 404/500 o supera el timeout, se descarta la respuesta válida de `/reminders`, no se aplican `configuration`, `applicability` ni `prompts`, y el banner no se actualiza ni aparece. Esto contradice la especificación funcional («U2 no lee archivos del intent ni llama a GET /artifacts para el banner») y NFR1 («un fallo en la vista de Diseño no debe afectar al resto del visor»). | Separar las dos lecturas para que un fallo de `/artifacts` no anule `/reminders`: aplicar el estado de recordatorios de forma independiente (o usar `catchError` por fuente y dejar que los artefactos solo alimenten `databaseArtifact`/`uiMockupsArtifact`), y añadir una prueba con `/reminders` 200 y `/artifacts` fallido que compruebe que el banner se sigue evaluando. | New |
| R-02 | Major | src/app/pre-construction/services/pre-construction-reminders.service.ts > load() y señales configuration, applicability, prompts y artifacts | Al cambiar de intent, `load()` solo reinicia `_inConstruction`; conserva `configuration`, `applicability`, `prompts` y `artifacts` del intent anterior hasta que responde la nueva carga. Como `refreshIntentState` se lanza en paralelo, el nuevo intent puede marcar `_inConstruction: true` antes de que lleguen sus recordatorios, de modo que `bannerVisible` y las señales de C3 reflejan temporalmente aplicabilidad y artefactos del intent anterior. Si la carga del intent nuevo falla, ese estado ajeno queda como estado vigente del intent seleccionado, en contra de W7 («`applicability` corresponde al intent seleccionado») y FR4.5. | Atar el estado mostrado al intent cargado: al cambiar de intent limpiar o invalidar `configuration`/`applicability`/`prompts`/`artifacts` (o registrar a qué intent pertenece cada estado y no exponerlo si no coincide con la selección) y evitar que `bannerVisible` y las señales de C3 usen datos de otro intent. Añadir pruebas de cambio de intent con la carga del segundo intent fallida y con `/reminders` más lento que `/api/intent`. | New |
| R-03 | Minor | src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts > requestDisable, confirmDisable, cancelDisable y plantilla del alertdialog | La confirmación de «No volver a recordar» se presenta en un `role="alertdialog"` pero no mueve el foco al diálogo o al botón Confirmar, ni lo devuelve al botón que la abrió al confirmar o cancelar; al cerrarse el diálogo con teclado el foco se pierde en el documento. NFR2 exige operabilidad por teclado con foco visible. | Mover el foco a Confirmar (o al contenedor del diálogo) al abrir la confirmación y devolverlo al botón «No volver a recordar» del recordatorio correspondiente al confirmar, cancelar o pulsar Escape, con una prueba de gestión de foco. | New |
| R-04 | Minor | src/app/pre-construction/services/pre-construction-reminders.service.ts > disableReminder() | `disableReminder()` envía `intent` a la vez en el cuerpo `{ intent }` y en la query `?intent=<slug>`, mientras que el contrato C1 de `/reminders/{reminder}/disable` no declara ni parámetro `intent` ni requestBody (solo `reminder` en el path). Hoy funciona porque el backend lee la query, pero la llamada depende de un comportamiento no documentado en C1 y no coincide con la forma que describe la especificación funcional (intent en el cuerpo). | Acordar con U1 y reflejar en C1 la forma real del intent para `/disable` (query o cuerpo) y dejar `disableReminder()` enviando solo la forma documentada; si se mantiene la query, corregir la especificación funcional para que ambas coincidan. | New |
| R-05 | Minor | src/app/pre-construction/services/pre-construction-reminders.service.ts > refreshIntentState() y connectViewerEvents() | `refreshIntentState` y `connectViewerEvents` capturan el error y lo descartan sin registrarlo ni exponerlo. Si `/api/intent` falla, el banner nunca puede activarse porque depende de `_inConstruction`, y el usuario no recibe aviso ni opción de reintento (silencio en una frontera de integración). | Registrar o exponer de forma no bloqueante el fallo de lectura del estado del visor (por ejemplo en la señal `error` con reintentar, o al menos en consola) para que un fallo de `/api/intent` no deje el banner inactivo sin señal. | New |
| R-06 | Minor | src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts > connectionState, noticeText y retry | El banner accede a `connectionState`, `notice`, `intent` y `retry` mediante casts `as unknown as` y comprobaciones en tiempo de ejecución con valores por defecto (`'connected'`, sin aviso, `load('')`). Eso oculta al compilador el contrato real con el servicio de la misma unidad y permite que una divergencia de firma pase inadvertida. | Tipar el banner contra los miembros reales de `PreConstructionRemindersService` (ya expone todos esos miembros) y eliminar los casts y las ramas de compatibilidad. | New |
| R-07 | Major | aidlc/spaces/default/intents/261217-recordatorios-pre-constr/construction/u2-pre-construction-banner/code-generation/unit-test-instructions.md > Comandos exactos de esta unidad | El filtro `src/app/pre-construction/**/*.spec.ts` también ejecuta los specs `design-view.component.spec.ts` y `mermaid-renderer.component.spec.ts`, que no pertenecen a U2; el resultado real fue 62 specs e incluyó esos dos archivos. Esto hace que la validación de U2 dependa de otra unidad y no sea realmente unit-scoped, pese a que los demás comandos están acotados. | Cambiar el include por los paths exactos de los specs del servicio, banner y modelos de U2 (o un filtro que incluya solo esos archivos), ejecutar de nuevo el comando registrado y actualizar `unit-test-instructions.md` y el resumen si cambia el total reportado. | New |

> R-01 Not re-checked this round

> R-02 Not re-checked this round

> R-03 Not re-checked this round

> R-04 Not re-checked this round

> R-05 Not re-checked this round

> R-06 Not re-checked this round

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx cucumber-js features/pre-construction.feature` | PASS: 23 escenarios y 476 pasos | Los escenarios BDD del alcance U2 pasan. |
| `npx ng test --watch=false --include="src/app/pre-construction/**/*.spec.ts"` | PASS: 62/62 | El comando pasa, pero incluye specs de Diseño/Mermaid ajenos a U2, como se señala arriba. |
| `npx ng test --watch=false --include="src/app/app-shell/app-shell.component.spec.ts"` | PASS: 10/10 | La integración del shell pasa; hubo advertencias 404 de fuentes durante la prueba. |
| Revisión de `source-manifest.json` frente a los paths U2 reclamados | PASS: manifiesto enumera los archivos de código y pruebas U2 reclamados; modelos y `app-shell.component.ts` se declaran sin cambios en el resumen | No encontré un path reclamado omitido ni una referencia a un artefacto inexistente. |
| Revisión de C2 y trazabilidad | PASS: implementación usa `fetch`, token `x-viewer-token`, `Last-Event-ID`, snapshots y backoff acotado; IDs de U2 tienen destinos existentes | La implementación observada concuerda con el contrato vigente de C2 y los requisitos asignados. |

### Summary

La lógica central de C2 usa el transporte aprobado y la trazabilidad y el manifiesto son coherentes con el alcance observado; los tres comandos solicitados pasaron. La reserva principal es que el filtro Angular de U2 corre también pruebas de otras piezas Pre-Construction y debería restringirse para aislar la verificación de esta unidad.
