# Technology Stack

Versions are declared semver ranges from `package.json`, not confirmed installed versions.

## Runtime and application

- Node.js `>=18`, JavaScript CommonJS backend; built-in HTTP, filesystem, child process, crypto, `node:test`. `node:sqlite` is tried opportunistically with JSON file fallback (`server/db.js:13-24,69-77`).
- Angular `^20.3.0`, Angular CLI/build `^20.3.0`, CDK `~20.2.0`, TypeScript `~5.9.3`, RxJS `^7.8.2`, Zone.js `~0.15.0`; standalone SPA under `/app`.
- Retained browser-native JavaScript/HTML client in `public/`; same Node API backend.

## Libraries

- `@modelcontextprotocol/sdk ^1.32.2` Streamable HTTP server.
- `node-pty ^1.1.0`; `@xterm/xterm ^5.5.0`, `@xterm/addon-fit ^0.10.0` for browser terminal.
- `mermaid ^12.4.1`; `@fortawesome/fontawesome-free ^7.3.1`; `tailwindcss ^4.3.5`, CLI `^4.3.5`.
- `tslib ^2.8.1`.

## Testing / quality

- Jasmine `@types/jasmine ^5.1.0`, `jasmine-core ^5.12.0`, Karma `^6.4.0`, Chrome launcher `^3.2.0`, coverage `^2.2.1`.
- Cucumber `^13.3.0` + tsx `^4.23.15` to load TS steps.
- ESLint `^10.16.0`; Prettier `^3.10.2`.

## Build

npm scripts sequence Tailwind CSS and Angular CLI builds; `prestart` runs both before `node server.js`. Angular build outputs `dist/app`, baseHref `/app/`; Tailwind input is `web/tailwind.css`, generated output `public/tailwind.css`.
