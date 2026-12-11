# Estrategia de despliegue

## Estrategia actual

No hay despliegue remoto. La estrategia vigente es ejecución local controlada por el desarrollador.

## Promoción de entornos

No existen los entornos dev, staging o producción como destinos gestionados. Por ello no aplican blue/green, canary, rolling, ventanas de cambio ni aprobaciones de producción.

## Feature flags

No se introduce un sistema de feature flags. Las funcionalidades se controlan mediante el código versionado y las revisiones de pull request establecidas por GitHub Flow.

## Revisión futura

La estrategia deberá revisarse antes de cualquier distribución externa o alojamiento, incluyendo criterios de tráfico, abortado, salud y observabilidad.
