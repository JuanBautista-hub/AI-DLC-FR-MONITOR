# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-30T05:31:20Z
- Commit: ca32662d3e3812b3b622152c737465788ba30708
- Modalidad: Focused scan, Standard, análisis estático sin ejecutar pruebas ni builds.
- Base anterior: 2026-12-29T14:52:04Z, commit `a6bb7f9c977e515a785f5215fee728523c5ad33c`, intent `retorno-terminal`, STALE. Su prosa ajena al foco se conserva como histórica; su cobertura profunda previa se demueve a shallow.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: herramientas-terminal-vi
fingerprint: 5bcea653caf449b2796210e469e734d790109021
analyzed:
  paths:
    - src/app/terminal/terminal-view/terminal-view.component.ts
    - src/app/terminal/terminal-view/agent-terminal.component.ts
    - src/app/terminal/terminal-view/terminal-agents.component.ts
    - src/app/terminal/terminal-view/terminal-file.models.ts
    - src/app/terminal/terminal-view/terminal-launchers.ts
    - src/app/terminal/terminal-view/quick-commands.ts
    - src/app/terminal/terminal-view/terminal-view.component.spec.ts
    - src/app/terminal/terminal-view/agent-terminal.component.spec.ts
    - src/app/terminal/terminal-view/terminal-agents.component.spec.ts
    - src/app/terminal/terminal-view/terminal-file.models.spec.ts
    - src/app/terminal/terminal-view/terminal-launchers.spec.ts
    - src/app/terminal/terminal-view/quick-commands.spec.ts
    - src/app/terminal/terminal-view/terminal-navigation.spec.ts
    - src/app/intents/services/shared-event-stream.ts
    - src/app/intents/services/shared-event-stream.spec.ts
    - src/app/intents/services/viewer-data.service.ts
    - src/app/intents/services/viewer-data.service.spec.ts
    - src/app/intents/services/viewer-state.service.ts
    - src/app/intents/services/viewer-state.service.spec.ts
    - src/app/shared/confirmation-dialog/confirmation-dialog.component.ts
    - src/app/cli/models/launch.models.ts
    - server/routes/terminal-routes.ts
    - server/routes/terminal-file-routes.ts
    - server/routes/routes.ts
    - server/services/agent.ts
    - server/services/command-catalog.ts
    - server/services/terminal-files.ts
    - server/adapters/pty-adapter.ts
    - server/lib/http.ts
    - server/infra/config.ts
    - package.json
    - features/rediseno-terminal.feature
    - features/archivo-terminal.feature
    - features/retorno-terminal.feature
    - features/windows-terminal.feature
    - features/steps/rediseno-terminal.steps.ts
    - features/steps/archivo-terminal.steps.ts
    - features/steps/retorno-terminal.steps.ts
    - features/steps/windows-terminal.steps.ts
  components:
    - Terminal y archivos en Angular
    - Terminal del agente y lanzadores
    - Cadena PTY y archivos backend
    - Transporte SSE compartido
    - Catálogo CLI y errores HTTP
    - Diálogo de confirmación compartido
shallow:
  paths:
    - .
    - features/
    - features/steps/
    - server/
    - server/routes/
    - server/services/
    - server/tests/
    - src/
    - src/app/
    - src/app/terminal/terminal-view/acceptance/
    - public/index.html
    - public/viewer.html
    - package-lock.json
    - src/app/app.routes.ts
    - src/app/app.config.ts
    - src/app/app-shell/app-shell.component.ts
    - src/app/intents/intents-view/intents-view.component.ts
    - src/app/approvals/services/approvals-state.service.ts
    - src/app/approvals/services/approvals-data.service.ts
    - src/app/activity/services/activity-data.service.ts
    - src/app/pipeline/pipeline-view/pipeline-view.component.ts
    - src/app/pre-construction/services/pre-construction-reminders.service.ts
    - src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts
    - server/app.ts
    - server/routes/workspace-routes.ts
    - server/routes/approval-routes.ts
    - server/routes/pre-construction-routes.ts
    - server/services/store.ts
    - server/services/git-edited-files.ts
```
