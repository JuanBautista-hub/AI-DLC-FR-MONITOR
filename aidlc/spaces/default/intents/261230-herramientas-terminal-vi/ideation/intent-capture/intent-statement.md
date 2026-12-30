# Intent Statement — Mejoras de /app/terminal en AI-DLC-FR-MONITOR

## Problem Statement

El operador que usa el visor realiza trabajo manual repetido al responder gates, lanzar la terminal y monitorear sesiones largas sin aprobar a ciegas. [Q2]

El trabajo buscado es integrar las mejoras aprobadas para `/app/terminal` en AI-DLC-FR-MONITOR: allowlist de lanzadores en `/api/agent/start`, chip de estado enriquecido con métricas CPU/RAM del sistema (módulo `os`), contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto", aviso de "esperando tu respuesta", búsqueda/enlaces de rutas/exportar buffer en xterm, historial y último launcher en `localStorage`, y pruebas E2E base con Playwright (sin multi-sesión PTY). [Q1]

## Target Customer

El cliente es el propio desarrollador u operador que usa el visor localmente en su máquina. [Q3]

## Success Metrics

- Las funciones integradas en Angular y backend, con pruebas unitarias, E2E base, build y lint en verde, y un piso de 80 % de líneas. [Q4]

## Initiative Trigger

- Integrar de forma ordenada las mejoras de terminal y seguridad sobre el estado actual del proyecto antes de continuar con nuevas etapas. [Q5]

## Initial Scope Signal

- **Workflow-selected scope (workflow-selected)**: `feature` [scope]
- **User-confirmed product boundary — incluido en la primera versión**: las mejoras aprobadas para `/app/terminal` en AI-DLC-FR-MONITOR (allowlist de lanzadores en `/api/agent/start`, chip de estado con CPU/RAM vía módulo `os`, contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto", aviso de "esperando tu respuesta", búsqueda/enlaces de rutas/exportar buffer en xterm, historial y último launcher en `localStorage`, y pruebas E2E base con Playwright sin multi-sesión PTY). [Q1]
- **User-confirmed product boundary — fuera de la primera versión**: múltiples sesiones/pestañas PTY en backend (Map de sesiones), migración completa de `public/` a Angular, y despliegue/CI/contenedores nuevos. [Q9]

## Assumptions & Open Questions

None.
