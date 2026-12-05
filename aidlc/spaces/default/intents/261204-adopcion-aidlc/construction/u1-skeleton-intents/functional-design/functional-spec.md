# Functional Spec — U1 (u1-skeleton-intents)

Especificación de comportamiento de la vista de Intents. Unidad `ui`; este archivo especifica los flujos de interacción y las transiciones de pantalla/estado (no hay entidades ni reglas de negocio propias de dominio). Implementa US1.1 y US1.2 (ver `stories.md`).

Fuentes: `unit-of-work.md` (U1 `u1-skeleton-intents`), `unit-of-work-story-map.md`, `stories.md` (US1.1, US1.2), `requirements.md` (FR2.1, FR5.1), `components.md` (IntentListComponent, IntentDetailComponent) y `contract-summary.md` (C1/C2).

## Alcance

- Lista de intents con su estado real.
- Detalle de un intent con el progreso por etapa.
- Refresco en vivo por SSE.

## Flujo de interacción

1. **Carga inicial** — al abrir la vista, se solicitan los intents (`ViewerDataService`). Mientras llegan, se muestra el estado de carga (skeleton).
2. **Lista** — se muestran los intents con su estado reconciliado. La búsqueda filtra por nombre.
3. **Selección** — al elegir un intent, se muestra su detalle con las fases y el estado por etapa; la etapa activa se resalta.
4. **Refresco por SSE** — un evento `sync`/`change` actualiza la lista y el detalle sin recargar.
5. **Errores** — si la carga falla, se muestra un mensaje claro con acción de reintentar; un intent ilegible se marca como no disponible sin romper la lista.

## Regla de estado real (reconciliación)

- El estado mostrado reconcilia el estado declarado (`aidlc-state.md`) con el audit; **gana el evento de audit más reciente de la etapa** (`deriveLive`).
- Si el estado declara una etapa activa pero el audit registra su cierre, se muestra cerrada.
- Un intent con datos ilegibles se marca como no disponible; el resto se sigue mostrando (estado parcial).

## Pantallas y transiciones de estado

### Vista de Intents (lista)

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | no hay intents | mensaje + guía |
| carga | petición en curso | skeleton de lista |
| éxito | datos disponibles | lista con estado real |
| error | falla la petición | mensaje + reintentar |
| parcial | algún intent ilegible | intents legibles + marca de no disponible |

Transiciones: carga → éxito | error | vacío; éxito ↔ parcial; error → carga (reintentar).

### Vista de detalle del intent

| Estado | Cuándo | Qué se ve |
|---|---|---|
| vacío | intent sin etapas | mensaje explicativo |
| carga | carga del detalle | skeleton |
| éxito | etapas disponibles | fases + estado por etapa, etapa activa resaltada |
| error | falla | mensaje + reintentar |
| parcial | etapas incompletas | lo disponible + marca |

Transiciones: selección → carga → éxito | error | vacío; éxito ↔ parcial.

## Criterios de aceptación cubiertos

- US1.1: AC1.1.1–AC1.1.5 (estado real, SSE, vacío, ilegible, conflicto estado/audit).
- US1.2: AC1.2.1–AC1.2.3 (progreso por etapa, etapa activa, sin etapas).

## Integración

- Consume la API HTTP/SSE del backend a través de `ViewerDataService` (contrato C1/C2 en `contract-summary.md`).
- El estado de UI vive en `ViewerStateService`.
