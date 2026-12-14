# Diseño de monitorización — U7: panel de herramientas

## Alcance y fuentes

Fuentes: `performance-design.md`, `security-design.md`, `logical-components.md`, `performance-requirements.md`, `security-requirements.md` y `contract-summary.md`. El panel es parte de una herramienta local; no se instala un agente, colector, dashboard ni servicio de alertas.

## Métricas & KPIs

| Metric | Source | Threshold | Why it matters |
|---|---|---|---|
| Tiempo de «Saltar» hasta que el encabezado queda visible | Verificación automatizada/manual de UI sobre el artefacto estándar (~500 líneas) | <3 s en el criterio de aceptación NFR1.1; no es alerta operativa | Comprueba la interacción de navegación |
| Resultado de cargar detalle, archivos e historial | Estados de la UI en pruebas de integración | Sin objetivo de disponibilidad continuo; errores deben ser visibles | Verifica degradación sin bloquear lectura |
| Rechazo de consulta rápida por asistente ocupado | Estado del asistente existente | Sin umbral operativo; debe mostrarse el rechazo | Evita duplicar o perder una entrada |

## Alerts

| Alert | Condition | Severity | Routes to |
|---|---|---|---|
| Ninguna alerta operacional nueva | No hay servicio remoto ni monitor continuo en el modelo local | — | — |

## SLIs / SLOs

| SLI | SLO target | Measurement window |
|---|---|---|
| Navegación a sección (NFR1.1) | Criterio funcional <3 s; no se declara SLO de disponibilidad | Medición en prueba/manual sobre artefacto estándar, no ventana operacional |
| Carga del historial/diff | Sin SLO numérico en U7; el baseline corresponde a U4 | Pruebas de integración al validar cambios, no monitoreo continuo |

Las aserciones de prueba y los tiempos observados no se presentan como monitorización operacional. No hay un propietario de alertas ni una ruta de guardia porque no existe entorno desplegado.

## Logs & Tracing

U7 no agrega logs, trazas, correlación ni telemetría. Los errores de API se muestran en la UI y se conservan los registros existentes del servidor. No se registran prompts, contenido del artefacto ni tokens.
