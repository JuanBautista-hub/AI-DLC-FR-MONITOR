# Preguntas de diseño de dominio

## Q1. [Arquitecto] ¿Cómo agrupar el dominio de recordatorios y su exposición HTTP en el servidor?

¿Qué límites de componentes prefieres para la lógica de `optionalPreConstructionReminders` y su API?

- A. Un componente de dominio `PreConstructionReminders` (modelo, defaults, máquina de estados, prompts y detección de artefactos) y un componente de rutas HTTP que lo expone, siguiendo las convenciones existentes de `server/services` y `server/routes`.
- B. Repartir la lógica dentro de los módulos existentes de workspace/aidlc, sin componentes nuevos.
- C. Un único componente nuevo que mezcle dominio y rutas HTTP.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q2. [Arquitecto] ¿Cómo separar la UI Angular del banner y de la vista de Diseño?

¿Qué descomposición prefieres en el frontend Angular?

- A. Un servicio de estado/ACL (`PreConstructionRemindersService`), un componente de banner no intrusivo y un componente de vista/pestaña `Diseño` con un componente o servicio separado para renderizar Mermaid como SVG con zoom/pan.
- B. Un único componente que gestione tanto el banner como la vista de Diseño.
- C. Reutilizar `DocumentViewerComponent` para la vista de Diseño sin servicio de estado propio.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q3. [Arquitecto] ¿Dónde se engancha la detección de la transición a Construction?

El visor ya anuncia cambios de estado por SSE cuando cambian los archivos AI-DLC. ¿Dónde debe evaluarse el estado para mostrar el banner?

- A. En el servicio de estado/ACL del frontend que ya escucha los eventos SSE (`ViewerDataService` / `ViewerStateService`) y el banner se muestra en el shell (`AppShellComponent`) cuando el estado del intent cambia a Construction.
- B. En una ruta nueva del backend que observe el árbol AI-DLC y publique un evento SSE nuevo.
- C. Solo al abrir la vista de Intents/Pipeline, sin banner global.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q4. [Arquitecto] ¿Dónde se persiste la configuración de optionalPreConstructionReminders?

¿Qué almacén debe usar la configuración de proyecto?

- A. Reutilizar el almacén clave/valor existente `server/infra/db.ts` (SQLite con respaldo JSON en `data/`) con una clave nueva de configuración de proyecto.
- B. Un archivo JSON/YAML nuevo en la raíz del proyecto.
- C. Un archivo dentro del registro del intent.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q5. [Arquitecto] ¿Dónde deben residir database-schema.md y ui-mockups.md?

¿En qué ubicación debe buscar el visor los artefactos de diseño y en qué ruta deben generarlos los prompts?

- A. En una carpeta canónica dentro del registro del intent seleccionado, por ejemplo `<record>/inception/pre-construction/`, y el visor los busca solo ahí; los prompts indican esa ruta.
- B. En cualquier parte del registro del intent, buscando por nombre `database-schema.md` y `ui-mockups.md`.
- C. En la raíz del proyecto, junto a `package.json`.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q6. [Arquitecto] ¿Qué transiciones de estado están permitidas para los recordatorios?

¿Cómo debe comportarse la máquina de estados `pending` / `drafted` / `approved` / `skipped`?

- A. `pending` → `drafted` al detectar el artefacto; `drafted` → `approved` por acción del usuario en la vista de Diseño; `pending`/`drafted` → `skipped` con «Continuar a Construction»; `enabled: false` con «No volver a recordar»; si el artefacto desaparece, solo `drafted` vuelve a `pending` y nunca cambia `approved`/`skipped`; la aparición del artefacto no modifica `enabled: false`.
- B. La aparición del artefacto siempre pasa a `drafted` aunque el recordatorio estuviera `approved` o `skipped`.
- C. Sin automatismos: todos los cambios de estado se hacen solo por acciones manuales del usuario.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q7. [Arquitecto] ¿Cómo debe comportarse «No volver a recordar en este intent» con la configuración por proyecto?

Al ser la configuración solo de proyecto, ¿qué debe ocurrir al pulsar esa acción?

- A. Mantener el ámbito de proyecto: el clic pide confirmación indicando que desactiva los recordatorios para todo el proyecto, y se documenta una vía de reactivación por configuración local/API (no desde la UI).
- B. Acotar el apagado al intent seleccionado mediante un override por intent, aunque la configuración base sea de proyecto.
- C. Mantener el clic sin confirmación y sin forma de reactivación en esta iteración.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q8. [Arquitecto] ¿Dónde debe aparecer la vista/pestaña de Diseño (Pre-Construction)?

¿Cómo se integra la vista de Diseño en la navegación Angular existente?

- A. Como nueva pestaña «Diseño» en el shell Angular (`/design`), cargada de forma perezosa como las demás.
- B. Como pestaña dentro del detalle del intent en `/intents`.
- C. Como panel dentro de `/workspace`.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A
