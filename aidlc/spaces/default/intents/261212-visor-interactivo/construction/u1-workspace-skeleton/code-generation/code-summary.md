# Code Summary — u1-workspace-skeleton

## Archivos creados

- `src/app/workspace/models/workspace.models.ts` — `Section` y re-export de `slugifyHeading`.
- `src/app/workspace/services/markdown-render.service.ts` — render seguro con caché por contenido.
- `src/app/workspace/services/artifact-analyzer.service.ts` — índice H1–H6 con ids estables y deduplicados.
- `src/app/workspace/outline-panel/outline-panel.component.ts` — índice con sangría, estado vacío y salto.
- `src/app/workspace/content-view/content-view.component.ts` — pestañas Previa/Raw; render seguro; reasigna ids de encabezado.
- `src/app/workspace/workspace-view/workspace-view.component.ts` — orquesta carga (`getDocument`), estados y layout.
- Specs: `workspace.models.spec.ts`, `markdown-render.service.spec.ts`, `artifact-analyzer.service.spec.ts`, `outline-panel.component.spec.ts`, `content-view.component.spec.ts`, `workspace-view.component.spec.ts`.

## Archivos modificados

- `src/app/document/models/document-view.models.ts` — `slugifyHeading` y `id` en encabezados del renderer existente.
- `src/app/document/models/document-view.models.spec.ts` — +4 casos (ids, dedupe, sin encabezados, fence, escape).
- `src/app/app.routes.ts` — ruta lazy `workspace`.

## Decisiones clave

- **Reutilizar el renderer existente** en lugar de añadir `marked`+`DOMPurify` (desviación de `tech-stack-decisions.md`): el proyecto ya tiene un `renderMarkdown` que escapa todo el HTML crudo y está probado; añadir dependencias externas arriesgaba el build offline y duplicaba el dueño del render.
- **Ids de encabezado**: Angular elimina `id` de `[innerHTML]` sanitizado, así que `ContentViewComponent` reasigna los ids tras el render (mapeando a `slugifyHeading`) para que el índice pueda saltar.
- **Estados**: `empty`, `loading`, `ready`, `empty-doc`, `error`; `image`/`html` se consideran `ready` sin índice.

## Pruebas

- **41 pruebas verdes** (workspace + document-view.models) con `ng test --watch=false --browsers=ChromeHeadless`.
- Comando unit-scoped en `unit-test-instructions.md`.
- Cobertura del piso 80 % (Angular) se verifica en Build and Test sobre la suite completa.

## Pruebas escritas y no ejecutadas

- Ninguna en esta Unit. La suite completa y la cobertura del proyecto son responsabilidad de Build and Test.

## Desviaciones del plan

- Renderer reutilizado (sin nuevas dependencias) en lugar de `marked`+`DOMPurify`; documentado arriba.
- Se reasignan ids de encabezado en `ContentViewComponent` (no previsto explícitamente) porque el sanitizador de Angular los elimina de `[innerHTML]`.
