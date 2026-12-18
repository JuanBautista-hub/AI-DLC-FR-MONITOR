# Especificación funcional — `u3-pre-construction-design-view`

> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `requirements.md`, `components.md` y `contract-summary.md`.
> Unidad de tipo `ui`: esta especificación es autocontenida (sin `entities.md` ni `rules.md` propios); describe los workflows de interacción, las transiciones de estado de la vista y los puntos de integración de `DesignView` y `MermaidRenderer`.

## Alcance de la unidad

U3 entrega la vista/pestaña opcional «Diseño (Pre-Construction)» en la SPA Angular:

- `DesignView`: vista perezosa en la ruta `/design` y pestaña «Diseño» en el shell; muestra `database-schema.md` (bloques `mermaid` `erDiagram` renderizados como SVG con zoom/pan y fallback a código fuente) y `ui-mockups.md` (con enlace externo solo si `externalUrl` es una URL `http`/`https` válida, abierta con `noopener noreferrer`); muestra estados vacíos/error por sección, la etiqueta «No aplica» en recordatorios no aplicables al intent seleccionado y la acción de marcar aprobado.
- `MermaidRenderer`: componente/servicio Angular que renderiza los bloques `mermaid` `erDiagram` como SVG con controles de zoom/pan y fallback a código fuente si un bloque es inválido o no es `erDiagram`, sin romper la vista ni bloquear el hilo principal.
- Consume `PreConstructionRemindersService` de U2 por el contrato C3 (`configuration`, `applicability`, `prompts`, `databaseArtifact`, `uiMockupsArtifact`, `bannerVisible`, `loading`, `error`; `load`, `approveReminder`). No llama directamente a la API HTTP C1 ni al stream SSE C2 de U1.
- No edita los archivos de artefactos del intent: solo lee y muestra (`DBR` de `requirements.md`, NFR3).
- Queda fuera de U3 la experiencia completa del banner y del servicio de estado (U2) y el dominio/API/SSE (U1).

## Flujos de trabajo

### W1 — Acceso a la vista/pestaña Diseño

- **Trigger:** el usuario abre la ruta `/design` o pulsa la pestaña «Diseño» en el shell Angular (`FR4`).
- **Precondiciones:** existe un intent seleccionado y el servicio de recordatorios está cargado (`load(intentSlug)` de U2).
- **Pasos:**
  1. La ruta `/design` carga `DesignView` de forma perezosa; la pestaña «Diseño» navega a `/design` desde `AppShellComponent`.
  2. `DesignView` lee del servicio `PreConstructionRemindersService` las señales `databaseArtifact`, `uiMockupsArtifact`, `configuration`, `applicability`, `loading` y `error` (contrato C3).
  3. Muestra dos secciones: «Base de datos» (`databaseArtifact`) y «Mockups» (`uiMockupsArtifact`), cada una con su estado propio (W2–W6).
  4. Un fallo en la vista de Diseño no afecta al resto del visor (`NFR1`).
- **Postcondición:** la vista muestra el estado de los artefactos y recordatorios del intent seleccionado; la navegación del visor sigue funcionando.
- **Error:** si el servicio expone un `Problem` en `error`, la sección afectada muestra un estado de error no intrusivo con opción de reintentar (`service.load(intentSlug)`) sin romper el resto del visor.

### W2 — Base de datos: renderizado del ERD Mermaid con zoom/pan y fallback

- **Trigger:** la sección «Base de datos» tiene `databaseArtifact.exists` verdadero y `content` no vacío (`FR4.1`).
- **Precondiciones:** `databaseArtifact.content` contiene uno o más bloques delimitados ```` ```mermaid … ``` ````.
- **Pasos:**
  1. `DesignView` extrae los bloques `mermaid` del contenido de `database-schema.md` y los pasa a `MermaidRenderer`.
  2. `MermaidRenderer` renderiza cada bloque cuyo contenido declara `erDiagram` como SVG mediante el vendor `/vendor/mermaid.js`, de forma asíncrona y sin bloquear el hilo principal.
  3. El SVG se muestra con controles de zoom (acercar, alejar, restablecer) y desplazamiento (pan) por ratón y por teclado, con foco visible y etiquetas accesibles (`FR4.1`, `NFR2`).
  4. Si un bloque no es `erDiagram` o su sintaxis es inválida (el render falla o lanza error), se muestra su código fuente como fallback en un bloque de código, sin romper la vista ni las demás secciones (`FR4.1`).
  5. Si el contenido no tiene bloques `mermaid`, se muestra el contenido de `database-schema.md` como texto/código y un estado vacío claro de ERD (W6).
