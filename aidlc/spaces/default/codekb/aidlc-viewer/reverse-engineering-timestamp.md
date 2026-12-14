# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-12
- Commit: 38488185709b8c18c24b320511ba23562d02c01e

Rescan **FULL** del repositorio `aidlc-viewer` (raíz del workspace) para el intent `visor-interactivo`. Profundidad Standard. Las nueve piezas del CodeKB se sintetizaron en el staging de la etapa y el fingerprint se mintó con `aidlc engine workspace codekb-scope-diff --repo aidlc-viewer --mint --paths ./`.

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: visor-interactivo
fingerprint: 3d36c091fbcbb72d3e1808225ded4a20bd5018ed
analyzed:
  paths:
    - ./
  components:
    - App Shell
    - Intents Feature
    - Pipeline Feature
    - Document Viewer
    - Activity Feature
    - Approvals Feature
    - AI Assistant
    - Terminal View
    - Project Picker
    - Toast System
    - HTTP Server and Routing
    - Workspace Domain
    - Files and Editing Service
    - Project Service
    - Approvals Service
    - Approval History Service
    - Activity Service
    - Store and SSE
    - File Watcher
    - AI Service and Providers
    - Terminal Agent Service
    - MCP Adapter
    - Infrastructure and Persistence
    - Legacy Web UI
    - Test Suites
shallow:
  paths: []
```
