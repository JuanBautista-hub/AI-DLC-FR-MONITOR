# NFR Requirements — U2 (u2-pipeline-document)

Requisitos no funcionales de pipeline + documento.

## Q1. [Quality] Rendimiento

A. Respuesta de API < 200 ms; render del timeline < 1 s; apertura de documento (Markdown) < 1 s; refresco SSE < 1 s.
B. Otros objetivos (describir).
X. Other (please specify)

[Answer]:A

## Q2. [DevSecOps] Seguridad del render de documentos

A. Markdown escapado y sandbox; sin scripts ejecutables; rutas confinadas a la raíz AI-DLC; documentos no disponibles muestran aviso sin bloquear.
B. Otra política (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Architecture] Stack y pruebas

A. Angular + Tailwind + Angular CDK; reutiliza `ViewerDataService`/`ViewerStateService` de U1; pruebas con TestBed (Karma/Jasmine) + Cucumber para BDD.
B. Otro stack (describir).
X. Other (please specify)

[Answer]:A
