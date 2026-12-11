# Technology Stack

| Technology | Declared version | Role |
|---|---|---|
| Node.js | `>=18` | Local server runtime |
| Angular / Angular CLI | `^20.3.0` | SPA, routing, components |
| TypeScript | `~5.9.3` | Angular source |
| RxJS | `^7.8.2` | Observable API/SSE flows |
| Tailwind CSS | `^4.3.5` | CSS build |
| Font Awesome | `^7.3.1` | Icons |
| Cucumber.js | `^13.3.0` | BDD scenarios |
| Jasmine / Karma | `^5.12.0` / `^6.4.0` | Angular unit tests |
| `node-pty` | `^1.1.0` | Agent terminal integration dependency |
| MCP SDK | `^1.32.2` | MCP HTTP integration |
| Mermaid | `^12.4.1` | Diagram rendering dependency |

Backend is plain CommonJS JavaScript using Node's built-in HTTP server; browser UI is Angular standalone components. Versions reflect manifest declarations, not runtime checks.
