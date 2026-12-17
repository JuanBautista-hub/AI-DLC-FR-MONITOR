# Unit of Work — Recordatorios opcionales de Pre-Construction

> Fuentes: `components.md`, `decisions.md`, `requirements.md` y respuestas de `units-generation-questions.md`.

## Resumen

Se definen 3 unidades por capacidad, de granularidad mediana, con despliegue monolítico local único (`npm start` en `127.0.0.1:5600`) y contrato HTTP JSON + SSE nuevo de Pre-Construction entre el backend y la UI Angular. La primera unidad del DAG (U1) es el walking skeleton: el slice mínimo ejecutable de extremo a extremo (UI → ruta HTTP → dominio → disco) que puede demostrarse antes de U2 y U3.

| Unit ID | Directory | Kind | Complejidad | Modelo de despliegue |
|---|---|---|---|---|
| U1 | `u1-pre-construction-skeleton` | service | M | Embedded en el monolito local (`dist/server.js` + `dist/app/browser`) |
| U2 | `u2-pre-construction-banner` | ui | M | Embedded en la SPA Angular (`dist/app/browser`) |
| U3 | `u3-pre-construction-design-view` | ui | L | Embedded en la SPA Angular (`dist/app/browser`) |

## U1 — u1-pre-construction-skeleton (walking skeleton)

- **Descripción:** slice mínimo ejecutable de extremo a extremo de los recordatorios opcionales de Pre-Construction: dominio, persistencia en disco, ruta HTTP mínima, stream SSE nuevo mínimo e integración Angular mínima (servicio y banner) que lo consume.
- **Componentes:** versión mínima de `PreConstructionReminders`, `PreConstructionDesign`, `PreConstructionRoutes`, `PreConstructionRemindersService` y `PreConstructionBanner`.
- **Responsabilidades:**
  - Configuración de proyecto `optionalPreConstructionReminders` con defaults y validación, persistida en disco en el almacén local bajo la clave `preconstruction.reminders`.
  - Máquina de estados mínima (`pending`, `drafted`, `approved`, `skipped`) y transición `pending`/`drafted` → `skipped` al continuar, con evaluación de aplicabilidad por intent seleccionado.
  - Lectura segura de `database-schema.md` y `ui-mockups.md` en `<record>/inception/pre-construction/` del intent seleccionado.
  - Ruta HTTP mínima `/api/pre-construction/...` (lectura/actualización de configuración y transición de estado) con errores RFC 9457 y stream SSE nuevo básico de Pre-Construction.
  - Servicio Angular mínimo que consume la API/SSE y banner mínimo que aparece al cambiar a Construction con la etiqueta «Opcional / Sugerido» y las acciones básicas de copiar prompt/continuar/no volver a recordar, persistidas en disco.
  - Demostrable de punta a punta con `npm start` antes de construir U2 y U3.
- **Notas de implementación y restricciones:**
  - TypeScript CommonJS del servidor y Angular 20 standalone con signals para la parte mínima de UI; sin editar `memory.md`, `aidlc-state.md` ni `audit/`.
  - Persistencia solo en `data/viewer.db` o `data/viewer.json`.
  - No incluye la vista de Diseño (U3) ni la experiencia completa del banner/prompts (U2).
- **Repos:** repositorio único del proyecto (este workspace; no hay repos registrados en el intent).

## U2 — u2-pre-construction-banner

- **Descripción:** experiencia completa del servicio Angular de estado/ACL y del banner no intrusivo de recordatorios.
- **Componentes:** `PreConstructionRemindersService`, `PreConstructionBanner` (completando lo entregado por el slice mínimo de U1).
- **Responsabilidades:**
  - ACL Angular completa que consume la API HTTP y el stream SSE nuevo de Pre-Construction, mantiene el estado con signals y traduce errores HTTP.
  - Evaluación de la transición del intent a Construction con el estado/SSE existente del visor y del intent seleccionado.
  - Banner ligero/popover con etiqueta «Opcional / Sugerido» que agrupa ambos recordatorios, con todas las acciones «Copiar prompt para la IA», «Continuar a Construction» (`skipped`) y «No volver a recordar en este intent» (`enabled: false` con confirmación de proyecto) y los prompts autogenerados por herramienta (incluido Excalidraw).
  - Integración del banner en `AppShellComponent` sin bloquear la navegación, con accesibilidad por teclado, foco visible y estado no solo por color.
- **Notas de implementación y restricciones:**
  - Angular 20 standalone con signals.
  - No muestra avisos si ningún recordatorio aplica; no modifica estado persistido por cambiar de intent.
- **Repos:** repositorio único del proyecto (este workspace; no hay repos registrados en el intent).

## U3 — u3-pre-construction-design-view

- **Descripción:** vista/pestaña opcional «Diseño (Pre-Construction)» y renderer Mermaid.
- **Componentes:** `DesignView`, `MermaidRenderer`.
- **Responsabilidades:**
  - Ruta perezosa `/design` y pestaña «Diseño» en el shell Angular.
  - Renderizado de bloques `mermaid` `erDiagram` como SVG con zoom/pan y fallback a código fuente si son inválidos o no son `erDiagram`.
  - Visualización de `ui-mockups.md` y enlace externo solo si `externalUrl` es `http`/`https` válida, con `noopener noreferrer`.
  - Estados vacíos/error por sección, etiqueta «No aplica» en recordatorios no aplicables al intent seleccionado y acción de marcar aprobado.
- **Notas de implementación y restricciones:**
  - Angular 20 standalone con signals; usa `PreConstructionRemindersService` de U2 y el asset vendor `/vendor/mermaid.js`.
  - No edita los archivos de artefactos; solo lee y muestra.
- **Repos:** repositorio único del proyecto (este workspace; no hay repos registrados en el intent).