- **Postcondición:** cada bloque `erDiagram` válido se ve como SVG con zoom/pan; los bloques inválidos o no `erDiagram` muestran su código fuente.
- **Error:** un fallo del render de un bloque solo afecta a ese bloque (fallback a código); los demás bloques y secciones siguen funcionando (`FR4.1`, `NFR1`).

### W3 — Mockups: visualización de `ui-mockups.md` y enlace externo validado

- **Trigger:** la sección «Mockups» tiene `uiMockupsArtifact.exists` verdadero (`FR4.2`).
- **Precondiciones:** el servicio expone `uiMockupsArtifact.content` y `configuration.uiMockups.externalUrl`.
- **Pasos:**
  1. `DesignView` muestra el contenido de `ui-mockups.md` en la sección «Mockups» (`FR4.2`).
  2. Si `externalUrl` no está vacío y es una URL `http://` o `https://` válida (comprobación de esquema y formato de URL, p. ej. con `new URL()` y protocolo `http:`/`https:`), muestra un enlace externo a esa URL con `target="_blank"` y `rel="noopener noreferrer"` (`FR4.2`, `NFR3`).
  3. Si `externalUrl` está vacío o no es una URL `http`/`https` válida, no se muestra enlace; la sección sigue mostrando el contenido y un estado vacío claro para el enlace cuando corresponda (`FR4.3`).
- **Postcondición:** el contenido de mockups se ve y el enlace externo aparece solo cuando es seguro y válido, abierto con `noopener noreferrer`.
- **Error:** si `uiMockupsArtifact.exists` es falso o `content` es nulo, la sección muestra el estado vacío correspondiente (W6) sin romper la sección de base de datos.

### W4 — Etiqueta «No aplica» por recordatorio según aplicabilidad

- **Trigger:** la vista evalúa `applicability.database` / `applicability.uiMockups` para el intent seleccionado (`FR4.5`).
- **Precondiciones:** el servicio ha calculado la aplicabilidad derivada del intent seleccionado (`applies` / `not-applicable`).
- **Pasos:**
  1. Si `applicability.database` es `not-applicable`, la sección «Base de datos» muestra explícitamente la etiqueta «No aplica» (`FR4.5`).
  2. Si `applicability.uiMockups` es `not-applicable`, la sección «Mockups» muestra explícitamente la etiqueta «No aplica».
  3. La etiqueta «No aplica» se muestra sin modificar el estado persistido del proyecto ni el de otros intents (`FR4.5`, `BR2.6`).
  4. Si el recordatorio aplica, la sección muestra su contenido o su estado vacío/error normal (W2, W3, W6).
- **Postcondición:** el usuario ve «No aplica» en las secciones de recordatorios no aplicables al intent seleccionado.
- **Error:** si la aplicabilidad no está disponible todavía (carga en curso), la sección muestra estado de carga hasta que el servicio la publique.

### W5 — Marcar un recordatorio como aprobado desde la vista

- **Trigger:** el usuario pulsa la acción «Marcar como aprobado» de una sección cuyo recordatorio es aprobable (`FR4.4`).
- **Precondiciones:** el recordatorio está en estado `drafted` para el intent seleccionado (o ya `approved`).
- **Pasos:**
  1. La acción se ofrece en la sección del recordatorio cuando `configuration.<reminder>.status` es `drafted` (y el artefacto existe en el intent seleccionado); si ya está `approved`, se indica el estado y la acción no se ofrece o queda deshabilitada con texto accesible (`FR4.4`).
  2. Al activar la acción, `DesignView` llama a `PreConstructionRemindersService.approveReminder(reminder)` (contrato C3), que invoca `POST /api/pre-construction/reminders/{reminder}/approve` con `{ "intent": "<slug>" }`.
  3. Con la respuesta del servicio, la vista actualiza el estado mostrado (`approved`); si ya estaba `approved`, la API responde 200 y no hay cambio visible (`FR4.4`).
  4. Si el estado es `pending` o `skipped`, la API responde 409 y el servicio expone el `Problem` en `error`; la vista muestra un error no intrusivo con reintentar sin modificar el estado mostrado (`FR4.4`, `NFR4`).
