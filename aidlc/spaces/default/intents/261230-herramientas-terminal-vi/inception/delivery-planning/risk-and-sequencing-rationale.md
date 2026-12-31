# Racional de riesgo y secuenciación — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/delivery-planning/bolt-plan.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/delivery-planning/delivery-planning-questions.md` (Q1–Q6 = A)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-dependency.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/mockups.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`

## Heurística elegida

- **Bolt**: una pasada de construcción sobre una o varias Units de trabajo (piezas implementables del plan) que termina en algo que se ejecuta y se verifica.
- **Walking skeleton**: el primer slice integrado mínimo de extremo a extremo que demuestra que las piezas reales encajan antes de completar el resto.
- **WSJF** (Weighted Shortest Job First; Reinertsen, *Principles of Product Development Flow* / SAFe): ordena por (valor + urgencia temporal + reducción de riesgo) ÷ tamaño del trabajo; mayor puntuación se hace antes.

El orden combina dos heurísticas, según las respuestas Q1 y Q2:

1. **Walking-skeleton-first (Cockburn, *Crystal Clear*)** para el Bolt 1: U1 `u1-terminal-skeleton` es la primera Unit del DAG y un slice mínimo integrado de extremo a extremo (UI → ruta HTTP → allowlist/PTY → xterm).
2. **WSJF ligero** para los Bolts posteriores al walking skeleton, con pesos simples confirmados en Q2 = A: **valor 40 %, reducción de riesgo 40 %, urgencia temporal 20 %**, con cada dimensión puntuada de 1 a 5 (5 = mejor) y tamaño de 1 a 5 (5 = más grande, divisor).

La razón de este orden es económica, no solo topológica: el DAG (`unit-of-work-dependency.md`) fija qué se puede construir, pero el orden de los Bolts se decide por valor y riesgo (Q1 = A). La persona confirmó también que los Bolts van **en serie** (Q4 = A) y que no hay dependencias externas bloqueantes (Q5 = A).

## Secuencia resultante

| Orden | Bolt | Slug | Unit | Motivo principal |
|---|---|---|---|---|
| 1 | Bolt 1 | `b1-terminal-skeleton` | U1 `u1-terminal-skeleton` | Walking skeleton y primer Unit del DAG; ataca el mayor riesgo (Q6: integración PTY ↔ xterm ↔ API/SSE). |
| 2 | Bolt 2 | `b2-header-context` | U2 `u2-header-context` | Única Unit habilitada tras U1; mayor WSJF entre las que quedan; entrega el header/avisos/respuestas Must Have y habilita U3/U4. |
| 3 | Bolt 3 | `b3-e2e-playwright` | U4 `u4-e2e-playwright` | Tras Bolt 2, U4 y U3 están ambas habilitadas; WSJF ligero (Bolt pequeño y reductor de riesgo) lo coloca antes de U3. |
| 4 | Bolt 4 | `b4-window-tools` | U3 `u3-window-tools` | Cierra la ventana completa (Must Have US7.*) sobre los contratos ya validados y con la suite E2E protegiendo la regresión. |

## Validación contra el DAG de `unit-of-work-dependency.md`

Aristas directas del DAG (2.7): `u2-header-context` depende de `u1-terminal-skeleton`; `u3-window-tools` depende de `u2-header-context`; `u4-e2e-playwright` depende de `u1-terminal-skeleton` y `u2-header-context`.

| Bolt | Unit | Depende de | ¿Sus dependencias están antes en la secuencia? |
|---|---|---|---|
| Bolt 1 | U1 `u1-terminal-skeleton` | — | Sí (primero, sin dependencias) |
| Bolt 2 | U2 `u2-header-context` | U1 | Sí (Bolt 1) |
| Bolt 3 | U4 `u4-e2e-playwright` | U1, U2 | Sí (Bolts 1 y 2) |
| Bolt 4 | U3 `u3-window-tools` | U2 | Sí (Bolt 2) |

Conclusión: el orden `U1 → U2 → U4 → U3` es un orden topológico válido; no hay desviación del DAG que justificar. La única decisión libre respecto del DAG es U4 antes de U3, y está justificada por el WSJF ligero de abajo. El orden alternativo `U1 → U2 → U3 → U4` también sería topológicamente válido, pero el WSJF ligero puntúa mejor a U4 (tamaño pequeño y alta reducción de riesgo). La oportunidad de paralelismo U3/U4 que señala el DAG queda anotada como futura si hubiera más de un ejecutor (Q4 = A).

## Puntuación WSJF ligera (Bolts posteriores al walking skeleton)

Puntuación ponderada = (0.4 × valor) + (0.4 × reducción de riesgo) + (0.2 × urgencia temporal). WSJF = puntuación ponderada ÷ tamaño.

