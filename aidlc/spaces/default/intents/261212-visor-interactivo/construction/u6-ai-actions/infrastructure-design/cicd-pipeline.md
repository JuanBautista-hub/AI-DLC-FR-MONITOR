# Integración continua — U6: acciones de IA

U6 no introduce un pipeline de despliegue. Se ejecuta dentro del proceso local actual. Las comprobaciones se ejecutan en el workflow existente `.github/workflows/ci.yml`, en el job `quality`, para `pull_request` y para push a `main`. U6 aporta sus escenarios, pruebas y criterios de aceptación al job; U8 es responsable de los cambios compartidos de cobertura, lint y formato, no de volver a ejecutar los mismos checks.

## Etapas de CI

1. El job global instala dependencias desde el lockfile con `npm ci`.
2. El job global ejecuta los escenarios BDD con `npx cucumber-js`; U6 aporta los escenarios pertinentes en español.
3. El job global ejecuta pruebas unitarias de Angular con `npx ng test --watch=false --include='src/app/**/*.spec.ts'` y cobertura con `npx ng test --watch=false --code-coverage`; U6 aporta las pruebas de su servicio y consumo SSE.
4. El job global verifica el piso de cobertura de Angular con `npm run verify:coverage` y el del servidor con `npm run test:server:coverage`; U6 aporta las pruebas de servidor aplicables. U8 mantiene estos gates compartidos.
5. El job global construye la aplicación Angular con `npm run build:app` y los estilos CSS con `npm run build:css`.
6. El job global ejecuta `npm run lint` y `npm run format:check:all`; U8 mantiene estos gates compartidos.

## Comprobaciones específicas de U6

- Verificar el flujo `start`/`delta`/`done`, error, cancelación y cierre prematuro.
- Comprobar que cancelar aborta el transporte, conserva el texto parcial como incompleto y no permite aplicar eventos tardíos.
- Comprobar que cerrar el flotante conserva el estado, y que un reintento usa un identificador nuevo y la misma instantánea.
- Comprobar que no se emite una segunda solicitud mientras hay una activa.
- Confirmar que `paths` e `history` permanecen vacíos en la petición de bloque y que el texto de bloque solo viaja en `prompt`.
- Confirmar que ni el texto marcador ni credenciales ficticias aparecen en los registros del servidor.
- Ejecutar la prueba de rendimiento establecida para 500 líneas y 5 segundos a 1024 px.

## Entornos, promoción y recuperación

No hay promoción a entornos remotos para U6. La recuperación de la solicitud ocurre en la aplicación mediante Cancelar o Reintentar; el reintento crea una solicitud independiente y no presenta como completa una respuesta interrumpida. Los cambios del pipeline global, incluidos los gates de cobertura y formato, pertenecen a U8.

## Secretos

El pipeline no debe imprimir la configuración del proveedor ni valores de autenticación. Las pruebas usan credenciales ficticias y verifican que los logs no contienen esos valores.
