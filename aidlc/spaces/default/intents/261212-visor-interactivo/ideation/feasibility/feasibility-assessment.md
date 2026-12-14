# Evaluación de Viabilidad — Visor `.md` como espacio de trabajo AI-DLC

> Insumo de origen: `intent-statement.md` (etapa `intent-capture`). Preguntas y respuestas: `feasibility-questions.md`.

## 1. Contexto

La iniciativa convierte el visor de solo lectura (`package.json`: "Visor de solo lectura de la estructura AI-DLC") en un espacio de trabajo interactivo con cuatro pilares: (1) esquema y filtros en panel izquierdo, (2) modos de vista y edición (previa/raw/diff) + edición dual, (3) acciones contextuales sobre el Markdown, y (4) panel lateral de herramientas AI-DLC. El `intent-statement` fija como problema central la navegación/comprensión de artefactos largos y como usuario a un único desarrollador local [intent-statement]. Esta evaluación audita qué es viable de inmediato, qué exige librerías ligeras nuevas y qué depende de endpoints nuevos.

## 2. Inventario técnico actual (inspeccionado)

| Pieza | Estado observado | Implicación |
|-------|------------------|-------------|
| Frontend | Angular 20 standalone, `signals`, plantillas inline, `@angular/cdk`, Tailwind v4 (`@tailwindcss/cli`) | Base moderna lista para signals; sin bundler extra |
| `DocumentViewerComponent` | Renderiza markdown/JSON/tabla/imagen/html, edición con borrador, zoom, pantalla completa, bookmark; guardado por `mtime` con manejo de conflicto 409 | Edición y guardado seguro ya existen; falta esquema, filtros y diff |
| `renderMarkdown` | Renderer propio en `document-view.models.ts`: escapa todo el HTML, soporta encabezados, listas (con checkboxes), tablas, cercas de código, blockquotes, énfasis y enlaces | No produce anclas, TOC ni AST indexable; HTML del documento nunca se ejecuta (seguridad) |
| `ViewerDataService` | Capa anticorrupción sobre `/api/overview`, `/api/intent`, `/api/stage`, `/api/file` (GET/PUT), `/api/events` (SSE); errores RFC 9457 | Lectura de artefactos y guardado ya disponibles; no hay endpoint de versiones/diff |
| `ViewerStateService` | Estado con señales, refresco por SSE, sin recarga de página | Patrón de estado reutilizable para el nuevo workspace |
| Backend | Express 5 + TypeScript (`server/`), rutas workspace/approvals/ai/terminal; CommonJS con `'use strict'` | Permite añadir endpoints nuevos sin tocar el motor `aidlc` (Q1=B) |
| Servicios IA | `server/services/ai.ts`, `ai-providers.ts`, `ai-context.ts`, `agent.ts`, ruta `/api/ai/analyze` (SSE, token/sameOrigin) | Las acciones "Preguntar IA / Resumir" pueden reutilizar la infraestructura de IA existente |
| Dependencias | `mermaid`, `@xterm/*`, `express`, `@modelcontextprotocol/sdk`; **sin** parser Markdown ni librería de diff | El parser y el diff requieren decisión build-vs-buy (Q3=permitir librerías, Q4=adoptar librería Markdown) |
| Calidad | `node:test` (servidor), Karma/Jasmine (Angular), Cucumber BDD, cobertura 80 %, ESLint + Prettier | Aplica el piso de cobertura y lint del equipo |

## 3. Viabilidad por pilar

### Pilar 1 — Esquema y filtros (panel izquierdo)
- **Viable de inmediato (sin dependencias nuevas):** índice por encabezados, contador de invariantes (`<!-- INVARIANT: ... -->`) y filtros rápidos se calculan del texto ya cargado, en cliente. Si se adopta una librería Markdown con AST, el índice sale del árbol de encabezados; si se mantiene el renderer propio, se deriva por regex sobre las líneas de encabezado.
- **Depende de:** nada del motor; solo el contenido que ya entrega `/api/file` y `/api/stage`.

