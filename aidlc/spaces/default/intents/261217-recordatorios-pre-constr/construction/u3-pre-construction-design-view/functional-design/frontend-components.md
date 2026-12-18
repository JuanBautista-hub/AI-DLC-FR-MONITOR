# Componentes frontend — `u3-pre-construction-design-view`

> Fuentes: `unit-of-work.md`, `requirements.md`, `components.md`, `contract-summary.md` y `functional-spec.md` (workflows W1–W8).
> Unidad `ui`: Angular 20 con componentes standalone y signals (`requirements.md`, NFR5).

## Jerarquía de componentes

```mermaid
graph TD
    AppShell[AppShellComponent · pestaña Diseño] --> DesignView[DesignView · ruta perezosa /design]
    DesignView --> PreConstructionRemindersService[PreConstructionRemindersService · U2 · C3]
    DesignView --> MermaidRenderer[MermaidRenderer]
    MermaidRenderer --> Vendor[Asset vendor /vendor/mermaid.js]
```

<!-- Text fallback: AppShellComponent ofrece la pestaña «Diseño» que navega a la ruta perezosa /design que carga DesignView; DesignView lee y envía acciones a PreConstructionRemindersService (contrato C3 de U2) y usa MermaidRenderer para renderizar los bloques mermaid erDiagram; MermaidRenderer carga el asset vendor /vendor/mermaid.js. -->

| Componente / servicio | Tipo | Responsabilidad en U3 |
|---|---|---|
| `DesignView` | Componente standalone, ruta perezosa `/design` | Secciones «Base de datos» y «Mockups», estados vacíos/error/«No aplica», enlace externo validado y acción de marcar aprobado |
| `MermaidRenderer` | Componente standalone (o servicio + componente de render) | Renderizado de bloques `mermaid` `erDiagram` a SVG con zoom/pan y fallback a código fuente |
| `AppShellComponent` | Componente existente (modificación) | Pestaña/enlace «Diseño» hacia `/design` sin interferir con las pestañas existentes |
| Configuración de rutas (`app.routes.ts`) | Configuración existente (modificación) | Ruta perezosa `/design` con `loadComponent` de `DesignView` |

## `DesignView`

### Señales y estado

| Miembro | Tipo | Uso |
|---|---|---|
| `reminders` | `inject(PreConstructionRemindersService)` | Fuente única de datos (contrato C3) |
| `databaseSection` | señal derivada (estado + bloques + datos) | Estado de la sección «Base de datos»: `loading`, `not-applicable`, `empty`, `error`, `ready` |
| `uiMockupsSection` | señal derivada | Estado de la sección «Mockups»: `loading`, `not-applicable`, `empty`, `error`, `ready` |
| `databaseBlocks` | señal derivada (`MermaidBlock[]`) | Bloques `mermaid` extraídos de `databaseArtifact.content` |
| `externalLink` | señal derivada (`string \| null`) | URL válida `http`/`https` tomada de `configuration.uiMockups.externalUrl`, o `null` |
| `approving` | señal local (`ReminderKey \| null`) | Acción de aprobar en curso (deshabilita el botón mientras dura) |
| `actionError` | señal derivada de `reminders.error()` | Error no intrusivo con «Reintentar» |

### Estados de sección (W6)

- **Cargando:** `reminders.loading()` y sin estado previo válido → texto accesible «Cargando…» con `aria-busy="true"`.
- **No aplica:** `reminders.applicability()[clave] === 'not-applicable'` → etiqueta visible «No aplica» (`FR4.5`) sin modificar el estado persistido.
- **Vacío:** `exists === false` o `content` nulo (para Mockups además `externalUrl` vacío) → texto claro por sección («Sin datos» / «Pendiente» / «Sin enlace externo configurado») (`FR4.3`).
- **Error:** `reminders.error()` presente → mensaje no intrusivo con botón «Reintentar» que llama a `reminders.load(intentSlug)` (o `retry()`), sin romper la otra sección (`FR4.3`, `NFR1`).
- **Con contenido:** render de la sección (W2/W3).

### Estructura y etiquetas

- Contenedor de la vista con título «Diseño (Pre-Construction)» y `data-testid="design-view"`.
- Sección «Base de datos»: `data-testid="design-section-database"`, `aria-labelledby` al encabezado; contiene `MermaidRenderer` o el contenido en texto/código.
- Sección «Mockups»: `data-testid="design-section-mockups"`, contenido de `ui-mockups.md`, enlace externo `data-testid="design-external-link"` solo si `externalLink` es válido, y estado vacío de enlace cuando no.
- Etiqueta «No aplica»: `data-testid="design-not-applicable-database"` / `design-not-applicable-uiMockups` (visible con texto, no solo color).
- Botón «Marcar como aprobado»: `data-testid="design-approve-database"` / `design-approve-uiMockups`; visible cuando el recordatorio es `drafted` (y su artefacto existe); si es `approved`, se muestra el estado textual «Aprobado» (`data-testid="design-status-<reminder>"`) y el botón no se ofrece o queda deshabilitado con texto accesible.
- Error no intrusivo: `role="alert"`, `data-testid="design-error"` con botón «Reintentar» `data-testid="design-retry"`.

### Flujos de interacción