- **Postcondición:** el recordatorio queda `approved` para el intent seleccionado y la vista lo refleja; no se editan los archivos del intent.
- **Error:** si la acción falla (red, timeout de 5 s, 409, 404), se muestra un error no intrusivo con opción de reintentar y se conserva el último estado válido.

### W6 — Estados vacíos y de error por sección

- **Trigger:** falta un artefacto, no se puede leer, está vacío o la carga de la vista/API falló (`FR4.3`).
- **Precondiciones:** la vista está abierta con un intent seleccionado.
- **Pasos:**
  1. Si `databaseArtifact.exists` es falso o `content` es nulo: la sección «Base de datos» muestra un estado vacío claro (por ejemplo «Sin datos» / «Pendiente»: el archivo `database-schema.md` aún no existe o no se puede leer) (`FR4.3`).
  2. Si `uiMockupsArtifact.exists` es falso o `content` es nulo: la sección «Mockups» muestra su estado vacío claro (`FR4.3`).
  3. Si `externalUrl` está vacío, la sección «Mockups» indica que no hay enlace externo configurado (estado vacío de la sección de enlace) sin romper la sección (`FR4.3`).
  4. Si una sección falla (archivo ilegible o error de API/servicio), la otra sección y el resto del visor siguen funcionando (`FR4.3`, `NFR1`).
  5. Si la carga está en curso (`loading`), cada sección muestra un estado de carga accesible.
- **Postcondición:** todos los estados (cargando, vacío, error, no aplica, con contenido) son claros por sección y la vista nunca queda rota.
- **Error:** el error de una sección no se propaga a la otra ni bloquea la navegación del visor.

### W7 — Cambio de intent seleccionado y actualización por eventos

- **Trigger:** el visor selecciona otro intent o el servicio recibe un evento SSE nuevo (`artifacts` / `reminders`) o cambia la aplicabilidad (`FR4.4`, `FR4.5`).
- **Precondiciones:** la vista está abierta.
- **Pasos:**
  1. `DesignView` reacciona a los cambios de las señales del servicio (`databaseArtifact`, `uiMockupsArtifact`, `configuration`, `applicability`) y re-renderiza las secciones.
  2. El cambio de intent seleccionado no modifica el estado persistido; solo cambia lo que la vista muestra (artefactos y aplicabilidad del intent nuevo) (`FR4.4`, `FR4.5`).
  3. Si el artefacto desaparece en el intent seleccionado y el status era `drafted`, el servicio vuelve a `pending` (U1) y la vista muestra el estado vacío; nunca modifica `approved`, `skipped` ni `enabled: false` (`FR4.4`).
- **Postcondición:** la vista refleja el intent seleccionado y los cambios de estado sin tocar lo persistido.
- **Error:** un evento malformado o un error de suscripción no rompe la vista; se conserva el último estado válido (`NFR1`).

### W8 — Accesibilidad y permisos de la vista

- **Trigger:** uso de la vista por teclado o con lector de pantalla (`NFR2`).
- **Pasos:**
  1. La pestaña «Diseño» y la ruta `/design` son operables por teclado con foco visible.
  2. Los controles de zoom/pan del `MermaidRenderer` son botones operables por teclado con etiquetas accesibles y foco visible; el estado (zoom, nivel) se comunica con texto y no solo con color.
  3. Los estados de sección (vacío, error, «No aplica») se comunican con texto y roles adecuados (`aria-live` para cambios de estado/errores).
  4. El enlace externo es un enlace real con texto descriptivo y `rel="noopener noreferrer"`.
