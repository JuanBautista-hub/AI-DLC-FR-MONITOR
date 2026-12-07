# Performance Requirements — U3 (u3-approvals)

Rendimiento de la vista de aprobaciones (lista de pendientes e historial de decisiones). Deriva de NFR4 (local-first) de `requirements.md`.

Fuentes: `functional-spec.md`, `frontend-components.md`, `requirements.md`, `contract-summary.md` (C1/C2/C3/C4) y `technology-stack.md`.

Los objetivos numéricos no se vuelven a preguntar: derivan de las respuestas ya registradas para U1 y U2, que fijan los mismos objetivos locales para el visor.

## NFR4.2 — Rendimiento local de la vista de aprobaciones

- **Respuesta de API**: `GET /api/approvals` y `GET /api/approvals/history` (C1) responden en < 200 ms en la máquina de desarrollo.
- **Render inicial**: la vista de aprobaciones muestra pendientes e historial en < 1 s.
- **Actualización por SSE**: un evento de C2 (`sync` o `approval`) se refleja en la lista que le corresponde en < 1 s, sin recargar la página.
- **Apertura del documento**: el render del documento es responsabilidad de `DocumentViewerComponent` (U2); el panel solo entrega la ruta, sin medirlo.
- **Historial acotado** (Q2 = B): el historial muestra como máximo las **100 decisiones más recientes**; el resto queda accesible bajo demanda. Eso exige que `GET /api/approvals/history` admita paginación (`limit`/`offset`), que C1 todavía no declara (dependencia abierta con el backend, dueño de C1).
- **Aislamiento de listas**: pendientes e historial son listas independientes; el fallo o la recarga de una no bloquea la otra.
- **Recursos**: sin límites de contenedores; el proceso Node sirve localmente en `127.0.0.1:5600`.

## Medición

- Verificación manual/local en el checkpoint; no hay entorno de carga ni herramienta de medición de tiempos.
- Las pruebas unitarias (TestBed) y BDD (Cucumber) no miden tiempos de red reales, pero validan que la carga de las listas no bloquea el hilo de la UI.
