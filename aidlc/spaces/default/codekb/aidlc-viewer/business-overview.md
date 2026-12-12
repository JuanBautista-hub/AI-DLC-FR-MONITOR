# Business Overview

AI-DLC Viewer is a local observability and assistance app for AI-DLC workspaces: it presents intents, phase/stage progress, artifacts/documents, approvals, history and activity. The Node server can also browse/select a workspace, provide an agent terminal, stream document-grounded AI analysis, and expose MCP integrations. README describes local Node.js usage on port 5600 and a folder selector; the full legacy client implements these capabilities.

## Product surfaces

Two browser clients coexist. Default `GET /` and `/index.html` redirect to `/app/intents` (`server/routes.js:129-145`) and route tests assert that redirect and `/legacy` response (`server/routes-intents.test.js:8-58`). Angular starts at `src/main.ts:1-9`, with routes `src/app/app.routes.ts:4-37` and only three shell tabs (`app-shell.component.ts:93-97`). It intentionally implements the observability subset, not picker/AI/terminal. `/legacy` serves `public/index.html`, which contains picker (`:73-78,1373-1414`), AI/config (`:817-1104`) and terminal (`:1106-1308`).

## Causes and fix direction for reported visibility

- **Folder selection does not appear:** confirmed route/UI capability mismatch, not missing backend: default route selects Angular UI lacking picker; legacy UI has it and `/api/fs`, `/api/root` connect to `server/project.js:browseData` and `applyProjectRoot` (`project.js:77-110`). Use `/legacy` or port picker controls into Angular and its shell.
- **Terminal does not appear:** same confirmed default-route mismatch. Legacy tab mounts xterm and connects to `/api/agent*`; backend `server/agent.js` has PTY session functions. Distinct potential runtime failure: optional `node-pty` load failure produces 501 on startup (`agent.js:10-13,163-167`); this does not explain a missing tab in the default Angular page.
- **AI mode does not appear:** same confirmed default-route mismatch. Legacy IA and configuration views call `/api/ai/config`, `/models`, `/analyze`; backend `server/ai.js` implements provider configuration and streamed analysis. Missing credentials, invalid provider configuration or provider/API errors can block analysis after the UI is opened (`ai.js:136-151,221-246`), but are not the cause of the control being absent in Angular.

## Evidence boundary

The issue-specific source trace and the repository's human-authored application source/tests/configuration have been read deeply; excluded AI-DLC framework/runtime, installed dependencies, ignored local data and generated/build outputs were not opened. Tests/builds/programs were not run. See `reverse-engineering-timestamp.md` for exact scope and exclusions.
