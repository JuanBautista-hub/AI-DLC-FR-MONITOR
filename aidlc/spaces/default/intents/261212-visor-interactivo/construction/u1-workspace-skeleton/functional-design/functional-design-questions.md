# Functional Design — Preguntas (u1-workspace-skeleton)

> Unit `u1-workspace-skeleton` (kind `ui`): cargar un `.md` real, render seguro, índice H1–H6 con salto, alternar Previa/Raw, toolbar. Paridad/migración de `DocumentViewer` (ADR-006). Recomendaciones basadas en decisiones aprobadas.

## Q1. Render Markdown seguro

- A. **Parser Markdown con AST + sanitizador de HTML (recomendado)**: el AST alimenta el índice; el HTML resultante se sanitiza y nunca se ejecuta el HTML del documento.
- B. Render propio sin librería.
- C. Permitir HTML crudo del documento.

[Answer]:A

## Q2. Forma del índice

- A. **Lista plana con sangría por nivel H1–H6; la jerarquía se percibe por la indentación y el nivel (recomendado)**.
- B. Árbol anidado colapsable.
- C. Solo lista de H1/H2 (ignora niveles profundos).

[Answer]:A

## Q3. Estado de Previa/Raw

- A. **En memoria (signal) por artefacto abierto; por defecto Previa; no persiste tras F5 (recomendado)**.
- B. Persistir en localStorage.
- C. Sin conmutador (solo Previa).

[Answer]:A

## Q4. Migración de `DocumentViewer` (ADR-006) en U1

- A. **Migrar los usos de Pipeline y Aprobaciones a `ContentViewComponent` en U1 y retirar `DocumentViewer` cuando la paridad (JSON/TSV/CSV/imágenes/HTML sandbox/zoom/fullscreen/bookmark) pase sus pruebas (recomendado)**.
- B. Mantener ambos indefinidamente.
- C. Retirar `DocumentViewer` sin migrar (no recomendado).

[Answer]:A

## Consolidated Summary Confirmation

- **Render**: parser Markdown con AST + sanitizador; el HTML del documento nunca se ejecuta.
- **Índice**: lista plana con sangría por nivel H1–H6; salto a sección.
- **Previa/Raw**: estado en memoria por artefacto (signal), por defecto Previa, no persiste tras F5.
- **Migración**: migrar Pipeline/Aprobaciones a `ContentViewComponent` en U1 y retirar `DocumentViewer` tras pasar paridad.

[Answer]: Looks correct
