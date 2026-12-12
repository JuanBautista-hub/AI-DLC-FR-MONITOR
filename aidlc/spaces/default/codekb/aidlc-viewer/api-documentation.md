# API Documentation

All routes are in `server/routes.js:86-439`; `server/app.js:createServer` delegates requests to `handle`. Root and client pages: GET `/` and `/index.html` -> 302 `/app/intents`; GET `/legacy` -> `public/index.html`; GET `/view` or `/viewer.html` -> `public/viewer.html`; `/app/*` serves built Angular with SPA fallback. A production build is required for Angular route response (`routes.js:65-83`).

## Workspace / Viewer

| Method + path | Request | Response / behavior | Guard |
|---|---|---|---|
| GET `/api/overview` | none | root, project, space, exists, intents, per-origin write token | token only returned same-origin |
| GET `/api/intent?name=` | intent dirName | detail: stages, live/audit, units, progress, logs, timing events; 404 absent | safe intent-name check |
| GET `/api/stage?intent=&phase=&stage=` | query | `{files}` ordered stage artifacts; 404 invalid/nonexistent stage | names/path constrained |
| GET `/api/ls?path=` | path relative AI-DLC root | child file/dir names, hidden names omitted | `resolveSafe` confines root |
| GET `/api/file?path=` | allowed text extension | `{content,mtimeMs,editable}`; Problem 400 invalid/missing/too large | safe path, extension + 512KiB max |
| PUT `/api/file?path=` | `{content,baseMtime}` | `{ok,mtimeMs}`, backup before replace; 409 stale mtime | same-origin + viewer token; markdown only; excludes protected files/directories |
| GET `/raw/<path>` | raw asset URL | bounded image/HTML bytes with sandbox CSP | localhost host, safe root, allowed MIME, 15MiB max |
| GET `/api/project` | none | package/module/migration/container/codekb metadata | local server |
| GET `/api/fs?path=<absolute>` | directory path | path,parent,roots,dirs,hasAidlc,isAidlc,project; folder picker uses it | same-origin |
| POST `/api/root` | `{path}` | validates project with `aidlc/` or AI-DLC root with `spaces/`, persists and restarts watcher | same-origin + viewer token |

## Activity and Approvals

- GET `/api/events`: SSE snapshot and change/approval/decision/notify/agent events; same-origin.
- GET `/api/notifications`: recent 50, same-origin; POST `/api/notify` `{message,level,intent}` requires write access.
- GET `/api/activity`: flat audit activity list, same-origin.
- GET `/api/approvals?status=` and GET `/api/aidlc-approvals`: approval lists (the latter AI-DLC pending); same-origin.
- POST `/api/approvals` request custom approval (`title` required), POST `/api/approvals/:id` decision `approved|rejected`; write access required.
- GET `/api/approvals/history?limit=&offset=` paginated audit history, bounded default/max limits and same-origin.

## AI and Terminal (legacy client integrations)

- AI GET `/api/ai/config`; POST `/api/ai/config` accepts provider/model/baseUrl/apiKey/clearKey (write token); GET `/api/ai/models`; POST `/api/ai/analyze` accepts `{paths,prompt,provider?,model?,...}` and streams SSE `start/delta/retry/notice/usage/done/error`. `server/ai.js:14-24` supports OpenAI, Gemini, Anthropic, DeepSeek, MiniMax, Groq, OpenRouter, Ollama and custom OpenAI-compatible endpoints; `:136-180` validates selected files and limits context.
- Terminal GET `/api/agent` returns info/buffer/files; GET `/api/agent/files`; POST `/api/agent/start` `{command,cols,rows,cwd?}`, `/input` `{data}`, `/resize` `{cols,rows}`, `/stop`. Writes require same-origin token or trusted local process. PTY unavailable -> 501; no active input session -> 409.

## MCP

POST `/mcp` uses Streamable HTTP JSON-RPC; host must be localhost and optional `AIDLC_MCP_TOKEN` is checked. `server/mcp.js:23-113` lists tools: `notify`, `request_approval`, `list_pending`, `list_approvals`, `resolve_approval`, `wait_for_decision`, `list_intents`, `get_intent`, `read_file`. No MCP-specific tests were found among `server/*test.js` or `features/`.

## Route Visibility Diagnosis

Browser `/` goes to Angular; none of its five routes provide project picker, AI or terminal. Those APIs are exposed and the legacy UI calls them. The confirmed issue is route/UI selection; a 501 PTY availability or provider/key error is a distinct operational failure.
