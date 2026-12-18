# AI-DLC State Tracking

## Project Information
- **Project**: Contexto: Estamos evolucionando el AI-DLC Viewer (Angular + TypeScript) para integrar recordatorios configurables y opcionales de Pre-Construction: diseño de Base de Datos (ERD con Mermaid) y Refined Mockups (Penpot, Figma, HTML Prototype o Excalidraw).Regla principal: Ninguna de estas dos etapas es obligatoria ni debe bloquear el avance. Ambas son opcionales/sugeridas (optional / next) para recordar al usuario si desea pedirlas a la IA antes de pasar a Construction.1. Modelo de configuración (JSON/YAML por intent o proyecto){ "optionalPreConstructionReminders": { "database": { "enabled": true, "mode": "optional", "artifact": "database-schema.md", "format": "mermaid-er", "status": "pending" }, "uiMockups": { "enabled": true, "mode": "optional", "tool": "penpot", "artifact": "ui-mockups.md", "externalUrl": "", "status": "pending" } } } Valores permitidos:status: "pending" | "drafted" | "approved" | "skipped".enabled: true (muestra el recordatorio sugerido) | false (lo oculta completamente).tool (solo para uiMockups): "penpot" | "figma" | "html-prototype" | "excalidraw".2. Reglas de transición (Inception → Construction)Al intentar avanzar a Construction:Nunca bloquees la transición.Si algún recordatorio está con enabled: true y status === "pending", muestra un banner ligero o popover no intrusivo con la etiqueta Opcional / Sugerido y tres acciones en un clic:"Copiar prompt para la IA" (para generar el artefacto antes de codificar)."Continuar a Construction" (permite avanzar de inmediato y marca status: "skipped")."No volver a recordar en este intent" (cambia enabled: false).Si enabled === false o status es "approved" / "skipped", la transición ocurre de forma limpia sin mostrar avisos.3. Prompts autogenerados (botón "Copiar prompt")Base de Datos (database):"(Opcional) Antes de escribir código o migraciones en Construction, genera el diseño lógico de la base de datos en database-schema.md con un diagrama mermaid erDiagram y el diccionario de datos (tablas, columnas, PK/FK y relaciones)."Refined Mockups (uiMockups):Si tool es penpot o figma: "(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en [tool]."Si tool es html-prototype: "(Opcional) Antes de pasar al código definitivo, genera un prototipo navegable (HTML/CSS) con las pantallas principales y sus estados."4. Pasos de implementación solicitadosRevisa la estructura actual del viewer y lista los componentes y servicios que se crearán o modificarán.Implementa el estado/configuración de optionalPreConstructionReminders (respetando la protección de archivos de solo lectura como memory.md, aidlc-state.md y audit/).Agrega una vista/pestaña opcional de Diseño (Pre-Construction) que renderice bloques ```mermaid (erDiagram) como SVG con zoom/pan, y muestre ui-mockups.md junto al enlace externo si existe externalUrl.Conecta el banner no bloqueante a la transición hacia Construction.Verifica que el usuario pueda: (a) copiar el prompt y generar el artefacto, (b) omitir y avanzar directo a Construction (skipped), o (c) desactivar el recordatorio (enabled: false).Regla de entrega: Preséntame primero el plan de componentes y cambios de estado para validarlo antes de tocar el código.
- **Project Description Source**: project-description.json
- **Project Type**: Brownfield
- **Project Type Source**: workspace scan
- **Scope**: refactor
- **Plan**: recordatorios-pre-construction
- **Start Date**: 2026-12-17T19:36:51Z
- **Question Id**: 4036a047
- **State Version**: 8
- **Active Agent**: aidlc-architect-agent
- **Worktree Path**:
- **Bolt Refs**:
- **Practices Affirmed Timestamp**:

## Scope Configuration
- **Stages to Execute**: 0.1 (workspace-scaffold), 0.2 (workspace-detection), 0.3 (state-init), 1.1 (intent-capture), 1.4 (scope-definition), 2.1 (reverse-engineering), 2.3 (requirements-analysis), 2.6 (domain-design), 2.7 (units-generation), 2.8 (contract-design), 3.1 (functional-design), 3.5 (code-generation), 3.6 (build-and-test)
- **Stages to Skip**: 1.2 (market-research), 1.3 (feasibility), 1.5 (team-formation), 1.6 (rough-mockups), 1.7 (approval-handoff), 2.2 (practices-discovery), 2.4 (user-stories), 2.5 (refined-mockups), 2.9 (delivery-planning), 3.2 (nfr-requirements), 3.3 (nfr-design), 3.4 (infrastructure-design), 3.7 (ci-pipeline), 4.1 (deployment-pipeline), 4.2 (environment-provisioning), 4.3 (deployment-execution), 4.4 (observability-setup), 4.5 (incident-response), 4.6 (performance-validation), 4.7 (feedback-optimization)
- **Depth**: Standard
- **Test Strategy**: Standard
- **Review Override**: advisory
- **Guard Policy**: off (from scope refactor)
- **Sensors**: on (from scope refactor)
- **Learnings**: on (from scope refactor)
- **Summary Confirmation**: off (set by you)
- **Plan Approval**: on (from scope refactor)
- **Collaborators**: off (from scope refactor)

## Workspace State
- **Project Root**: .
- **Languages**: TypeScript
- **Frameworks**: Angular
- **Build System**: npm (package.json)

## Execution Plan Summary
- **Total Stages**: 13
- **Completed**: 10
- **In Progress**: functional-design

## Runtime State
- **Revision Count**: 4
- **Construction Checkpoints**: enabled
- **Construction Iteration**: unit-major
- **Construction Execution**: serial

- **Unit Ownership**: solo

- **Skeleton Stance**: on







- **Construction Verification Command**: npm run lint && npx cucumber-js && npx ng test --watch=false --code-coverage && npm run verify:coverage && npm run test:server:coverage && npm run build:app































- **Parked**: 2026-12-18T06:34:18Z

- **Parked At Stage**: functional-design

- **Parked By**: person

## Phase Progress
<!-- Status values: Pending, Active, Verified, Skipped -->

- **Initialization**: Verified
- **Ideation**: Verified
- **Inception**: Verified
- **Construction**: Active
- **Operation**: Skipped

## Stage Progress
<!-- Checkbox states: [ ] not started, [-] in progress, [?] awaiting approval (gate open), [R] revising (user rejected gate), [x] completed, [S] skipped via --stage/--phase jump -->

### INITIALIZATION PHASE
- [x] workspace-scaffold — EXECUTE
- [x] workspace-detection — EXECUTE
- [x] state-init — EXECUTE

### IDEATION PHASE
- [x] intent-capture — EXECUTE
- [ ] market-research — SKIP
- [ ] feasibility — SKIP
- [x] scope-definition — EXECUTE
- [ ] team-formation — SKIP
- [ ] rough-mockups — SKIP
- [ ] approval-handoff — SKIP

### INCEPTION PHASE
- [x] reverse-engineering — EXECUTE
- [ ] practices-discovery — SKIP
- [x] requirements-analysis — EXECUTE
- [ ] user-stories — SKIP
- [ ] refined-mockups — SKIP
- [x] domain-design — EXECUTE
- [x] units-generation — EXECUTE
- [x] contract-design — EXECUTE
- [ ] delivery-planning — SKIP

### CONSTRUCTION PHASE
- [-] functional-design — EXECUTE
- [ ] nfr-requirements — SKIP
- [ ] nfr-design — SKIP
- [ ] infrastructure-design — SKIP
- [ ] code-generation — EXECUTE
- [ ] build-and-test — EXECUTE
- [ ] ci-pipeline — SKIP

### OPERATION PHASE
- [ ] deployment-pipeline — SKIP
- [ ] environment-provisioning — SKIP
- [ ] deployment-execution — SKIP
- [ ] observability-setup — SKIP
- [ ] incident-response — SKIP
- [ ] performance-validation — SKIP
- [ ] feedback-optimization — SKIP

## Current Status
- **Lifecycle Phase**: CONSTRUCTION
- **Current Stage**: functional-design
- **Next Stage**: code-generation
- **Status**: Running
- **Last Updated**: 2026-12-18T06:34:18Z

- **Construction Autonomy Mode**: autonomous

## Session Resume Point
- **Last Completed Stage**: contract-design
- **Next Action**: Execute Functional Design
- **Pending Artifacts**: none
