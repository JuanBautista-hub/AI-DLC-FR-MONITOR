# Scope Definition & Prioritization — Questions

## Q1. [Producto] ¿Cuál es el mínimo viable que entrega valor primero?

El intent agrupa varias mejoras para `/app/terminal`; necesito saber qué porción mínima justifica una primera entrega.

- A. Seguridad y lanzadores: allowlist en `/api/agent/start` más el selector de launcher con historial y último launcher en `localStorage`.
- B. Visibilidad de sesión: chip de estado con CPU/RAM, aviso de "esperando tu respuesta" y contexto AI-DLC en el header.
- C. Productividad en xterm: búsqueda, enlaces de rutas y exportar buffer.
- D. Solo pruebas E2E base con Playwright sobre lo ya existente.
- E. No definido todavía.
- X. Other (please specify)

[Answer]: A. Seguridad y lanzadores: allowlist en /api/agent/start más el selector de launcher con historial y último launcher en localStorage como primer corte de valor seguro.

## Q2. [Producto] ¿Qué capacidades son imprescindibles (Must Have) para la primera versión? (selecciona todas las que apliquen)

Define el límite de lo que no puede faltar en el primer corte.

- A. Seguridad de lanzadores: allowlist en `/api/agent/start`.
- B. Estado y contexto: chip con CPU/RAM, contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto", y aviso de "esperando tu respuesta".
- C. Herramientas de terminal: búsqueda, enlaces de rutas y exportar buffer en xterm; historial y último launcher en `localStorage`.
- D. Pruebas E2E base con Playwright.
- E. Ninguna es imprescindible todavía.
- X. Other (please specify)

[Answer]: A, B (Must Have: allowlist en /api/agent/start, chip con CPU/RAM, contexto AI-DLC en el header con chips de Gate dinámicos, botón "Revisar artefacto" y aviso de "esperando tu respuesta").

## Q3. [Producto] ¿Qué capacidades quedan explícitamente como deseables (Should/Could), no bloqueantes para la primera versión? (selecciona todas las que apliquen)

Separa lo importante pero no crítico de lo imprescindible.

- A. Chip de estado enriquecido con métricas CPU/RAM del sistema (módulo `os`).
- B. Contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto".
- C. Aviso de "esperando tu respuesta".
- D. Búsqueda, enlaces de rutas y exportar buffer en xterm; historial y último launcher en `localStorage`.
- E. Ninguna: todas las identificadas son Must Have.
- X. Other (please specify)

[Answer]: D (Should/Could no bloqueantes para el primer corte: búsqueda, enlaces de rutas y exportar buffer en xterm; historial y último launcher en localStorage).

## Q4. [Producto] ¿Qué orden de secuenciación prefieres para implementar?

Orienta la priorización del backlog y el primer corte.

- A. Risk-first: primero la allowlist de lanzadores y las pruebas de seguridad (riesgo R-01).
- B. Dependency-first: primero un walking skeleton que conecta UI → API → PTY y luego el resto.
- C. Value-first: primero lo más visible para el operador (chip de estado, aviso de espera, contexto AI-DLC).
- D. Por capas: backend primero y frontend después.
- E. No definido todavía.
- X. Other (please specify)

[Answer]: A. Risk-first: primero cerrar el riesgo de seguridad con la allowlist de lanzadores y sus pruebas.

## Q5. [Producto] ¿Qué dependencias entre capacidades hay que respetar? (selecciona todas las que apliquen)

Ayuda a ordenar el backlog y detectar bloqueos.

- A. La allowlist en `/api/agent/start` es requisito previo para los lanzadores seguros (opencode/claude/kiro-cli) y para el historial/último launcher.
- B. El historial/último launcher en `localStorage` depende de identificar cada launcher y de la lista aprobada.
- C. Las pruebas E2E con Playwright dependen de que existan las pantallas y flujos a recorrer.
- D. El contexto AI-DLC en el header depende de datos de gates/artefactos ya disponibles en el backend o por SSE.
- E. No hay dependencias especiales / no definido todavía.
- X. Other (please specify)

[Answer]: A, B, C, D (Todas aplican: la allowlist precede a los lanzadores e historial, el historial requiere la lista aprobada, Playwright depende de las pantallas listas y el contexto del header requiere los datos de gates/artefactos del backend).

## Q6. [Producto] ¿Qué slice mínimo de extremo a extremo (walking skeleton) debe ir primero?

Las prácticas del equipo piden construir primero un slice mínimo que conecte las piezas reales y se ejecute de verdad.

- A. Lanzar un launcher permitido desde el botón de inicio → `/api/agent/start` valida la allowlist y abre el PTY → la terminal muestra la sesión y el último launcher queda en `localStorage`.
- B. Mostrar el chip de estado y el aviso de "esperando tu respuesta" con datos reales del servidor.
- C. Búsqueda, enlaces de rutas o exportar buffer en xterm con una ruta real.
- D. No definido; que se elija en una etapa posterior.
- E. No aplica / no se requiere walking skeleton.
- X. Other (please specify)

[Answer]: A (Walking skeleton ideal: lanzar un launcher permitido desde el botón de inicio → /api/agent/start valida la allowlist y abre el PTY → la terminal muestra la sesión y el último launcher queda en localStorage).

## Q7. [Producto] Resolución de contradicción: ¿dónde entra el historial y el último launcher en `localStorage`?

En Q1/Q6 el historial/último launcher aparece dentro del mínimo viable y del walking skeleton, pero en Q3 lo marcaste como deseable no bloqueante de la primera versión. ¿Qué debe ser?

- A. El último launcher en `localStorage` entra en el walking skeleton y la primera versión; el historial completo queda como deseable.
- B. Todo el historial/último launcher queda como deseable y fuera del primer corte; el walking skeleton no lo incluye.
- C. Todo el historial/último launcher entra en la primera versión como Must Have.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (El último launcher en localStorage entra en el walking skeleton y la primera versión; el historial completo de comandos queda como deseable / Should Have).

## Q8. [Producto] ¿Qué estatus tienen las pruebas E2E base con Playwright en la primera versión?

En Q2 no las marcaste como Must Have y Q3 no ofrecía esa opción; el intent original sí las pide.

- A. Entran como Should Have (deseables, no bloquean el primer corte).
- B. Entran como Must Have (imprescindibles para la primera versión).
- C. Quedan fuera de esta primera versión.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Entran como Should Have: deseables para validar el flujo de extremo a extremo en navegador, pero no bloquean el primer corte).

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
