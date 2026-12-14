# NFR Requirements — Preguntas (u1-workspace-skeleton)

## N1. Librería Markdown + sanitizador

- A. **`marked` + `DOMPurify` (recomendado, licencia permisiva, AST + sanitización)**.
- B. `markdown-it` + `DOMPurify`.
- C. Otro.

[Answer]:A

## N2. Caché del render

- A. **Cachear el AST por contenido; conmutar Previa/Raw no re-parsea (recomendado)**.
- B. Sin caché.

[Answer]:A

## N3. Accesibilidad (NFR3)

- A. **Nivel básico: teclado, foco visible, contraste 4.5:1, landmarks (recomendado)**.
- B. Sin requisito de accesibilidad en U1.

[Answer]:A

## N4. Mensajes de error

- A. **Mostrar `title`/`detail` (RFC 9457) sin trazas internas (recomendado)**.
- B. Mostrar el error crudo.

[Answer]:A

## Consolidated Summary Confirmation

- **Markdown**: `marked` + `DOMPurify`.
- **Caché**: AST por contenido; conmutar Previa/Raw no re-parsea.
- **Accesibilidad**: básico (teclado, foco, contraste 4.5:1, landmarks).
- **Errores**: `title`/`detail` (RFC 9457) sin trazas internas.

[Answer]: Looks correct
