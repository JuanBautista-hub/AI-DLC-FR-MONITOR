# NFR Design — U2 (u2-pipeline-document)

Diseño de patrones NFR de pipeline y documento.

## Q1. [Quality] Diseño de rendimiento

A. Carga del documento bajo demanda, render incremental del Markdown, sin caché persistente; refresco del timeline por SSE.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Q2. [DevSecOps] Diseño de seguridad del documento

A. Sanitización/escape del Markdown y HTML (sandbox), CSP, rutas confinadas, errores RFC 9457 sin internos.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Architecture] Componentes lógicos y dominios de fallo

A. `DocumentViewerComponent` aislado; un fallo de documento degrada solo el panel, no el timeline ni el shell.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A
