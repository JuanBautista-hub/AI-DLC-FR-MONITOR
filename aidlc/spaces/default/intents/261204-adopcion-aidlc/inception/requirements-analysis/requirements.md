# Requirements — Adopción de AI-DLC

> Alcance del flujo: `workshop`. Profundidad: `Standard`. Estrategia de pruebas: `Minimal`.
> Contexto de entrada: `codekb/aidlc-viewer/business-overview.md`, `architecture.md`, `code-structure.md` y `team-practices.md`. No existen `intent-statement` ni `scope-document` (la fase de ideación se omitió en este flujo).

## Análisis del intent

La persona quiere **adoptar AI-DLC como el flujo de desarrollo oficial del equipo para este repositorio**. El repositorio es `aidlc-viewer`: un monolito modular Node.js/CommonJS local que sirve una consola web de observabilidad para espacios de trabajo AI-DLC (ver `business-overview.md`). El objetivo no es construir una funcionalidad transaccional nueva, sino **poner en funcionamiento el proceso** (etapas, gates y artefactos) sobre trabajo real del visor y medir que mejora frente al flujo actual.

La adopción se limita a las fases de **inception + construcción** (Q2 = B) y se estrena con un **cambio brownfield** del visor (Q4 = B). El criterio de éxito es una **mejora medible del lead time** por cambio frente a la línea base actual (Q3 = C, Q8 = A).

## Requisitos funcionales

### FR1 — Flujo oficial AI-DLC

**FR1** El equipo adopta AI-DLC como flujo oficial para los cambios del repositorio.
- **FR1.1** Cada cambio nace en una rama de feature y se integra a `main` mediante un pull request (GitHub Flow, ver `team-practices.md` → `## Way of Working`).
- **FR1.2** Cada cambio recorre las etapas de inception y construcción del flujo, con sus gates de aprobación humana.
- **FR1.3** Cada etapa deja sus artefactos en el registro del intent correspondiente (`aidlc/spaces/default/intents/<intent>/...`) y sus decisiones quedan auditadas.

### FR2 — Primer cambio brownfield

**FR2** El flujo se estrena sobre una mejora o corrección existente del visor.
- **FR2.1** El primer cambio es una mejora de observabilidad del propio visor, limitada a representar el estado real de los intents, etapas y aprobaciones; sirve para validar AI-DLC sobre trabajo brownfield y dejar evidencia visible de su adopción.
- **FR2.2** Antes de tocar código se documentan el análisis de impacto / blast radius y el estado base de pruebas (ver `code-structure.md` y `architecture.md`).
- **FR2.3** El cambio se entrega con sus pruebas y los artefactos de cada etapa aprobados.

### FR3 — Integración continua y gates de calidad

**FR3** El repositorio ejecuta sus gates de calidad de forma automática antes de integrar.
- **FR3.1** Un pipeline de CI ejecuta ESLint, Prettier y las pruebas en cada PR.
- **FR3.2** El piso de 80% de cobertura de líneas aplica al **código nuevo** (Q7 = C).
- **FR3.3** Los cambios pequeños exigen lint/formato y pruebas mínimas, sin piso numérico (Q5 = B, Q7 = C).
- **FR3.4** El CI bloquea la integración a `main` si falla un gate de calidad.

### FR4 — Prácticas de prueba BDD + TDD

**FR4** Las pruebas siguen la postura mixta afirmada en `team-practices.md` (`## Testing Posture`).
- **FR4.1** Se escriben escenarios BDD (Given/When/Then) antes de implementar, con **Cucumber.js** y Gherkin, integrados mediante scripts de npm y ejecutados en CI.
- **FR4.2** Para cada unidad se escribe la prueba unitaria antes del código (TDD), con el runner actual del repositorio.

### FR5 — El visor dentro del flujo

**FR5** El visor forma parte del día a día del flujo adoptado.
- **FR5.1** El visor muestra el avance de intents, etapas y aprobaciones del flujo real (ver `architecture.md` → `## Interaction Diagrams`).
- **FR5.2** El visor permite lanzar el terminal del agente y usar el endpoint MCP para notificar y pedir/resolver aprobaciones.

### FR6 — Medición de la adopción

**FR6** La adopción se mide de forma verificable.
- **FR6.1** Se registra el lead time por cambio (horas desde la creación de la rama hasta la integración en `main`) y se compara con la línea base de los 10 últimos cambios comparables; el objetivo es una reducción del 20%.

## Requisitos no funcionales

- **NFR1** Cobertura: 80% de líneas para código nuevo, verificado en CI antes de integrar.
- **NFR2** Lead time: reducción objetivo del 20% frente a la línea base. La línea base es la mediana de las horas transcurridas desde la creación de la rama hasta su integración en `main`, de los 10 últimos cambios comparables realizados con el flujo actual.
- **NFR3** Calidad de integración: suite verde y lint/formato sin errores; ningún PR se integra si falla.
- **NFR4** Local-first: el flujo y el visor se ejecutan en local (`127.0.0.1:5600`); no se introducen contenedores, entornos ni CI/CD de despliegue.
- **NFR5** Mantenibilidad: código y textos en español según `team-practices.md` → `## Code Style`; CommonJS con `'use strict'`.

## Restricciones

- Rama de integración única `main`; no hay `develop` ni ramas de release.
- Commits con Conventional Commits en español.
- Backend: Node.js/npm, CommonJS, HTTP nativo. Frontend del visor: **Angular con componentes** (decisión Q7 = 3 en Refined Mockups), con build de frontend.
- Alcance del ciclo limitado a inception + construcción; ideación y operación quedan fuera.

## Supuestos

- La persona opera en un solo repositorio local y es quien aprueba cada gate.
- El primer cambio es una mejora de observabilidad del propio visor (estado real de intents, etapas y aprobaciones).
- El runner BDD será Cucumber.js con Gherkin; las pruebas unitarias TDD siguen usando el runner actual del repositorio.

## Fuera de alcance

- Fases de ideación y operación del ciclo AI-DLC (despliegue, observabilidad, respuesta a incidentes).
- Distribución o hosting del visor: sigue siendo local.
- Migración del backend a otro lenguaje; la introducción de Angular en el frontend es un cambio de alcance aprobado (Q7 = 3).

## Preguntas abiertas

- Ninguna. La línea base de lead time se calculará con los 10 últimos cambios comparables al iniciar el primer cambio.
