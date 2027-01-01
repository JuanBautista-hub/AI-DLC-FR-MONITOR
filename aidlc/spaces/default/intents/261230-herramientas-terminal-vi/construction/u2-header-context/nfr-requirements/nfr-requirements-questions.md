# NFR Requirements — Preguntas (u2-header-context)

Contexto: requisitos no funcionales de U2 `u2-header-context` (NFR1–NFR6 de `requirements.md`, `functional-spec.md`, `frontend-components.md`, `contract-summary.md` y la pila actual del CodeKB). La mayoría de los objetivos ya están fijados; estas preguntas cierran los huecos que quedan abiertos para esta unidad.

## Q1. [Arquitectura] ¿Fijamos un objetivo numérico de rendimiento para la actualización de la UI de U2 tras un ciclo de estado?

NFR5 dice «sin SLA numéricos formales; la UI debe ser fluida en local sin bloqueo perceptible; las métricas CPU/RAM se refrescan en el mismo ciclo de estado de `/api/agent` (sin endpoint ni polling separado)». En U1 se confirmó no fijar umbral numérico para `GET /api/agent`. Para U2 (chip CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]`, aviso y barra de comandos) falta decidir si fijamos un umbral medible o nos apoyamos en criterios verificables no numéricos.

- A. Sin umbral numérico duro para U2: la UI se actualiza en el mismo ciclo de estado de Angular sin peticiones adicionales, sin polling y sin bloqueo perceptible; verificación con las pruebas unitarias de estados/componentes y revisión manual en local (coherente con NFR5 y con U1 Q1 = A). (Recomendada)
- B. Objetivo indicativo p95 < 100 ms desde la llegada de la respuesta de `GET /api/agent` hasta el render actualizado del header y el aviso (medido manualmente en local).
- C. Objetivo indicativo p95 < 250 ms desde la llegada de la respuesta de `GET /api/agent` hasta el render actualizado del header y el aviso (medido manualmente en local).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sin umbral numérico duro para U2: la UI se actualiza en el mismo ciclo de estado de Angular sin peticiones adicionales, sin polling y sin bloqueo perceptible; verificación con pruebas unitarias de estados/componentes y revisión manual en local).

## Q2. [Arquitectura] ¿Confirmas reutilizar la pila actual sin dependencias runtime nuevas en U2?

La pila está fijada en `technology-stack.md`: Angular 20 standalone + signals, RxJS, Tailwind 4, Font Awesome local y `SharedEventStream`; pruebas con Karma/Jasmine + Cucumber, ESLint + Prettier. U2 es una unidad de UI presentacional sobre componentes de U1.

- A. Sí: reutilizar la pila actual sin dependencias runtime nuevas en U2 (solo Angular 20 standalone + signals, Tailwind 4, Font Awesome local y RxJS ya presentes; sin añadir librería de componentes ni de estado). (Recomendada)
- B. Permitir dependencias nuevas en U2 (indicar cuáles y para qué en X).
- C. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sí: reutilizar la pila actual sin dependencias runtime nuevas en U2; solo Angular 20 standalone + signals, Tailwind 4, Font Awesome local y RxJS ya presentes).

## Q3. [Seguridad] ¿Confirmas que U2 no añade persistencia ni telemetría propias?

U2 consume el estado extendido de `GET /api/agent` (U1) y no persiste datos por su cuenta: las respuestas rápidas enviadas se registran en el historial existente de `TerminalPreferencesStore` (U1, máximo 20 comandos, sin salida ni secretos); no hay telemetría de cliente en el alcance; el confinamiento de rutas de artefactos es de `TerminalContextProvider` (U1) y `/api/file` (visor); los errores inline no muestran JSON crudo, stack traces, tokens ni secretos.

- A. Sí: U2 no añade almacenamiento propio ni telemetría; reutiliza el historial de U1 para los comandos enviados y delega el confinamiento en U1/visor; sin registros de cliente ni red adicional. (Recomendada)
- B. Añadir registro/telemetría de cliente para interacciones de U2 (indicar qué y dónde en X).
- C. Añadir persistencia nueva en `localStorage` (indicar qué en X).
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sí: U2 no añade almacenamiento propio ni telemetría; reutiliza el historial de U1 para los comandos enviados y delega el confinamiento en U1/visor; sin registros de cliente ni red adicional).
