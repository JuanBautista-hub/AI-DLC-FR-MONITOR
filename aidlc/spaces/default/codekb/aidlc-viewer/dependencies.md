# Dependencies

## External

Runtime dependencies are declared in root `package.json`: Angular core/common/compiler/platform-browser/router and CDK; RxJS and tslib; Zone.js; Font Awesome; MCP SDK; xterm and fit addon; Mermaid; node-pty. Development dependencies include Angular build/CLI/compiler, TypeScript, Cucumber, Tailwind CLI, Jasmine, Karma and adapters.

## Internal

- `server.js` → `server/app.js` → `server/routes.js` → server domain modules (`activity`, `approvals`, `approval-history`, `store`, etc.). `routes.js` also imports shared filesystem/HTTP helpers.
- Angular app routes lazy-load feature components. Activity service → `ViewerDataService` + activity adapters; approvals service → `ViewerDataService` + approval adapters; approvals view → approvals state service and document viewer.
- Tailwind input is `web/tailwind.css`; CSS output is `public/tailwind.css`. `npm start` prestart builds CSS and Angular app.

Full per-file import adjacency was not enumerated. No dependency installation, audit or build was run.
