# Tech Stack Decisions — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: `technology-stack.md`, `functional-spec.md`, `rules.md`, `requirements.md`, `components.md`, `team.md`.

## Decisiones

| Decisión | Selección | Rationale |
|----------|-----------|-----------|
| Framework/UI | Angular 20 standalone + signals existentes | Mantiene la dirección UI del proyecto y el estado de vista efímero; no crea otro framework o store. |
| Análisis Markdown | Extender `ArtifactAnalyzerService` con escaneo determinista de líneas; reutilizar el renderer escapado existente | No requiere una dependencia nueva; CRLF, fenced code, líneas fuente y comentarios malformados quedan bajo control local. No se afirma que el renderer existente exponga un AST. |
| Resaltado | Bloques de Vista Previa segmentados desde el recorrido de Markdown existente y envueltos con metadatos de líneas creados por la aplicación | Mantiene una correspondencia confiable para highlight sin insertar atributos del documento ni modificar Raw. No acepta `data-*` del usuario. |
| Persistencia/transporte | Ninguno | Los resultados son derivados y transitorios; no hay API, DB, ni cambios al motor `aidlc`. |
| Dependencias | Ninguna nueva | Angular, TypeScript, Tailwind 4 y el renderer seguro instalado cubren la superficie U2. |

La fuente de verdad sigue siendo el texto recibido por U1. Al cambiar el `path` o el contenido se genera una nueva revisión transitoria; no se guarda `ArtifactAnalysis` ni `FilterSelection`.

## Compatibilidad

- **NFR5.1** — Mantener compatibilidad con Angular 20 y Tailwind 4, ejecución local en `127.0.0.1:5600` y diseño desktop-first para viewport de 1024 px o mayor. U2 solo agrega controles y resaltado en la app Angular existente.

## Requisito de mantenibilidad

- **NFR4.2** — Las nuevas ramas de análisis y presentación de filtros se cubren con pruebas unitarias Angular y quedan dentro del chequeo ESLint + Prettier y del piso CI de cobertura de 80 % acordado para Angular y servidor. La ejecución del gate de CI pertenece a U8.
