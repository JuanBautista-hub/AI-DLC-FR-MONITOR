# Delivery Planning — Preguntas de secuenciación

> **Bolt**: una pasada de construcción sobre una o varias Units de trabajo (piezas implementables del plan) que termina en algo que se ejecuta y se verifica. **Walking skeleton**: el primer slice integrado mínimo de extremo a extremo (UI → ruta HTTP → dominio/PTY → disco/estado) que demuestra que las piezas reales encajan antes de completar el resto. **WSJF** (Weighted Shortest Job First): puntuación = (valor de negocio/usuario + urgencia temporal + reducción de riesgo) ÷ tamaño del trabajo; mayor puntuación se hace antes.

## Q1. [Secuenciación] ¿Qué construimos primero?

El DAG ya fija U1 `u1-terminal-skeleton` como walking skeleton (backend completo + base UI mínima) y las dependencias U1 → U2 → U3, con U1/U2 → U4. La decisión económica es cómo ordenar el resto de Bolts.

- A. Walking-skeleton-first: U1 primero como slice mínimo integrado y verificado; después el resto con un orden equilibrado entre valor y reducción de riesgo. (Recomendada)
- B. Risk-first puro: empezar por las partes más inciertas o difíciles aunque no formen un slice ejecutable.
- C. Value-first puro: empezar por la mayor superficie visible de UI aunque dependa de trabajo previo no construido.
- D. No definido; que lo decida el plan.
- X. Other (please specify)

[Answer]: A (Walking-skeleton-first: U1 primero como slice mínimo integrado y verificado; después el resto con un orden equilibrado entre valor y reducción de riesgo).

## Q2. [Secuenciación] ¿Usamos un modelo formal de puntuación para ordenar los Bolts?

- A. WSJF ligero documentado: puntuar valor, urgencia y reducción de riesgo frente al tamaño, con pesos simples (por ejemplo valor 40 %, riesgo 40 %, urgencia 20 %) y usarlo para ordenar los Bolts posteriores al walking skeleton. (Recomendada)
- B. Sin puntuación formal: justificar el orden con una heurística cualitativa de walking-skeleton-first + riesgo/valor.
- C. Puntuación formal completa con pesos configurables por la persona y cálculo detallado por cada Unit.
- D. No definido; que lo decida el plan.
- X. Other (please specify)

[Answer]: A (WSJF ligero documentado: valor 40 %, riesgo 40 %, urgencia 20 %, usado para ordenar los Bolts posteriores al walking skeleton).

## Q3. [Secuenciación] ¿Cuántas Units de trabajo debe agrupar cada Bolt?

- A. Un Bolt por Unit (4 Bolts): U1 walking skeleton, U2 header/contexto/feedback, U3 herramientas de ventana/xterm y U4 base E2E; cada Bolt termina en un resultado verificable y encaja con checkpoints unit-major. (Recomendada)
- B. Tres Bolts: U1; U2; y un Bolt final que agrupe U3 + U4.
- C. Dos Bolts: U1+U2 y U3+U4, aunque U2/U3 tengan más superficie y menos feedback temprano.
- D. No definido; que lo decida el plan.
- X. Other (please specify)

[Answer]: A (Un Bolt por Unit: 4 Bolts — U1 walking skeleton, U2 header/contexto/feedback, U3 herramientas de ventana/xterm y U4 base E2E).

## Q4. [Secuenciación] ¿Los Bolts se construyen en serie o en paralelo?

El equipo es una sola persona full-stack y `team-formation` se omitió; el estado de construcción actual es `serial` con iteración `unit-major`.

- A. En serie, un Bolt después de otro; el paralelismo U3/U4 del DAG queda como oportunidad futura si hubiera más de un ejecutor. (Recomendada)
- B. En paralelo siempre que el DAG lo permita (U3 y U4 a la vez).
- C. En paralelo todos los Bolts aunque el DAG no lo permita.
- D. No definido; que lo decida el plan.
- X. Other (please specify)

[Answer]: A (En serie, un Bolt después de otro; el paralelismo U3/U4 del DAG queda como oportunidad futura si hubiera más de un ejecutor).

## Q5. [Dependencias externas] ¿Qué dependencias externas pueden bloquear la entrega?

No hay APIs externas, equipos externos, aprobaciones regulatorias ni ventanas de datos en el alcance. La única dependencia local es el servidor del visor y un navegador Chrome/Edge para la suite E2E opcional.

- A. Ninguna dependencia externa bloqueante; solo el servidor local y el navegador local para la base E2E de U4 (no bloquea los Bolts runtime). (Recomendada)
- B. El navegador Chrome/Edge y el servidor local son bloqueantes para todos los Bolts desde U1.
- C. Dependemos de un equipo externo o de una API de terceros para completar U1/U2.
- D. No definido; que lo decida el plan.
- X. Other (please specify)

[Answer]: A (Ninguna dependencia externa bloqueante; solo el servidor local y el navegador local para la base E2E de U4, que no bloquea los Bolts runtime).

## Q6. [Riesgos] ¿Qué es lo que más te preocupa de esta construcción?

- A. La integración del walking skeleton PTY ↔ xterm ↔ API/SSE y la claridad del contrato interactivo de xterm/sesión; por eso U1 debe demostrarlo primero con una ejecución real. (Recomendada)
- B. La accesibilidad y los estados visuales de la UI (header, modales, avisos, foco) más que el backend.
- C. La ejecución local de Playwright y su relación con el CI; no debería bloquear el runtime.
- D. No definido; que lo decida el plan.
- X. Other (please specify)

[Answer]: A (La integración del walking skeleton PTY ↔ xterm ↔ API/SSE y la claridad del contrato interactivo de xterm/sesión; U1 debe demostrarlo primero con una ejecución real).

## Consolidated Summary Confirmation

- Q1: Walking-skeleton-first — U1 primero como slice mínimo integrado y verificado; el resto en un orden equilibrado entre valor y reducción de riesgo.
- Q2: WSJF ligero documentado (valor 40 %, riesgo 40 %, urgencia 20 %) para ordenar los Bolts posteriores al walking skeleton.
- Q3: Un Bolt por Unit (4 Bolts): U1 walking skeleton, U2 header/contexto/feedback, U3 herramientas de ventana/xterm y U4 base E2E.
- Q4: Bolts en serie, uno después de otro; el paralelismo U3/U4 queda como oportunidad futura.
- Q5: Ninguna dependencia externa bloqueante; solo el servidor local y el navegador local para la base E2E de U4.
- Q6: Mayor preocupación: la integración del walking skeleton PTY ↔ xterm ↔ API/SSE y la claridad del contrato interactivo de xterm/sesión.

Does this all look correct before I generate the artifact?

- Looks correct
- Request changes

[Answer]: Looks correct
