# Instrucciones de pruebas — `u1-pre-construction-backend`

## Runner y configuración

- Runner: `node:test` (Node nativo); no requiere configuración nueva.
- El plan ejecuta la compilación del servidor antes de la suite; no es parte del comando de pruebas unit-scoped.
- **Comando exacto de pruebas U1** (desde la raíz del workspace):

```bash
node --test server/tests/pre-construction-reminders.test.js server/tests/pre-construction-design.test.js server/tests/pre-construction-routes.test.js
```


## Cobertura

- Mantener verdes las pruebas de defaults/validación/estados, lectura confinada, rutas C1 y stream C2.
- Añadir cobertura de autorización C2 para token válido, ausente e inválido, y origen no permitido.
- No reducir el piso de cobertura del proyecto (80 % de líneas para Angular y servidor); Build and Test verifica el piso con la suite completa del proyecto, no con este comando parcial por unidad.

## Dobles y datos

- Reutilizar los helpers de workspace, servidor y store aislados que ya existen en las suites de Pre-Construction.
- No usar secretos reales; las pruebas emplean el token de sesión sintético del servidor de pruebas.
- Mantener los artefactos temporales dentro de los directorios temporales que crean los helpers existentes y limpiarlos al finalizar cada test.

## Secuencia de prueba

1. Ejecutar la compilación del servidor y la baseline existente de las tres suites U1.
2. Escribir primero las regresiones unit/integración de autenticación SSE y ejecutar la suite de rutas para confirmar el fallo inicial esperado.
3. Implementar la autorización C2 y volver a ejecutar el comando exacto U1.
