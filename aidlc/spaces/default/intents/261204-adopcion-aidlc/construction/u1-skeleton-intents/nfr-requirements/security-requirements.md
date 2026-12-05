# Security Requirements — U1 (u1-skeleton-intents)

Requisitos de seguridad de la vista de Intents. Derivan de NFR4 (local-first) de `requirements.md`.

## NFR4.3 — Exposición de datos y superficies

- La vista es de **solo lectura**; no escribe en el workspace AI-DLC.
- **Sin secretos** en el frontend ni en el bundle.
- Las **rutas de documento** se confinan a la raíz AI-DLC (no `..`, no segmentos ocultos).
- La seguridad de transporte local se apoya en `Host`/`Origin` y token del backend (postura existente del visor).

## NFR4.4 — Errores

- Las respuestas de error de la API usan **RFC 9457** (`application/problem+json`); la UI no muestra detalles internos (rutas, stack traces).
- Los errores se presentan con mensajes claros en español y una acción de reintento.

## Amenazas consideradas

| Amenaza | Mitigación |
|---|---|
| Fuga de datos locales | Solo lectura; sin secretos en la UI |
| Documento fuera de la raíz | Confinamiento de rutas (backend) |
| Fuga de detalle interno en errores | RFC 9457 sin internals |
