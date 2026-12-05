# Performance Requirements — U1 (u1-skeleton-intents)

Requisitos de rendimiento de la vista de Intents. Derivan de NFR4 (local-first) de `requirements.md`.

Contexto: `functional-spec.md` (flujo de la vista de Intents) y `contract-summary.md` (C1/C2).

## NFR4.2 — Rendimiento local de la vista

- **Respuesta de API**: las llamadas de `ViewerDataService` a la API local responden en < 200 ms en la máquina de desarrollo.
- **Render inicial**: la vista de Intents muestra su primer contenido en < 1 s.
- **Actualización por SSE**: un evento `sync`/`change` se refleja en la UI en < 1 s, sin recargar.
- **Recursos**: sin límites de contenedores; el proceso Node sirve localmente en `127.0.0.1:5600`.

## Medición

- Verificación manual/local en el checkpoint; no hay entorno de carga.
- Las pruebas unitarias (node:test) y BDD (Cucumber) no miden tiempos de red reales, pero validan que el flujo de datos no bloquea la UI.
