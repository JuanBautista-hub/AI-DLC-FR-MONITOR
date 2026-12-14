# Dependencies — aidlc-viewer

## 1. Dependencias externas de ejecución (`dependencies`)

| Paquete | Versión | Rol | Dónde se usa |
|---|---|---|---|
| `@angular/core` | `^20.3.0` | framework Angular | `src/**` |
| `@angular/common` | `^20.3.0` | directivas/pipes y `HttpClient` | `src/**` |
| `@angular/compiler` | `^20.3.0` | compilación de plantillas | build |
| `@angular/platform-browser` | `^20.3.0` | `bootstrapApplication` | `src/main.ts` |
| `@angular/router` | `^20.3.0` | rutas lazy, `RouterLink`, `RouterOutlet` | `app.routes.ts`, shell, terminal, proyecto |
| `@angular/cdk` | `~20.2.0` | overlay de toasts | `shared/toast/toast.service.ts` |
| `@fortawesome/fontawesome-free` | `^7.3.1` | iconos | `src/styles.css`, plantillas, `public/*` |
| `@modelcontextprotocol/sdk` | `^1.32.2` | servidor MCP | `server/adapters/mcp.ts` |
| `@xterm/addon-fit` | `^0.10.0` | ajuste de la terminal | `terminal-view.component.ts` |
| `@xterm/xterm` | `^5.5.0` | terminal web | `terminal-view.component.ts`, `src/styles.css` |
| `express` | `^5.3.0` | servidor HTTP | `server/app.ts` |
| `mermaid` | `^12.4.1` | diagramas (UI legada) | `public/index.html`, `public/viewer.html` vía `/vendor/mermaid.js` |
| `node-pty` | `^1.1.0` | PTY del agente | `server/adapters/pty-adapter.ts` |
| `rxjs` | `^7.8.2` | observables | servicios/componentes Angular |
| `tslib` | `^2.8.1` | helpers | compilación Angular |
| `zone.js` | `~0.15.0` | change detection | `src/main.ts`, `angular.json` |

## 2. Dependencias de desarrollo (`devDependencies`)

| Paquete | Versión | Rol |
|---|---|---|
| `@angular/build` | `^20.3.0` | builder de aplicación (`@angular/build:application`) y Karma |
| `@angular/cli` | `^20.3.0` | CLI `ng` |
| `@angular/compiler-cli` | `^20.3.0` | compilador AOT |
| `@cucumber/cucumber` | `^13.3.0` | runner BDD |
| `@tailwindcss/cli` | `^4.3.5` | compilar Tailwind |
| `@types/express` | `^5.0.6` | tipos de Express |
| `@types/jasmine` | `^5.1.0` | tipos de Jasmine |
| `eslint` | `^10.16.0` | lint |
| `jasmine-core` | `^5.12.0` | aserciones |
| `karma` | `^6.4.0` | runner Angular |
| `karma-chrome-launcher` | `^3.2.0` | ChromeHeadless |
| `karma-coverage` | `^2.2.1` | cobertura |
| `karma-jasmine` | `^5.1.0` | integración |
| `karma-jasmine-html-reporter` | `^2.1.0` | reporter HTML |
| `prettier` | `^3.10.2` | formato |
| `tailwindcss` | `^4.3.5` | motor Tailwind |
| `tsx` | `^4.23.15` | ejecutar TS en tests/cobertura |
| `typescript` | `~5.9.3` | compilador |
| `typescript-eslint` | `^8.75.0` | lint de TS |

## 3. Dependencias internas (servidor)

```
server.ts
└── server/app.ts
    ├── server/infra/config
    ├── server/lib/fs-utils
    ├── server/routes/routes
    │   └── server/routes/route-adapters
    │       ├── server/routes/ai-routes            → services/ai
    │       ├── server/routes/approval-routes      → services/store, approvals, approval-history, activity
    │       ├── server/routes/terminal-routes      → services/agent
    │       ├── server/routes/workspace-routes     → services/aidlc, project, files
    │       └── server/adapters/mcp                → services/store, aidlc, lib/fs-utils
    ├── server/services/watcher
    └── server/services/agent
```

Dependencias por servicio:

- `services/aidlc` → `infra/config`, `lib/fs-utils`.
- `services/store` → `infra/db`.
- `services/approvals` → `infra/config`, `lib/fs-utils`, `services/aidlc`, `services/store`.
- `services/approval-history` → `infra/config`, `lib/fs-utils`, `services/aidlc`, `services/approvals`.
- `services/activity` → `infra/config`, `lib/fs-utils`, `services/aidlc`, `services/store`.
- `services/watcher` → `infra/config`, `services/store`, `services/aidlc`, `services/approvals`, `services/activity`.
- `services/project` → `infra/config`, `infra/db`, `lib/fs-utils`, `services/aidlc`, `services/watcher`, `adapters/ports`.
- `services/files` → `infra/config`, `lib/fs-utils`, `lib/http`, `services/file-service`.
- `services/file-service` → ninguno (recibe puertos por parámetro).
- `services/ai` → `infra/config`, `infra/db`, `lib/fs-utils`, `services/ai-providers`, `services/ai-context`, `adapters/ports`.
- `services/ai-providers` → `services/ai-context` (solo `httpError`).
- `services/ai-context` → `node:path`.
- `services/agent` → `infra/config`, `services/store`, `adapters/pty-adapter`, `adapters/ports`.
- `adapters/mcp` → `infra/config`, `lib/http`, `@modelcontextprotocol/sdk`.
- `adapters/pty-adapter` → `node-pty`, `node:child_process`.
- `lib/http` → `infra/config`; `lib/fs-utils` → `infra/config`.

No se observan ciclos de importación. `project` depende de `watcher` para reiniciar la vigilancia; `watcher` no depende de `project`.

## 4. Dependencias internas (cliente)

```
app-shell ── ai-view
          └─ approvals-state ── approvals-data ── viewer-data
intents-view ── intent-list
             └─ pipeline-view ── pipeline-timeline
                               ├─ stage-artifacts
                               └─ document-viewer
             └─ viewer-state ── viewer-data
                             └─ toast
approvals-view ── approvals-panel
               ├─ approval-history
               └─ document-viewer
               └─ approvals-state
activity-view ── activity-feed
              └─ activity-data ── viewer-data
              └─ toast
terminal-view ── (HttpClient + EventSource + xterm)
project-picker ── (HttpClient)
```

Observaciones de acoplamiento:

- `ViewerDataService` es la ACL central y la reutilizan `ApprovalsDataService` y `ActivityDataService` (incluida la suscripción SSE).
- `intents/services/viewer-state.service.ts` importa `activity/models/activity-view.models` para convertir eventos SSE en toasts; es un cruce de features intents → activity.
- Los modelos puros (`*.models.ts`) no dependen de Angular y son consumidos por componentes, servicios y BDD.
- `DocumentViewerComponent` es compartido por Pipeline y Approvals.

## 5. Dependencias de pruebas de extremo a extremo

- `features/steps/migration.steps.ts` importa módulos del servidor con extensión `.js` (`../../server/infra/config.js`, `../../server/services/files.js`, `../../server/routes/route-adapters.js`, `../../server/routes/ai-routes.js`, `../../server/lib/http.js`); `tsx` resuelve el `.ts` correspondiente.
- `features/steps/intents.steps.ts` importa modelos puros de `src/app/intents/models` y `src/app/activity/models` sin Angular.
- CI instala con `npm ci` y usa Node 22; Karma requiere `CHROME_BIN` (`/usr/bin/google-chrome` en Ubuntu).
