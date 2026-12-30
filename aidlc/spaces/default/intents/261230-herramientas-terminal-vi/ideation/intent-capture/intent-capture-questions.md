# Intent Capture & Framing — Questions

## Sources

- [desc] Initial description: "haz un plan para integrar esas funciones"
- [scope] Workflow-selected scope: `feature`.

## Q1. [Producto] ¿A qué funciones te refieres con "esas funciones"?

El registro solo guarda la frase "haz un plan para integrar esas funciones" y en el árbol de trabajo hay cambios recientes de terminal sin commitear; necesito confirmar cuáles son las funciones que hay que integrar.

- A. Los comandos rápidos y los lanzadores de terminal nuevos (`src/app/terminal/terminal-view/quick-commands.ts` y `terminal-launchers.ts`).
- B. Las mejoras recientes de la terminal del agente que están en el árbol de trabajo sin commitear (controles de ventana, Picture-in-Picture, iniciar con opencode/claude/kiro-cli, etc.).
- C. Ambas (A y B).
- D. Funciones de la interfaz heredada de `public/` que todavía faltan en la app Angular.
- E. No definido todavía.
- X. Other (please specify)

[Answer]: X. Other (please specify): Las mejoras aprobadas para /app/terminal en AI-DLC-FR-MONITOR: allowlist de lanzadores en /api/agent/start, chip de estado enriquecido con métricas CPU/RAM del sistema (módulo os), contexto AI-DLC en el header con chips de Gate dinámicos y botón "Revisar artefacto", aviso de "esperando tu respuesta", búsqueda/enlaces de rutas/exportar buffer en xterm, historial y último launcher en localStorage, y pruebas E2E base con Playwright (sin multi-sesión PTY).

## Q2. [Producto] ¿Qué problema o necesidad resuelve integrar esas funciones?

Entender el problema me permite encuadrar el intent y saber qué valor espera el usuario.

- A. Evitar trabajo manual repetido del operador al responder gates y lanzar la terminal.
- B. Que el visor Angular sea la única interfaz mantenida y deje de depender de la interfaz heredada de `public/`.
- C. Dejar el proyecto listo y verificado (pruebas, cobertura 80 %, lint) antes de integrar a `main`.
- D. Documentar un plan para ordenar trabajo ya hecho; no hay un problema urgente.
- E. No definido todavía.
- X. Other (please specify)

[Answer]: A. Evitar trabajo manual repetido del operador al responder gates, lanzar la terminal y monitorear sesiones largas sin aprobar a ciegas.

## Q3. [Producto] ¿Quién es el cliente o usuario que se beneficia y qué dolor tiene?

Ayuda a enfocar el intent en quien usa el visor.

- A. Solo el desarrollador u operador que usa el visor localmente en su máquina.
- B. Un equipo de desarrollo interno que comparte el visor.
- C. Usuarios externos o clientes que verán el visor.
- D. No identificado / no aplica por ahora.
- X. Other (please specify)

[Answer]: A. Solo el desarrollador u operador que usa el visor localmente en su máquina.

## Q4. [Producto] ¿Qué significa el éxito para este trabajo y qué métricas importan?

Sirve para fijar resultados medibles del intent.

- A. Las funciones integradas en Angular con pruebas, build y lint en verde (piso de 80 % de líneas).
- B. El visor funciona de extremo a extremo en un recorrido real en el navegador.
- C. Reducir la duplicación entre `public/` y la app Angular.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A. Las funciones integradas en Angular y backend con pruebas unitarias, E2E base, build y lint en verde, piso de 80 % de líneas.

## Q5. [Producto] ¿Cuál es el disparador de esta iniciativa (por qué ahora)?

Permite entender la urgencia y el contexto de la petición.

- A. Hay cambios recientes sin commitear que hay que terminar de integrar.
- B. Deuda técnica o migración de la interfaz heredada a Angular.
- C. Preparar el proyecto antes de integrar a `main` y pasar CI.
- D. Ninguno específico / no definido.
- X. Other (please specify)

[Answer]: A. Integrar de forma ordenada las mejoras de terminal y seguridad sobre el estado actual del proyecto antes de continuar con nuevas etapas.

## Q6. [Producto] ¿Quiénes son los stakeholders y qué le importa a cada uno?

Necesario para el mapa de stakeholders; no quiero inventar roles.

- A. Solo el dueño del proyecto, que decide y ejecuta.
- B. Un equipo con roles separados (producto, desarrollo, QA).
- C. Un cliente externo que encarga el trabajo.
- D. No identificado.
- X. Other (please specify)

[Answer]: A. Solo el dueño del proyecto, que decide y ejecuta.

## Q7. [Producto] ¿Quién decide el alcance y la prioridad, y quién influye en esas decisiones?

Distingue decisores de influenciadores para el mapa de stakeholders.

- A. Decide el dueño del proyecto en solitario.
- B. Decide un responsable de producto dentro de un equipo.
- C. Decide un cliente externo con aprobación final.
- D. No definido.
- X. Other (please specify)

[Answer]: A. Decide el dueño del proyecto en solitario.

## Q8. [Producto] ¿Hay requisitos de comunicación o cadencia de reporte?

Completa el mapa de stakeholders con las necesidades de comunicación.

- A. No hay ninguno formal.
- B. Sí: reportes por etapa y aprobaciones dentro del mismo flujo de trabajo.
- C. Sí: actualizaciones periódicas fuera del flujo de trabajo.
- D. No aplica.
- X. Other (please specify)

[Answer]: B. Sí: reportes por etapa y aprobaciones dentro del mismo flujo de trabajo AI-DLC.

## Q9. [Producto] ¿Qué debe quedar fuera de esta primera versión?

El alcance de trabajo ya elegido es `feature`; esta pregunta es sobre el producto: qué no debe hacer esta primera versión.

- A. Migrar por completo `public/` a Angular.
- B. Cambios de backend o servidor.
- C. Despliegue, CI o contenedores nuevos.
- D. Nada más por ahora: solo integrar lo identificado en Q1.
- E. No definido todavía.
- X. Other (please specify)

[Answer]: X. Other (please specify): Múltiples sesiones/pestañas PTY en backend (Map de sesiones), migración completa de public/ a Angular, y despliegue/CI/contenedores nuevos.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