- **Postcondición:** la vista es operable por teclado y comprensible sin depender solo del color.
- **Error:** no aplica.

## Máquina de estados — sección de la vista

| Estado de sección | Evento / condición | Siguiente estado | Acciones |
|---|---|---|---|
| cargando | `loading` verdadero y sin estado previo válido | cargando | Mostrar estado de carga accesible |
| cargando | Carga completa y aplicabilidad `not-applicable` | no aplica | Mostrar «No aplica» |
| cargando | Carga completa y `exists` verdadero con contenido | con contenido | Renderizar (W2/W3) |
| cargando | Carga completa y `exists` falso o `content` nulo | vacío | Mostrar estado vacío claro (W6) |
| cargando | Error del servicio (`error` con `Problem`) | error | Error no intrusivo con reintentar |
| vacío | Cambio de intent o evento `artifacts` con artefacto presente | con contenido | Renderizar la sección |
| no aplica | Cambio de aplicabilidad a `applies` con artefacto | con contenido o vacío | Mostrar la sección según el artefacto |
| con contenido | Desaparición del artefacto en el intent seleccionado (`exists` falso) | vacío | Mostrar estado vacío; no modificar estado persistido |
| con contenido | Error del servicio | error | Conservar último estado válido; error con reintentar |
| error | Reintentar / recarga correcta | cargando → con contenido / vacío / no aplica | Re-ejecutar la carga |

Transiciones no permitidas: modificar el estado persistido (`configuration`) al seleccionar otro intent o al renderizar; editar los archivos de artefacto del intent; bloquear el resto del visor por un fallo de esta vista.

## Máquina de estados — renderizado de un bloque Mermaid

| Estado del bloque | Evento / condición | Siguiente estado | Acciones |
|---|---|---|---|
| pendiente | Bloque `mermaid` extraído del contenido | pendiente | Encolar render asíncrono |
| pendiente | El contenido del bloque declara `erDiagram` y el render tiene éxito | svg | Mostrar SVG con zoom/pan |
| pendiente | El contenido del bloque no es `erDiagram` | fallback | Mostrar código fuente del bloque |
| pendiente | El contenido declara `erDiagram` pero la sintaxis es inválida o el render lanza error | fallback | Mostrar código fuente del bloque sin romper la vista |
| svg | Cambio de contenido (nuevo intent/evento) | pendiente | Volver a renderizar el nuevo contenido |
| fallback | Cambio de contenido (nuevo intent/evento) | pendiente | Volver a intentar el render del nuevo contenido |

<!-- Text fallback: cada bloque mermaid pasa de pendiente a svg si es un erDiagram válido, o a fallback (código fuente) si no es erDiagram o su render falla; un cambio de contenido devuelve el bloque a pendiente. -->

## Resumen de requisitos cubiertos

| ID | Cómo lo cubre U3 |
|---|---|
| FR4.1 | Renderizado de bloques `mermaid` `erDiagram` como SVG con zoom/pan y fallback a código fuente (W2) |
| FR4.2 | Visualización de `ui-mockups.md` y enlace externo validado `http`/`https` con `noopener noreferrer` (W3) |
| FR4.3 | Estados vacíos y de error por sección sin romper el resto de la vista (W6) |
| FR4.4 | Detección de artefacto/estado reflejada en la vista, acción de marcar aprobado, cambio de intent sin modificar lo persistido (W4, W5, W7) |
| FR4.5 | Etiqueta «No aplica» en secciones de recordatorios no aplicables al intent seleccionado (W4) |

## Notas de alcance

- La ruta `/design` es perezosa; la pestaña «Diseño» se integra en `AppShellComponent` sin interferir con las pestañas existentes (`requirements.md`, NFR5).
- El servicio `PreConstructionRemindersService` (contrato C3) es la única fuente de datos de la vista; U3 no llama a C1/C2 directamente (`contract-summary.md`).
- El asset vendor de Mermaid está en `/vendor/mermaid.js` (`components.md`); no se añaden dependencias nuevas ni se cambia el renderizado de la UI legada de `public/`.
- No se generan ni se escriben archivos del intent: la vista es de solo lectura (`requirements.md`, NFR3).
