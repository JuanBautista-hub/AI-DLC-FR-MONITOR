# Resumen de código — `u1-pre-construction-backend`

## Archivos creados o modificados

| Archivo | Cambio |
|---|---|
| `server/routes/pre-construction-routes.ts` | C2 valida mismo origen y token `x-viewer-token` antes de abrir el stream, reutilizando la autorización HTTP C1. |
| `server/tests/pre-construction-routes.test.js` | SSE con token válido y regresiones para origen no permitido, token ausente e incorrecto; se conserva la verificación de snapshots y reconexión. |

## Decisiones de implementación

- Los errores de autorización siguen el formato RFC 9457 con HTTP 403.
- No cambia el payload, heartbeat, snapshots ni el comportamiento de `Last-Event-ID` de C2.
- La actualización del cliente a fetch streaming corresponde a U2; U1 ya exige el encabezado para aceptar la conexión.
- Se conservó el contrato C1 aprobado, incluido el riesgo R-01 aceptado en su gate.

## Verificación

- `npm run build:server`: correcto.
- `node --test server/tests/pre-construction-reminders.test.js server/tests/pre-construction-design.test.js server/tests/pre-construction-routes.test.js`: 51/51 pruebas aprobadas.
- Baseline previo al cambio: build y las tres suites aprobadas.
- No quedaron pruebas escritas sin ejecutar.

## Desviaciones

Ninguna respecto al plan aprobado.
