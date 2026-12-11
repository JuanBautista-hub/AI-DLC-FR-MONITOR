# Plan de pruebas de carga

## Estado actual

No se ejecuta una prueba de carga remota porque no existe un entorno compartido ni un objetivo de tráfico aprobado.

## Trabajo futuro

Definir usuarios concurrentes, duración, rutas críticas, percentiles de latencia, throughput, tasa de errores y criterios de abortado antes de ejecutar la prueba.

## Inputs revisados

- `performance-requirements`: no existe un requisito cuantitativo aprobado para carga.
- `performance-design`: no existe un diseño de performance remoto aplicable.
- `operation/observability-setup/dashboards.md`: confirma que no hay dashboard remoto ni series temporales disponibles.
