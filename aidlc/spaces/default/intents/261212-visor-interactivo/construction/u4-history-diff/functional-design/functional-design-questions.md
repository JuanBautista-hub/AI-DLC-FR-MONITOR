# Preguntas de Functional Design — u4-history-diff

## Q1. Architecture — Archivos sin historial de Git

`contract-summary.md` deja abierta la cobertura del historial para todos los artefactos bajo `aidlc/`. El `.gitignore` actual excluye rutas de estado local como `.aidlc-engine/` y `runtime-graph.json`; el endpoint puede encontrar un archivo existente que no tenga revisiones Git. ¿Qué debe ver la persona en ese caso?

- A. Mostrar el archivo y los metadatos normalmente, devolver historial vacío y presentar en la UI “Sin historial Git disponible”. **(Recommended)**
- B. Rechazar la consulta de historial con un error RFC 9457, aunque el archivo exista.
- C. Otro comportamiento (descríbelo).
- D. Aplicar otro criterio de disponibilidad de historial (descríbelo).
- E. Dejar la decisión pendiente hasta medirla en el repositorio.
- X. Other (please specify)

[Answer]: A. Historial vacío (Recommended)

## Assumptions & Open Questions

None.

## Q2. Architecture — Diff de gran tamaño

El viewer existente limita los archivos de texto a 512 KiB por revisión (`server/infra/config.ts`). El diseño de Diff debe precisar cuándo mostrar el estado “Diff truncado” para no bloquear la pestaña con una salida excesiva. ¿Qué límite y resultado parcial prefieres?

- A. Calcular el diff completo con contenidos C2b y, si excede 1.000 líneas de salida, mostrar las primeras 1.000 con aviso “Diff parcial” y el total disponible. **(Recommended)**
- B. Si supera 1.000 líneas de salida, no mostrar líneas parciales; presentar “Diff demasiado grande” y mantener accesibles Previa/Raw.
- C. No imponer límite de salida; el máximo de 512 KiB por revisión es suficiente y no se necesita estado truncado.
- D. Usar otro límite o tratamiento (descríbelo).
- E. Dejar el límite pendiente de medir con un artefacto de referencia.
- X. Other (please specify)

[Answer]: A. Mostrar hasta 1.000 líneas (Recommended)
