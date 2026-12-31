# Requisitos de escalabilidad — NFR Requirements (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (flujos F1, F4, F6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR2.3, BR2.5, BR5.7, BR5.8, BR6.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR5, NFR6, Constraints)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/nfr-requirements-questions.md` (Q3 = A, Q5 = A)

## Proyección de carga y forma de despliegue

U1 es la base de una herramienta local de un solo usuario en su máquina de desarrollo (Windows, Node >= 18, Chrome/Edge). No hay servicio multiusuario, ni escalado horizontal, ni contenedores ni cloud (`requirements.md` NFR6). La "carga" es la de una persona operando una sesión PTY única y un navegador local.

## Requisitos

| ID | Requisito | Objetivo / criterio verificable | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR5.5 | Una única sesión PTY por proceso de servidor: no hay multi-sesión ni mapa de sesiones; iniciar con sesión activa detiene la previa y abre una nueva; varias pestañas o ventanas del mismo navegador comparten la única sesión y se refrescan por SSE, sin abrir una segunda sesión ni bloquear la segunda pestaña (Q5 = A). | Una sesión PTY como máximo (`info` único); dos pestañas abiertas ven la misma sesión y la misma conexión SSE compartida por space; `start` con sesión activa detiene la previa. | NFR5, NFR6, FR2.2 | BR2.3, BR6.5; C1, C2 |
| NFR5.6 | El crecimiento de datos está acotado y no se acumula en disco: buffer de salida de los últimos 400 KB, hasta 10 archivos detectados, historial de 20 comandos y cuerpos de petición de 64/256/4 KB; la salida del PTY y los archivos nunca se persisten en disco ni en `localStorage`; las preferencias se aíslan por `space` y `projectKey`. | Buffers y listas siempre en sus topes; `localStorage` solo con último lanzador e historial por proyecto; ningún archivo de salida o log de PTY creado por la terminal. | NFR5, NFR6, FR6.2, FR6.3 | BR2.5, BR5.7, BR5.8; Q3 = A |

## Disparadores de escalado y capacidad

- **Sin disparadores de escalado automático**: la herramienta es local y de un usuario; no hay balanceo, réplicas, colas ni servicio externo.
- **Capacidad**: una sesión PTY y un operador; el límite práctico lo marca la máquina local (memoria del buffer de 400 KB y el tamaño del árbol del intent activo leído para contexto/Gates).
- **Datos**: el árbol `aidlc/` es la fuente de verdad y no se copia ni duplica; `TerminalContextProvider` lee el intent activo en cada ciclo de estado (sin caché persistente que crezca).
- **Crecimiento futuro**: si el producto dejara de ser local o necesitara multi-sesión o varios usuarios, sería un cambio de alcance que revisaría estos requisitos y la arquitectura (fuera de este intent, `scope-document.md`).
