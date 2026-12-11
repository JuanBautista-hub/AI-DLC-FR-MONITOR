# Configuración CD

## Estado

**No aplicable en el alcance actual.** No se configura un proveedor de CD, un workflow de despliegue, un registro de artefactos ni credenciales de entorno.

## Ejecución local

La aplicación se ejecuta en la máquina de desarrollo mediante `npm start` y escucha en `127.0.0.1:5600`. No se promueve ningún artefacto a staging o producción.

## Condición para habilitar CD

Si el producto deja de ser exclusivamente local, se deberá definir primero el proveedor, los entornos, los secretos, los smoke tests, las métricas de salud y el procedimiento de rollback antes de crear automatización de despliegue.

## Inputs revisados

- `construction/ci-pipeline/ci-config.md`: confirma que no existe CD remoto.
- `construction/ci-pipeline/quality-gates.md`: define los gates previos a cualquier promoción.
- `infrastructure-specification`: no existe porque no hay infraestructura remota en el alcance actual.
- `cicd-pipeline`: no existe porque el equipo mantiene el despliegue exclusivamente local.