1. **Apertura (W1):** la ruta `/design` carga la vista; las secciones leen las señales del servicio; ningún fallo de una sección afecta a la otra ni al shell.
2. **Base de datos (W2):** por cada bloque `mermaid` extraído se instancia `MermaidRenderer`; un bloque `erDiagram` válido muestra SVG con zoom/pan; uno no `erDiagram` o inválido muestra su código fuente.
3. **Mockups (W3):** contenido visible; enlace externo solo si `externalUrl` es `http`/`https` válida, con `target="_blank"` y `rel="noopener noreferrer"`.
4. **No aplica (W4):** según `applicability`, la sección muestra «No aplica» en lugar del contenido.
5. **Aprobar (W5):** clic en «Marcar como aprobado» → `prefers.reminders.approveReminder(reminder)`; al volver, el estado mostrado pasa a `approved`; un 409 (`pending`/`skipped`) o un error de red se muestran como error no intrusivo con reintentar.
6. **Cambio de intent/eventos (W7):** las señales del servicio cambian y la vista se re-renderiza sin tocar el estado persistido.

### Validación en el cliente (W3)

- `externalUrl` se muestra como enlace solo si no está vacío y `new URL(externalUrl)` tiene protocolo `http:` o `https:`; cualquier otro esquema (`javascript:`, `data:`, etc.) o una URL inválida se trata como ausente (no se renderiza enlace).
- La extracción de bloques `mermaid` reconoce los bloques delimitados ```` ```mermaid ```` en `database-schema.md`; un bloque se considera `erDiagram` cuando su contenido (tras espacios iniciales) empieza por `erDiagram`.
- La vista no valida ni edita la configuración ni los archivos del intent: solo lee las señales del servicio y llama a `approveReminder`.

### Puntos de integración (C3)

- `PreConstructionRemindersService` (U2, `providedIn: 'root'`): señales `databaseArtifact` (`path`, `kind`, `exists`, `content`), `uiMockupsArtifact`, `configuration`, `applicability`, `connectionState`, `loading`, `error`; métodos `load(intentSlug)` y `approveReminder(reminder)` (contrato C3).
- No se llama directamente a `GET /api/pre-construction/reminders`, `GET /api/pre-construction/artifacts`, `POST .../approve` ni al SSE C2 desde la vista; todo pasa por el servicio (`contract-summary.md`, reglas de C3).
- Si se necesita recargar, se reutiliza `load(intentSlug)` del servicio con el intent seleccionado que el servicio ya conoce (señales públicas de U2).

## `MermaidRenderer`

### Entradas y estado

| Miembro | Tipo | Uso |
|---|---|---|
| `source` | `input.required<string>()` | Código fuente del bloque `mermaid` |
| `kind` | señal derivada | `erDiagram` si el contenido empieza por `erDiagram`, si no `other` |
| `renderState` | señal (`loading` \| `svg` \| `fallback`) | Estado del render del bloque |
| `svg` | señal (`string \| null`) | SVG generado por el vendor |
| `zoom` | señal numérica (p. ej. 1 = 100 %, mín 0.5, máx 3) | Nivel de zoom actual |
| `panX`, `panY` | señales numéricas | Desplazamiento del SVG |

### Flujos de interacción

1. **Render asíncrono:** al iniciar o cambiar `source`, si `kind === 'erDiagram'`, llama al vendor `/vendor/mermaid.js` (`mermaid.render(...)`) de forma asíncrona; con éxito `renderState = 'svg'` y `svg` con el marcado; con error o con `kind !== 'erDiagram'`, `renderState = 'fallback'` y se muestra `source` en un bloque de código.
2. **Zoom:** botones «Acercar» (`data-testid="mermaid-zoom-in"`), «Alejar» (`data-testid="mermaid-zoom-out"`) y «Restablecer» (`data-testid="mermaid-zoom-reset"`) operables por teclado; actualizan `zoom` dentro de los límites y aplican transformación al SVG (p. ej. `transform: scale()`).
3. **Pan:** arrastre con puntero sobre el SVG (y controles de teclado, p. ej. flechas cuando el SVG tiene foco) que actualizan `panX`/`panY`; «Restablecer» vuelve a zoom 1 y pan 0.
4. **Contenido:** cada contenedor de bloque tiene `data-testid="mermaid-block"` y su fallback `data-testid="mermaid-fallback"`; el SVG renderizado `data-testid="mermaid-svg"`.
5. **Cambio de contenido:** al cambiar `source` (nuevo intent o evento), el estado vuelve a `loading` y se reintenta el render.

### Accesibilidad

- Los botones de zoom tienen `aria-label` descriptivo y foco visible (`focus-visible`).
- El contenedor del gráfico tiene `role="img"` con `aria-label` (por ejemplo «Diagrama entidad-relación») o título asociado; el nivel de zoom se muestra como texto (p. ej. «Zoom 100 %») y no solo por color.
- El fallback es un bloque de código legible con texto alternativo («No se pudo renderizar el diagrama; se muestra el código fuente»).

## Integración en el shell y la ruta

- `app.routes.ts`: ruta perezosa `/design` con `loadComponent` que carga `DesignView` (sin cargar el vendor en la carga inicial del shell).
- `AppShellComponent`: pestaña «Diseño» (o enlace en la barra de pestañas existente) hacia `/design`, operable por teclado con foco visible y estado activo con texto/atributo (`aria-current`), sin alterar las pestañas y vistas existentes (`requirements.md`, NFR5).
- La UI vanilla legada de `public/` no se modifica.

## Resumen de accesibilidad y no bloqueo

- Toda la vista es operable por teclado: pestaña, botones de zoom, aprobar, reintentar y enlace externo.
- Foco visible en todos los interruptores y botones; estados (cargando, vacío, error, «No aplica», aprobado) con texto además de cualquier color.
- `aria-live="polite"` para anuncios de estado/errores y `role="alert"` para errores.
- Un fallo en una sección o en el render de un bloque nunca rompe el resto de la vista ni el visor (`NFR1`, `NFR2`).
