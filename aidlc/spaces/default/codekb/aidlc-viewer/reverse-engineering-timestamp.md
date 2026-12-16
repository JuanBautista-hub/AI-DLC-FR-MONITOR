# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15
- Commit: 7a5bb463d5d625388beaccd4b89c7e108c814438

Análisis estático de profundidad Minimal. Los módulos fuera de las rutas verificadas se describen por inventario y contraste con la base previa; no se certifica cobertura profunda de todos ellos.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: contexto-asistente
fingerprint: 605a456f204a0639a6dc8f61bd1162ac5b6fb796
analyzed:
  paths:
    - server/routes/
    - server/app.ts
    - server.ts
    - server/infra/
    - server/lib/
    - server/adapters/mcp.ts
    - server/services/ai.ts
    - server/services/ai-context.ts
    - server/services/ai-providers.ts
    - server/services/aidlc.ts
    - server/services/activity.ts
    - server/services/approvals.ts
    - server/services/store.ts
    - server/services/agent.ts
    - server/services/artifact-history.ts
    - server/services/project.ts
    - server/services/watcher.ts
    - server/services/files.ts
    - server/services/file-service.ts
    - server/services/terminal-files.ts
    - server/services/windows-terminal.ts
    - server/services/git-edited-files.ts
    - src/app/app.routes.ts
    - src/app/app-shell/app-shell.component.ts
    - src/app/ai/ai-view/ai-view.component.ts
    - src/app/ai/ai-actions.service.ts
    - src/app/intents/services/viewer-data.service.ts
    - src/app/approvals/services/approvals-state.service.ts
    - src/app/document/models/markdown-file-reference.ts
    - src/app/workspace/services/artifact-analyzer.service.ts
    - server/tests/ai.test.js
    - server/tests/ai-stream.test.js
    - server/tests/ai-privacy.test.js
    - features/ai-actions.feature
    - package.json
    - angular.json
    - tsconfig.server.json
    - .github/workflows/ci.yml
    - scripts/check-coverage.mjs
    - README.md
    - .gitignore
  components:
    - Shell Angular
    - Asistente IA
    - Selector de proyecto
    - Servidor HTTP y MCP
    - Dominio, archivos y persistencia
shallow:
  paths:
    - ./
    - src/app/
    - server/tests/
    - features/
    - public/
    - web/
```
