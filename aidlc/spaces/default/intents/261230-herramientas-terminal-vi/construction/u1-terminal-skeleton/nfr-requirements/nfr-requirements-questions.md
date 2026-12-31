# NFR Requirements — Preguntas (u1-terminal-skeleton)

Contexto: requisitos no funcionales de U1 `u1-terminal-skeleton` (NFR1–NFR6 de `requirements.md`, `functional-spec.md`, `rules.md`, `contract-summary.md` y la pila actual del CodeKB). La mayoría de los objetivos ya están fijados; estas preguntas cierran los huecos que quedan abiertos para esta unidad.

## Q1. [Arquitectura] ¿Fijamos un objetivo numérico de rendimiento para `GET /api/agent` en local?

NFR5 dice "sin SLA numéricos formales; la UI debe ser fluida en local sin bloqueo perceptible". Ya existen el throttle de salida de 25 ms, el buffer acotado a 400 KB y el aviso de carga tras 5 s. Falta decidir si se fija un umbral medible para la respuesta de `GET /api/agent` (que ahora compone sesión, buffer, archivos, métricas, contexto y Gates en un solo ciclo).

- A. Sin umbral numérico duro: solo la UI no bloqueante, el throttle de 25 ms, el buffer de 400 KB y el aviso de 5 s ya definidos (coherente con NFR5). (Recomendada)
- B. Objetivo indicativo de p95 < 200 ms para `GET /api/agent` en local (con y sin sesión activa), medido manualmente en la máquina de desarrollo.
- C. Objetivo indicativo de p95 < 500 ms para `GET /api/agent` en local.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sin umbral numérico duro para GET /api/agent: solo la UI no bloqueante, el throttle de 25 ms, el buffer de 400 KB y el aviso de 5 s ya definidos).

## Q2. [Arquitectura] ¿Confirmas reutilizar la pila actual sin añadir dependencias runtime nuevas en U1?

La pila está fijada en `technology-stack.md`: Angular 20 standalone + signals, RxJS, Tailwind 4, Express 5, `node-pty`, `@xterm/xterm` + `@xterm/addon-fit`, `SharedEventStream` propia y `node:test`/Karma/Cucumber/ESLint/Prettier. `@playwright/test` se añade en el Bolt de la base E2E (U4).

- A. Sí: reutilizar la pila actual sin dependencias runtime nuevas en U1 (`@playwright/test` solo como devDependency en U4). (Recomendada)
- B. Permitir dependencias nuevas en U1 (indicar cuáles y para qué en X).
- C. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sí: reutilizar la pila actual sin dependencias runtime nuevas en U1; `@playwright/test` solo como devDependency en U4).

## Q3. [Seguridad] ¿Confirmamos los límites de datos y retención de U1?

Los límites ya aprobados en los contratos/requisitos son: buffer de salida de 400 KB (últimos), hasta 10 archivos detectados, historial de 20 comandos, cuerpos de petición de 64/256/4 KB y el namespace de preferencias `aidlc-viewer:terminal:<space>:<projectKey>`. Nunca se persiste salida de terminal, archivos ni secretos; solo último lanzador e historial en `localStorage`.

- A. Sí: mantener esos límites y esa retención tal cual (sin salida ni archivos en disco/`localStorage`, sin secretos en logs/respuestas). (Recomendada)
- B. Ajustar algún límite (indicar cuál y a qué valor en X).
- C. Añadir retención/registro adicional de accesos o errores (indicar qué y dónde en X).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sí: mantener los límites y la retención tal cual —buffer 400 KB, 10 archivos, historial 20, cuerpos 64/256/4 KB, solo último lanzador e historial en localStorage, sin salida/archivos/secretos).

## Q4. [Operación] ¿Qué nivel de observabilidad quieres para esta unidad local?

Los requisitos no fijan observabilidad (no hay métricas, alertas ni trazas externas en el alcance). El servidor ya registra errores en consola (`sendFailure`) y `GET /api/agent` expone estado de salud de la sesión y del contexto.

- A. Mínimo local: errores del servidor al console sin secretos/tokens ni cuerpos crudos (patrón actual), estado visible por `GET /api/agent` (`available`, `running`, `gateState`, `metrics`, `contextState`), sin telemetría de cliente ni infraestructura nueva. (Recomendada)
- B. Añadir logs estructurados JSON al servidor para `/api/agent*` con nivel configurable por variable de entorno.
- C. Añadir además un historial en memoria de latencias/errores de `/api/agent` consultable.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Observabilidad mínima local: errores al console sin secretos ni cuerpos crudos, estado visible por GET /api/agent, sin telemetría de cliente ni infraestructura nueva).

## Q5. [Producto] ¿Qué debe pasar si `/app/terminal` se abre en dos pestañas o ventanas del mismo navegador?

El backend tiene una única sesión PTY y la UI usa una conexión SSE compartida por space. Falta decidir el comportamiento esperado con dos pestañas abiertas a la vez.

- A. Ambas pestañas comparten la única sesión PTY del backend y se refrescan por SSE; no se abre una segunda sesión ni se bloquea la segunda pestaña; el historial y el último lanzador son por proyecto (compartidos en `localStorage`). (Recomendada)
- B. La segunda pestaña muestra un aviso y no permite iniciar sesión mientras la primera tenga sesión activa.
- C. Solo una pestaña puede usar la ventana a la vez (bloqueo de instancia).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Ambas pestañas comparten la única sesión PTY y se refrescan por SSE; sin segunda sesión ni bloqueo; historial y último lanzador por proyecto en localStorage).

## Consolidated Summary Confirmation

- Q1: Sin umbral numérico duro de rendimiento para `GET /api/agent`; se mantienen la UI no bloqueante, el throttle de 25 ms, el buffer de 400 KB y el aviso de carga a los 5 s.
- Q2: Reutilizar la pila actual sin dependencias runtime nuevas en U1 (`@playwright/test` solo como devDependency en U4).
- Q3: Mantener límites y retención tal cual: buffer 400 KB, 10 archivos, historial 20, cuerpos 64/256/4 KB, solo último lanzador e historial en `localStorage`, sin salida/archivos/secretos.
- Q4: Observabilidad mínima local: errores al console sin secretos ni cuerpos crudos, estado visible por `GET /api/agent`, sin telemetría de cliente ni infraestructura nueva.
- Q5: Dos pestañas comparten la única sesión PTY y se refrescan por SSE; sin segunda sesión ni bloqueo; historial y último lanzador por proyecto en `localStorage`.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
