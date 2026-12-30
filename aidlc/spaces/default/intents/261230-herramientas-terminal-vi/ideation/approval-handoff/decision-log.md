# Decision Log — Ideation

Registro de las decisiones tomadas durante la fase de Ideation para el intent `261230-herramientas-terminal-vi`.

| ID | Fecha | Etapa | Decisión | Fuente / Racional |
|---|---|---|---|---|
| D-01 | 2026-12-30 | Intent Capture | Alcance de trabajo `feature` seleccionado por el flujo. | `aidlc-state.md`, Scope. |
| D-02 | 2026-12-30 | Intent Capture | Las "funciones" a integrar son las mejoras aprobadas para `/app/terminal` (allowlist, CPU/RAM, contexto AI-DLC, aviso de espera, xterm, localStorage, E2E Playwright). | Q1 de `intent-capture-questions.md`. |
| D-03 | 2026-12-30 | Intent Capture | Problema: trabajo manual repetido al responder gates, lanzar terminal y monitorear sesiones largas sin aprobar a ciegas; cliente: dueño/desarrollador local. | Q2, Q3 de `intent-capture-questions.md`. |
| D-04 | 2026-12-30 | Intent Capture | Éxito: Angular y backend con unitarias, E2E base, build/lint en verde y piso de 80 % de líneas. | Q4 de `intent-capture-questions.md`. |
| D-05 | 2026-12-30 | Intent Capture | Fuera de la primera versión: multi-sesión PTY en backend (Map de sesiones), migración completa de `public/` a Angular y despliegue/CI/contenedores nuevos. | Q9 de `intent-capture-questions.md`. |
| D-06 | 2026-12-30 | Market Research | Etapa omitida: herramienta interna sin posicionamiento externo ni consideración build-vs-buy. | Condición de la etapa; `intent-statement.md`. |
| D-07 | 2026-12-30 | Feasibility | Se permite modificar `/api/agent/start` con pruebas; la allowlist rechaza lanzadores no permitidos con RFC 9457. | Q1 de `feasibility-questions.md`. |
| D-08 | 2026-12-30 | Feasibility | Se pueden añadir `devDependencies` (Playwright y addons de xterm) si se necesitan en local y CI. | Q2 de `feasibility-questions.md`. |
| D-09 | 2026-12-30 | Feasibility | Sin requisitos regulatorios; entorno local Windows Node >= 18 con degradación si falta una API; sin AWS ni servicios cloud; una persona full-stack sin plazo/presupuesto formal. | Q3–Q8 de `feasibility-questions.md`. |
| D-10 | 2026-12-30 | Scope Definition | Mínimo viable: allowlist en `/api/agent/start` + selector de launcher con historial/último launcher en `localStorage`. Must Have: allowlist, chip CPU/RAM, contexto AI-DLC en header, botón "Revisar artefacto" y aviso de espera. Should: búsqueda/enlaces/exportar buffer xterm, historial completo de comandos, E2E Playwright. | Q1–Q3, Q7 y Q8 de `scope-definition-questions.md`. |
| D-11 | 2026-12-30 | Scope Definition | Secuenciación risk-first (allowlist primero) y walking skeleton launcher permitido → `/api/agent/start` valida → PTY → terminal → último launcher en `localStorage`. | Q4 y Q6 de `scope-definition-questions.md`. |
| D-12 | 2026-12-30 | Scope Definition | Dependencias: allowlist precede a lanzadores/historial; historial requiere lista aprobada; Playwright depende de pantallas/flujos; contexto del header requiere datos de gates/artefactos del backend o SSE. | Q5 de `scope-definition-questions.md`. |
| D-13 | 2026-12-30 | Team Formation | Etapa omitida: proyecto de un solo desarrollador; sin equipo ni mob. | Condición de la etapa; Q5 de `feasibility-questions.md`. |
| D-14 | 2026-12-30 | Rough Mockups | Punto de entrada: ventana flotante "Terminal del agente" en `/app/terminal`; header consistente con Iniciar, CPU/RAM, chips de Gate, contexto AI-DLC, Revisar artefacto y controles `[-][#][PiP][x][⋮]`; Boceto 2b con dos Gates pendientes y barra `aria-live`; menú de inicio con historial de comandos; menú de ventana con Exportar buffer/Detener sesión; accesibilidad WCAG 2.1 AA. | Q1–Q8 de `rough-mockups-questions.md`; revisiones review-01 a review-07. |
| D-15 | 2026-12-30 | Rough Mockups | Selección de chips de Gate: clic, `Enter` o `Espacio` (el foco al tabular no cambia la selección), `aria-pressed="true"` con indicador no cromático; con varios Gates pendientes sin selección, el primero de izquierda a derecha; la selección persiste al mover el foco a `[Revisar artefacto]`. | Regla de `wireframes.md` (Boceto 2b), R-15, R-16 y R-19/R-20. |
| D-16 | 2026-12-30 | Approval & Handoff | Intent y alcance confirmados; riesgos críticos aceptados con sus mitigaciones; un full-stack sin plazo ni presupuesto formal; bocetos reflejan la visión; market research y mobs/equipo no aplican. | Q1–Q6 de `approval-handoff-questions.md`. |
| D-17 | 2026-12-30 | Approval & Handoff | Recomendación **GO** para Inception con las restricciones registradas: alcance in/out acordado, allowlist risk-first, walking skeleton y gates de calidad. | `initiative-brief.md`, `scope-document.md`. |
