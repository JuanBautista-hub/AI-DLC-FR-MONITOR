# Personas — aidlc-viewer

## P1 — Desarrollador/operador de AI-DLC

- **Nombre**: Ada, operadora de AI-DLC.
- **Rol**: desarrolladora que ejecuta intents con AI-DLC y revisa el progreso del flujo en el visor local.
- **Objetivos**:
  - Ver el estado real de intents, etapas y aprobaciones sin abrir decenas de archivos.
  - Decidir aprobaciones con el documento a revisar a la vista.
  - Detectar bloqueos o trabajo pendiente al instante.
- **Dolores**:
  - Inspección manual de `aidlc-state.md`, `audit/*.md` y artefactos.
  - Refrescos por sondeo que no reflejan el estado real a tiempo.
  - No saber con claridad qué aprobación está pendiente ni qué documento revisar.
- **Contexto**: ejecuta el visor en local (`127.0.0.1:5600`), en un solo usuario/proceso; es también quien aprueba cada gate del flujo.
- **Frecuencia**: alta durante una sesión de trabajo AI-DLC.

## Relaciones y prioridad

- Es la única persona del primer cambio (Q1 = A). Las personas de equipo/mob y de agentes/integraciones quedan fuera de este alcance.
- Prioridad: P1 es Must Have para todo el primer cambio.
