# Tech Stack Decisions — u1-workspace-skeleton

> Fuentes: `technology-stack.md`, `requirements.md` (NFR2, NFR4, NFR5), ADR-001 (Angular + signals), `team.md` Code Style.

## Stack fijado (reutilizado)

| Área | Decisión | Motivo |
|------|----------|--------|
| Framework UI | Angular 20 standalone + signals | team.md / Q3=A; UI principal. |
| Estilos | Tailwind 4 | Ya en el proyecto (`build:css`). |
| Tipos | TypeScript `strict` + `strictTemplates` | `tsconfig.json`. |
| Servidor | Express 5 CommonJS — existente | Sin cambios en U1; solo consume endpoints. |
| Pruebas | Karma+Jasmine, `node:test`, Cucumber | team.md Testing Posture. |

## Decisiones nuevas de U1

| Área | Decisión | Alternativas | Motivo |
|------|----------|--------------|--------|
| Parser Markdown | **`marked`** (lexer de tokens) | `markdown-it`, render propio | Produce un árbol de tokens que alimenta el índice; licencia MIT. |
| IDs de encabezado | **`marked-gfm-heading-id`** | extraer el texto y slug propio | Genera los `id`/slug estables que exige WF2 (salto a sección). |
| Sanitización | **`DOMPurify`** | confiar en el parser | Defensa en profundidad (SR1); se ejecuta en navegador/Karma (tiene DOM). |
| Índice | Derivado del árbol de tokens de `marked` (una pasada) | segundo parseo | Rendimiento (PR3). |
| Estado de vista | `signal` en memoria por artefacto | localStorage | No persiste tras F5 (Q3). |
| Montaje del workspace | Ruta nueva bajo `AppShell` | reutilizar `/document` | Evita acoplarse a `DocumentViewer`; migración ADR-006. |

## Calidad (NFR4)

- **Cobertura**: piso 80 % de líneas en Angular y servidor, verificado en CI (`project.md`).
- **Lint/formato**: ESLint + Prettier (`npm run lint`, `format:check`) obligatorios en CI.

## Dependencias nuevas

- `marked`, `marked-gfm-heading-id`, `dompurify` (MIT). Se añaden a `package.json` en Code Generation.

## Restricciones

- No tocar el motor `aidlc`; no añadir endpoints en U1.
- `DOMPurify` necesita un DOM: se prueba en Karma (navegador) y, si se usa en el servidor, con jsdom.
- El `renderMarkdown` existente (vanilla/legado) se sustituye; `MarkdownRenderService` es el único dueño del render nuevo.
