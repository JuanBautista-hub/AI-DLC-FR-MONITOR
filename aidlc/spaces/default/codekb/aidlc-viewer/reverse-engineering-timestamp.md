# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-29T14:52:04Z
- Commit: a6bb7f9c977e515a785f5215fee728523c5ad33c
- Modalidad: Focused scan, Minimal, análisis estático sin ejecutar pruebas ni builds.
- Repetición: se releyeron los 30 archivos completos tras el nuevo snapshot sobre su lista exacta; síntesis y hallazgos confirmados sin ampliar cobertura ni reproducir el fallo.
- Base anterior: 2026-12-17, commit `075aeaf8bc1eade1512ac1932ddda2e0dd3c16b9`, intent `recordatorios-pre-constr`, STALE. Su prosa ajena al foco se conserva como histórica; su cobertura profunda `./` se demueve a shallow.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: retorno-terminal
fingerprint: bc5b402bece00aba5fc2cd21cbf9346acaa8385c
analyzed:
  paths:
    - src/app/app.routes.ts
    - src/app/app.config.ts
    - src/app/app-shell/app-shell.component.ts
    - src/app/intents/intents-view/intents-view.component.ts
    - src/app/intents/services/viewer-state.service.ts
    - src/app/intents/services/viewer-data.service.ts
    - src/app/approvals/services/approvals-state.service.ts
    - src/app/approvals/services/approvals-data.service.ts
    - src/app/activity/services/activity-data.service.ts
    - src/app/pipeline/pipeline-view/pipeline-view.component.ts
    - src/app/pre-construction/services/pre-construction-reminders.service.ts
    - src/app/pre-construction/pre-construction-banner/pre-construction-banner.component.ts
    - src/app/terminal/terminal-view/terminal-view.component.ts
    - src/app/terminal/terminal-view/terminal-agents.component.ts
    - src/app/terminal/terminal-view/agent-terminal.component.ts
    - src/app/terminal/terminal-view/terminal-navigation.spec.ts
    - src/app/terminal/terminal-view/agent-terminal.component.spec.ts
    - server/app.ts
    - server/routes/routes.ts
    - server/routes/workspace-routes.ts
    - server/routes/approval-routes.ts
    - server/routes/terminal-routes.ts
    - server/routes/pre-construction-routes.ts
    - server/services/store.ts
    - server/services/agent.ts
    - server/services/git-edited-files.ts
    - features/rediseno-terminal.feature
    - features/archivo-terminal.feature
    - package.json
    - angular.json
  components:
    - Ciclo de navegación Terminal e Intents
    - Transporte SSE y consumidores persistentes
    - Rehidratación de terminal PTY
shallow:
  paths:
    - ./
    - features/
    - features/steps/
    - server/
    - server/routes/
    - server/services/
    - server/tests/
    - src/
    - src/app/
    - src/app/terminal/terminal-view/acceptance/
    - src/app/intents/services/viewer-data.service.spec.ts
    - src/app/terminal/terminal-view/terminal-view.component.spec.ts
    - public/index.html
    - public/viewer.html
    - package-lock.json
```
