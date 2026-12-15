# Reverse Engineering Timestamp

## Run Record
- Date: 2026-12-15
- Commit: f7cecdd078120ac164ddce7a309b2b3fac177ecc

## Scope of Analysis
```yaml
scope_version: 1
kind: partial
intent: archivo-terminal
fingerprint: 98d015a8f4bc33c7fd6528bc8cdb7a6fe1b24fb9
analyzed:
  paths:
    - src/app/terminal/terminal-view/terminal-view.component.ts
    - src/app/document/document-viewer/document-viewer.component.ts
    - src/app/workspace/services/artifact-draft.service.ts
    - src/app/app-shell/app-shell.component.ts
    - server/routes/terminal-routes.ts
    - server/routes/workspace-routes.ts
    - server/services/agent.ts
    - server/services/files.ts
    - server/services/file-service.ts
    - server/routes/routes.ts
    - server/app.ts
    - server.ts
    - package.json
    - README.md
    - .github/workflows/ci.yml
  components:
    - TerminalViewComponent
    - DocumentViewerComponent
    - ArtifactDraftService
    - AppShellComponent
    - TerminalService
    - WorkspaceHandler
    - FileService
shallow:
  paths:
    - src/app/
    - server/
    - features/
    - public/
    - web/
```
