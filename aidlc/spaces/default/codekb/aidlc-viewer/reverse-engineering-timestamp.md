# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-11
- Commit: 08fe63f87630ac333885f8d4c4bd689ea73b24a7

Coverage statement: deeply read all human-authored application `.ts`/`.spec.ts` under `src/app/`; all human-authored server `.js`/`.d.ts` and tests; all Gherkin features and TS steps under `features/`; legacy `public/index.html` and `public/viewer.html`; Tailwind source `web/tailwind.css`; entry files, README, and root build/test/lint/format configuration. Root `.gitignore` read; no nested `.gitignore` files found. `.github/` has no files. Excluded per instructions: AI-DLC-owned `.aidlc/`, `aidlc/`, harness integrations/marked sections; ignored `backups/`, `node_modules/`, `data/` and local viewer state; generated `dist/`, `coverage/`, `.angular/`, compiled `public/tailwind.css`; package lockfile treated as dependency resolution data. No tests/builds/programs run. Caller must replace `PENDING_CALLER_MINT` with the scope fingerprint.

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: carpeta-terminal-ia
fingerprint: 47e59c51bc1ba41cb14009ffd0e872db7864c0a9
analyzed:
  paths:
    - ./
  components:
    - Angular Application Bootstrap and Routing
    - Angular Viewer Shell
    - Angular Intents and State
    - Angular Pipeline and Stage Artifacts
    - Angular Document Viewer
    - Angular Approvals
    - Angular Activity and Toasts
    - Legacy Full Web Interface
    - HTTP Route Layer
    - AI-DLC Workspace Domain
    - File Service and HTTP Utilities
    - Approval, Activity and Event Services
    - AI Service
    - Terminal Agent Service
    - MCP Server
    - Persistence
    - Tests and BDD
shallow:
  paths: []
```
