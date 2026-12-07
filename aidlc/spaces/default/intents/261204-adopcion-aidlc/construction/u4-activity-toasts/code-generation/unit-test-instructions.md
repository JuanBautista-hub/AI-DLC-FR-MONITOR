# Unit Test Instructions — U4 (u4-activity-toasts)

## Frameworks

- **BDD**: Cucumber.js (`features/activity.feature`).
- **Unitarias**: TestBed (Karma/Jasmine).

## Comandos (scoped a esta unidad)

- BDD: `npx cucumber-js features/activity.feature`
- Unitarias: `npx ng test --watch=false --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`

Desde la raíz; solo cubren U4.

## Comandos de la reparación (backend)

El repositorio no tiene runner de pruebas para `server/` y este intento no añade
uno. El backend nuevo (`GET /api/activity` y el formato RFC 9457) se verifica en
caliente:

```
# 1. Arrancar el servidor apuntando al aidlc/ de este workspace
$env:AIDLC_ROOT = "<repo>\aidlc"; node server.js

# 2. Comprobaciones (127.0.0.1:5600)
GET /api/activity                                          -> 200 application/json (lista de ActivityEventView)
GET /api/activity  (Origin: http://evil.example.com)       -> 403 application/problem+json
GET /api/file?path=../../package.json                      -> 400 application/problem+json
```

## Cobertura

- Piso del equipo: 80% de líneas para código nuevo (Build and Test sobre la suite completa).
- Comando: `npx ng test --watch=false --code-coverage --include='src/app/activity/**/*.spec.ts' --include='src/app/shared/toast/**/*.spec.ts'`
- El código de `server/` no lo cubre Karma: se cubre con aserciones BDD sobre las
  funciones puras (`toActivityEvents`, `problemBody`) y con la verificación en caliente.

## Mocking / datos

- Servicios de U1 mockeados con eventos (actor, hora, nivel).
- SSE simulado emitiendo eventos.
- El audit del backend se construye en los pasos BDD con la forma de `parseAudit`
  (`time`, `event`, `fields.Stage`, `fields.Agent`).

## Orden (custom)

1. BDD primero.
2. Prueba unitaria antes de cada componente.
3. BDD en verde + refactor.