### Pilar 2 — Modos de vista y edición (Previa / Raw / Diff + edición dual)
- **Viabilidad inmediata:** `Vista Previa` (render existente) y `Código Fuente (Raw)` (el `content` ya está en memoria) no requieren nada nuevo.
- **Requiere librería ligera nueva:** `Comparar Cambios (Diff)` necesita un motor de diff (p. ej. `diff` MIT o `diff2html`); no hay ninguno instalado (Q3=A).
- **Depende de endpoint nuevo:** comparar contra **versiones previas de la misma etapa** exige leer el historial; según Q2=A, la fuente es el **git del proyecto**, que hoy no se expone. Hace falta un endpoint de backend nuevo (p. ej. `GET /api/file/history` y `GET /api/file/version`) que ejecute `git log`/`git show` sobre la ruta confinada. No requiere modificar el motor `aidlc` (Q1=B), solo el backend propio.
- **Modo edición dual:** la edición ya existe (borrador + guardado por `mtime` + conflicto 409). Un "dual" (editar y previsualizar lado a lado) es composición de UI sobre lo existente.

### Pilar 3 — Acciones contextuales sobre el Markdown
- **Viable de inmediato:** acciones por bloque/sección e inserción de plantillas de sección son operaciones de texto sobre el `content` con el guardado existente.
- **"Preguntar IA / Resumir / Verificar Invariantes":** reutilizan los servicios IA del backend y `/api/ai/analyze` (SSE). "Verificar Invariantes" puede ser una comprobación local (parseo de comentarios `<!-- INVARIANT -->`) más, opcionalmente, una consulta IA.
- **Depende de:** contexto del intent/etapa para enriquecer el prompt; `/api/intent` ya provee estado por intent.

### Pilar 4 — Panel lateral de herramientas AI-DLC
- **Viable de inmediato:** vinculación con el intent/ejecución actual e historial/diff **entre etapas distintas** (p. ej. Construcción vs Operación) leyendo los archivos de cada etapa, que ya viven en disco y son accesibles por `/api/stage`/`/api/file`; acciones rápidas hacia el Asistente IA flotante reutilizan la infraestructura IA.
- **Depende de endpoint nuevo:** un "diff entre etapas" cómodo se beneficia de un endpoint de comparación dedicado, pero puede lograrse en cliente con dos lecturas y la librería de diff.

## 4. Build-vs-buy

| Capacidad | Opción | Decisión recomendada |
|-----------|--------|----------------------|
| Parser Markdown fiel (AST, anclas, GFM) | Librería estándar (`marked`/`markdown-it`) vs. extender el renderer propio | **Librería** (Q4=B, Q3=A): da AST para el esquema y una vista previa fiel; requiere mantener el escapado/seguridad (sanitizar HTML) |
| Diff textual | Librería (`diff`, `diff2html`) vs. implementación propia (LCS) | **Librería ligera** (Q3=A): menos riesgo que reimplementar LCS y render de diff |
| Historial de versiones | Git (endpoint nuevo) vs. snapshots propios | **Git** (Q2=A): sin duplicar almacenamiento; endpoint nuevo de solo lectura |

## 5. Conclusión de viabilidad

- **Técnicamente viable**, con riesgo **medio-bajo**.
- **Inmediato (sin dependencias):** esquema/índice, contador de invariantes, filtros, pestaña Raw, acciones sobre el texto, panel con vinculación al intent, edición (ya existe).
- **Librerías ligeras nuevas:** parser Markdown (vista previa fiel + AST) y motor de diff.
- **Endpoints nuevos (backend propio, sin tocar el motor `aidlc`):** historial de versiones por archivo (git) y, opcionalmente, comparación entre etapas.
- **Nada exige cambiar comandos del motor `aidlc`** (Q1=B): el motor solo provee los archivos en disco que el backend lee.

## 6. Assumptions & Open Questions

- Se asume que el git del proyecto conserva un historial útil de los archivos bajo `aidlc/` para el "Comparar Cambios" (Q2=A); si un archivo no está versionado o el historial es superficial, el diff contra versiones previas no tendrá fuente [assumption].
- Se asume que adoptar una librería Markdown obliga a mantener la sanitización del HTML renderizado para no reintroducir ejecución de HTML del documento (seguridad) [assumption].
- Queda abierto el detalle de rendimiento del diff para artefactos muy largos; se validará en Diseño con datos reales [assumption].