| Bolt | Valor (1–5) | Reducción de riesgo (1–5) | Urgencia (1–5) | Ponderada | Tamaño (1–5) | WSJF | DAG-ready tras |
|---|---|---|---|---|---|---|---|
| Bolt 2 (U2) | 5 | 4 | 4 | 4.40 | 3 (M) | 1.47 | Bolt 1 |
| Bolt 3 (U4) | 2 | 4 | 2 | 2.80 | 2 (S) | 1.40 | Bolt 2 |
| Bolt 4 (U3) | 5 | 3 | 3 | 3.80 | 4 (L) | 0.95 | Bolt 2 |

### Justificación de las puntuaciones

- **Bolt 2 (U2 `u2-header-context`)**:
  - Valor 5: entrega capacidades Must Have de uso diario del operador (CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]`, aviso de espera y comandos rápidos) que evitan aprobar a ciegas (`requirements.md` FR3–FR4, `stories.md` US3.1–US4.2).
  - Reducción de riesgo 4: valida el consumo del estado extendido (contrato C1/C3), la detección de Gates en `aidlc-state.md` y los flujos de respuesta; es la base que U3 y U4 consumen.
  - Urgencia 4: es la única Unit habilitada tras Bolt 1 y desbloquea a la vez U3 y U4.
  - Tamaño 3 (M): complejidad M según `unit-of-work.md`; añade cinco componentes presentacionales y amplía header/ventana.
- **Bolt 3 (U4 `u4-e2e-playwright`)**:
  - Valor 2: es un entregable de pruebas no-runtime, clasificado Should Have en `stories.md` (US8.1); no añade funcionalidad visible al operador.
  - Reducción de riesgo 4: la base E2E es el cuarto nivel permanente de pruebas del equipo y protege el flujo crítico en un navegador real antes de que Bolt 4 amplíe la superficie de UI.
  - Urgencia 2: es local y no bloquea el runtime ni CI (FR8.3); puede entrar en cualquier punto después de U1/U2.
  - Tamaño 2 (S): complejidad S según `unit-of-work.md`; configuración de Playwright y un flujo crítico.
- **Bolt 4 (U3 `u3-window-tools`)**:
  - Valor 5: incluye las Must Have de estructura de ventana, menús, detención/cierre con confirmación y PiP (US7.1–US7.5), además de las Should Have de herramientas de xterm (US5.1–US5.3).
  - Reducción de riesgo 3: los addons de xterm, las rutas clicables y las APIs de navegador (portapapeles, PiP) tienen riesgo moderado y degradación explícita definida en `interaction-spec.md`.
  - Urgencia 3: completa la superficie visible de la ventana; no hay fecha límite formal (`requirements.md`).
  - Tamaño 4 (L): complejidad L según `unit-of-work.md`; mayor superficie de componentes y contratos C5.

### Lectura del resultado

1. Tras el Bolt 1, el DAG solo permite U2 (U3 depende de U2 y U4 depende de U1 y U2), así que el Bolt 2 va segundo aunque su WSJF no se compita todavía.
2. Con Bolt 2 hecho, U3 y U4 quedan habilitadas: el WSJF ligero da **1.40 a U4 (Bolt 3)** frente a **0.95 a U3 (Bolt 4)**; por eso U4 va antes.
3. El orden final es **Bolt 1 (U1) → Bolt 2 (U2) → Bolt 3 (U4) → Bolt 4 (U3)**, en serie y dentro de la iteración `unit-major` con checkpoints habilitados.

## Riesgos que guían la secuencia

| Riesgo | Probabilidad | Impacto | Cómo lo ataca la secuencia |
|---|---|---|---|
| Integración PTY ↔ xterm ↔ API/SSE y contrato interactivo de xterm/sesión (Q6 = A) | Media | Alto | Bolt 1 la demuestra primero con una ejecución real y el checkpoint de walking skeleton. |
| Contrato de estado extendido (`GET /api/agent` con CPU/RAM + contexto/Gates) insuficiente para U2/U3/U4 | Media | Alto | Bolt 1 lo expone y lo valida; Bolt 2 lo consume antes de que U3 lo extienda. |
| Regresiones del flujo crítico al ampliar la ventana | Media | Medio | Bolt 3 deja la suite Playwright E2E como cuarto nivel permanente antes de Bolt 4. |
| Addons de xterm/APIs del navegador (PiP, portapapeles) con degradación incompleta | Media | Medio | Bolt 4 los aísla al final, con `interaction-spec.md` y pruebas de degradación. |
| Entorno local sin navegador o sin `node-pty` | Baja | Medio | El plan lo trata como dependencia local no bloqueante (ver `external-dependency-map.md`); la UI degrada con `available=false` y la E2E falla con causa clara. |

## Cambios al orden previsto

- No hay cambios pendientes. Si más adelante se decidiera reordenar (por ejemplo, U3 antes de U4), el orden `U1 → U2 → U3 → U4` también respeta el DAG; solo habría que actualizar `bolt-plan.md` y este racional.
- El DAG del motor y la iteración grabada (`unit-major`, `serial`) son la fuente de verdad del orden de ejecución; `bolt-plan.md` no sustituye al DAG.
