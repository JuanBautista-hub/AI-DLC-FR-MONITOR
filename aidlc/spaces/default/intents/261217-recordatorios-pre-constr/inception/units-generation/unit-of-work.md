# Unidades de trabajo — Recordatorios opcionales de Pre-Construction

> Fuentes: `components.md`, `decisions.md`, `requirements.md` y respuestas de `units-generation-questions.md`.

## Resumen

Se agrupan los siete componentes en tres unidades medianas por capacidad. La integración entre backend y Angular usa API HTTP JSON síncrona y un SSE nuevo dedicado a cambios de Pre-Construction; el estado del intent continúa llegando por el SSE existente del visor. Las tres unidades se empaquetan en el despliegue monolítico local existente (`npm start`). El alcance `refactor` declara `skeleton: off`, por lo que no se aplica la ceremonia de walking skeleton.

| Unit ID | Directory | Kind | Complejidad | Modelo de despliegue |
|---|---|---|---|---|
| U1 | `u1-pre-construction-backend` | service | M | Integrado en el monolito local (`dist/server.js`) |
| U2 | `u2-pre-construction-banner` | ui | M | Integrado en la SPA Angular (`dist/app/browser`) |
| U3 | `u3-pre-construction-design-view` | ui | L | Integrado en la SPA Angular (`dist/app/browser`) |

## U1 — `u1-pre-construction-backend`

- **Descripción:** backend de recordatorios opcionales, lectura segura de artefactos y API para la UI.
- **Componentes:** `PreConstructionReminders`, `PreConstructionDesign`, `PreConstructionRoutes`.
- **Responsabilidades:**
  - Gestionar configuración, defaults, validación, prompts, aplicabilidad y transiciones de estado de proyecto.
  - Persistir la configuración bajo la clave `preconstruction.reminders` en el almacén local existente.
  - Leer `database-schema.md` y `ui-mockups.md` solo desde la carpeta canónica del intent seleccionado, usando utilidades de ruta segura.
  - Exponer lectura, acciones y artefactos mediante API HTTP JSON con errores RFC 9457.
  - Publicar el SSE dedicado de Pre-Construction para notificar cambios de recordatorios y artefactos.
- **Notas y restricciones:** servidor Express/TypeScript compilado a CommonJS. No escribir en `memory.md`, `aidlc-state.md` ni `audit/`; no añadir persistencia fuera de `data/` ni modificar la fuente de verdad AI-DLC.
- **Repos:** repositorio único de este workspace.

## U2 — `u2-pre-construction-banner`

- **Descripción:** servicio Angular de estado/ACL y banner global, ligero y no bloqueante.
- **Componentes:** `PreConstructionRemindersService`, `PreConstructionBanner`.
- **Responsabilidades:**
  - Consumir la API HTTP y el SSE nuevo de Pre-Construction; mantener estado reactivo con signals y traducir errores HTTP.
  - Reutilizar el estado/SSE existente del visor para detectar la transición a Construction.
  - Agrupar recordatorios activos y pendientes, generar las acciones y prompts por herramienta y confirmar la desactivación de proyecto.
  - Integrar el banner en el shell con teclado, foco visible y estado que no dependa solo del color; nunca bloquear navegación o transición.
- **Notas y restricciones:** Angular 20, standalone y signals. Cambiar el intent seleccionado no modifica el estado persistido del proyecto.
- **Repos:** repositorio único de este workspace.

## U3 — `u3-pre-construction-design-view`

- **Descripción:** vista opcional de Diseño para consultar los artefactos del intent y aprobar recordatorios.
- **Componentes:** `DesignView`, `MermaidRenderer`.
- **Responsabilidades:**
  - Incorporar la ruta perezosa `/design` y la pestaña Diseño.
  - Renderizar bloques Mermaid `erDiagram` como SVG con zoom/pan y mostrar el código fuente como fallback ante sintaxis inválida o diagramas no compatibles.
  - Mostrar `ui-mockups.md` y solo enlazar `externalUrl` cuando sea HTTP/HTTPS válida, usando `noopener noreferrer`.
  - Mostrar estados vacíos, errores y «No aplica» por sección; permitir marcar el recordatorio como aprobado.
- **Notas y restricciones:** Angular 20, standalone y signals; depende del servicio Angular de U2 y del vendor `/vendor/mermaid.js`. Solo lectura de artefactos.
- **Repos:** repositorio único de este workspace.
