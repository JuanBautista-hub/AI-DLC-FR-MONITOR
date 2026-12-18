# Component Catalogue — Recordatorios opcionales de Pre-Construction

> Fuentes: `requirements.md`, `architecture.md` (CodeKB), `component-inventory.md` (CodeKB) y respuestas de `domain-design-questions.md`.

```yaml
components:
  - name: PreConstructionReminders
    summary: Dominio de recordatorios opcionales de Pre-Construction (configuración, defaults, máquina de estados y prompts).
    behaviour: >
      Mantiene la configuración de proyecto optionalPreConstructionReminders con los recordatorios database y uiMockups;
      aplica los valores por defecto cuando no existe configuración guardada; valida los campos permitidos y rechaza
      valores inválidos; genera los prompts autogenerados según la herramienta; evalúa qué recordatorios deben mostrarse
      (enabled true y status pending) y aplica las transiciones permitidas (pending a drafted al detectar el artefacto
      en el intent seleccionado, drafted a approved por acción del usuario, pending o drafted a skipped con Continuar a
      Construction, enabled false con No volver a recordar; la desaparición de un artefacto solo revierte drafted a
      pending cuando ocurre en el intent seleccionado y nunca cambia approved, skipped ni enabled false). El estado
      persistido (status y enabled) es de proyecto: cambiar el intent seleccionado no lo modifica; solo recalcula un
      estado derivado de aplicabilidad por intent (aplica / no aplica) que la vista de Diseño muestra como «No aplica».
      Las transiciones automáticas se evalúan únicamente contra el intent seleccionado cuando sus artefactos cambian en
      disco, nunca al seleccionar otro intent. Nunca modifica memory.md, aidlc-state.md ni audit/.
    responsibilities:
      - Configuración, defaults y validación de optionalPreConstructionReminders
      - Máquina de estados y evaluación de cuándo mostrar el banner
      - Generación de los prompts autogenerados de database y uiMockups
      - Persistencia de la configuración de proyecto en el almacén local del visor
    depends_on:
      - component: PreConstructionDesign
        interaction: Consultar la existencia de database-schema.md y ui-mockups.md para detectar drafted/pending.
        style: sync
    dependents:
      - component: PreConstructionRoutes
        interaction: Expone la configuración, las transiciones y los prompts por HTTP.
    external_dependencies:
      - name: Almacén local del visor (data/viewer.db o data/viewer.json)
        kind: database
        purpose: Persistir la configuración de proyecto de optionalPreConstructionReminders.
    entities:
      - name: ReminderConfiguration
        identifier: scope
        attributes: [scope, database.enabled, database.mode, database.artifact, database.format, database.status, uiMockups.enabled, uiMockups.mode, uiMockups.tool, uiMockups.artifact, uiMockups.externalUrl, uiMockups.status]
        references:
          - entity: DesignArtifact
            owned_by: PreConstructionDesign
            relationship: cada recordatorio referencia por nombre (artifact) al DesignArtifact cuya ruta esperada es <record>/inception/pre-construction/<artifact>
  - name: PreConstructionDesign
    summary: Lectura de los artefactos de diseño Pre-Construction del intent seleccionado.
    behaviour: >
      Resuelve la carpeta canónica <record>/inception/pre-construction/ del intent seleccionado con las utilidades seguras
      de rutas existentes; comprueba si existen database-schema.md y ui-mockups.md y devuelve su contenido para la vista
      de Diseño. No escribe en el árbol aidlc/ ni sigue enlaces o rutas fuera del registro del intent.
    responsibilities:
      - Localizar database-schema.md y ui-mockups.md en la carpeta canónica del intent seleccionado
      - Exponer existencia y contenido de cada artefacto con su tipo
      - Informar de ausencia o error de lectura sin romper el resto de la vista
    depends_on: []
    dependents:
      - component: PreConstructionReminders
        interaction: Conocer si existe cada artefacto para las transiciones drafted/pending.
      - component: PreConstructionRoutes
        interaction: Servir a la vista de Diseño la existencia y el contenido de los artefactos.
    external_dependencies:
      - name: Árbol de archivos AI-DLC (aidlc/)
        kind: object-store
        purpose: Leer database-schema.md y ui-mockups.md del intent seleccionado.
    entities:
      - name: DesignArtifact
        identifier: path
        attributes: [path, kind, exists, content]
  - name: PreConstructionRoutes
    summary: Rutas HTTP y stream SSE nuevo de Pre-Construction para configuración, transiciones de estado y artefactos de diseño.
    behaviour: >
      Expone la lectura y actualización de la configuración de proyecto, las transiciones de estado derivadas de las
      acciones del banner y de la vista de Diseño, y los datos de la vista de Diseño. Publica además un stream SSE
      nuevo dedicado a Pre-Construction que notifica cambios de recordatorios y artefactos a la UI Angular. Valida el
      cuerpo de entrada, aplica la comprobación de mismo origen/token del visor y responde los errores con RFC 9457
      (application/problem+json).
    responsibilities:
      - Endpoints HTTP de configuración, acciones de recordatorios y artefactos de diseño
      - Stream SSE nuevo dedicado a Pre-Construction para notificar cambios de recordatorios y artefactos (decisión Q6 = A)
      - Validación de entrada y respuestas de error RFC 9457
      - Composición de PreConstructionReminders y PreConstructionDesign
    depends_on:
      - component: PreConstructionReminders
        interaction: Leer y actualizar configuración y aplicar transiciones de estado.
        style: sync
      - component: PreConstructionDesign
        interaction: Obtener existencia y contenido de los artefactos de diseño.
        style: sync
    dependents:
      - component: PreConstructionRemindersService
        interaction: Consumir la API HTTP y el stream SSE nuevo de Pre-Construction desde la SPA Angular.
    external_dependencies: []
    entities: []
  - name: PreConstructionRemindersService
    summary: Servicio Angular de estado y ACL para recordatorios y artefactos Pre-Construction.
    behaviour: >
      Carga la configuración y los artefactos desde PreConstructionRoutes, mantiene el estado con signals, evalúa la
      transición del intent a Construction a partir del estado/SSE existente del visor y expone las acciones de copiar
      prompt, continuar a Construction, no volver a recordar y marcar aprobado. Traduce los errores HTTP a mensajes de UI.
    responsibilities:
      - Estado reactivo de recordatorios, prompts y artefactos de diseño
      - Detección del cambio de estado del intent a Construction para la visibilidad del banner
      - Despacho de acciones y refresco tras cambios
      - ACL de respuestas HTTP a modelos de vista
    depends_on:
      - component: PreConstructionRoutes
        interaction: Consumir configuración, transiciones y artefactos por HTTP y recibir cambios por el stream SSE nuevo de Pre-Construction.
        style: sync
    dependents:
      - component: PreConstructionBanner
        interaction: Leer visibilidad y estado de recordatorios y despachar acciones del banner.
      - component: DesignView
        interaction: Leer artefactos y estado de recordatorios y marcar aprobado.
    external_dependencies: []
    entities: []
  - name: PreConstructionBanner
    summary: Banner ligero o popover no intrusivo con etiqueta Opcional / Sugerido y acciones en un clic.
    behaviour: >
      Muestra los recordatorios activos y pendientes agrupados en un único banner; ofrece Copiar prompt para la IA,
      Continuar a Construction (skipped) y No volver a recordar en este intent (enabled false con confirmación que indica
      que afecta a todo el proyecto); desaparece sin avisar cuando no hay recordatorios activos y pendientes. Accesible por
      teclado, con foco visible y sin depender solo del color.
    responsibilities:
      - Renderizar el banner no intrusivo y las acciones por recordatorio y comunes
      - Mostrar confirmación al copiar el prompt y al desactivar recordatorios del proyecto
      - No bloquear nunca la navegación ni el avance
    depends_on:
      - component: PreConstructionRemindersService
        interaction: Leer visibilidad y estado y despachar las acciones del banner.
        style: sync
    dependents: []
    external_dependencies: []
    entities: []
  - name: DesignView
    summary: Vista o pestaña opcional Diseño (Pre-Construction) en la SPA Angular.
    behaviour: >
      Carga de forma perezosa en la ruta /design; muestra database-schema.md con los bloques erDiagram renderizados y
      ui-mockups.md con un enlace externo solo si externalUrl es una URL http/https válida (con noopener noreferrer);
      muestra estados vacíos por sección si faltan artefactos o no se pueden leer; muestra explícitamente «No aplica»
      en la sección de un recordatorio que no aplica al intent seleccionado (enabled false, status skipped, o approved
      sin artefacto en ese intent); permite marcar un recordatorio como aprobado.
    responsibilities:
      - Vista de Diseño (Pre-Construction) con estados vacíos, de error y «No aplica» por sección
      - Mostrar ERD y mockups y el enlace externo validado con noopener noreferrer
      - Acción de marcar aprobado un recordatorio
    depends_on:
      - component: PreConstructionRemindersService
        interaction: Obtener artefactos, estado de recordatorios y enviar la acción de aprobar.
        style: sync
      - component: MermaidRenderer
        interaction: Renderizar los bloques mermaid erDiagram como SVG con zoom/pan y fallback de código.
        style: sync
    dependents: []
    external_dependencies: []
    entities: []
  - name: MermaidRenderer
    summary: Componente o servicio Angular que renderiza bloques mermaid erDiagram como SVG con zoom/pan.
    behaviour: >
      Renderiza los bloques mermaid como SVG con controles de zoom y desplazamiento; si un bloque no es erDiagram o su
      sintaxis es inválida, muestra su código fuente como fallback sin romper la vista ni bloquear el hilo principal.
    responsibilities:
      - Renderizado de bloques mermaid erDiagram a SVG con zoom/pan
      - Fallback a código fuente para bloques inválidos o no erDiagram
    depends_on: []
    dependents:
      - component: DesignView
        interaction: Usar el renderer para mostrar el ERD de database-schema.md.
    external_dependencies:
      - name: Mermaid vendor (/vendor/mermaid.js)
        kind: other
        purpose: Renderizar bloques erDiagram como SVG.
    entities: []
```

## Component Diagram

```mermaid
graph TD
    PreConstructionRoutes --> PreConstructionReminders
    PreConstructionRoutes --> PreConstructionDesign
    PreConstructionReminders --> PreConstructionDesign
    PreConstructionRemindersService --> PreConstructionRoutes
    PreConstructionBanner --> PreConstructionRemindersService
    DesignView --> PreConstructionRemindersService
    DesignView --> MermaidRenderer
```

<!-- Text fallback: PreConstructionRoutes llama a PreConstructionReminders y PreConstructionDesign; PreConstructionReminders llama a PreConstructionDesign; PreConstructionRemindersService llama por HTTP a PreConstructionRoutes; PreConstructionBanner y DesignView consumen PreConstructionRemindersService; DesignView usa MermaidRenderer. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| PreConstructionReminders | Dominio de configuración, estados y prompts | PreConstructionDesign | PreConstructionRoutes | ReminderConfiguration |
| PreConstructionDesign | Lectura de artefactos de diseño del intent | — | PreConstructionReminders, PreConstructionRoutes | DesignArtifact |
| PreConstructionRoutes | Rutas HTTP y stream SSE nuevo de Pre-Construction, con validación RFC 9457 | PreConstructionReminders, PreConstructionDesign | PreConstructionRemindersService | — |
| PreConstructionRemindersService | Estado y ACL Angular | PreConstructionRoutes | PreConstructionBanner, DesignView | — |
| PreConstructionBanner | Banner no intrusivo con acciones | PreConstructionRemindersService | — | — |
| DesignView | Vista/pestaña Diseño (Pre-Construction) con «No aplica» por sección | PreConstructionRemindersService, MermaidRenderer | — | — |
| MermaidRenderer | Renderizado mermaid a SVG con zoom/pan | — | DesignView | — |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| ReminderConfiguration | PreConstructionReminders | scope | scope; database.{enabled, mode, artifact, format, status}; uiMockups.{enabled, mode, tool, artifact, externalUrl, status} | DesignArtifact (PreConstructionDesign) |
| DesignArtifact | PreConstructionDesign | path | path, kind, exists, content | — |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| PreConstructionReminders | Almacén local del visor (data/viewer.db o data/viewer.json) | database | Persistir la configuración de proyecto |
| PreConstructionDesign | Árbol de archivos AI-DLC (aidlc/) | object-store | Leer database-schema.md y ui-mockups.md |
| MermaidRenderer | Mermaid vendor (/vendor/mermaid.js) | other | Renderizar erDiagram como SVG |

## Rationale

| Component | Why it is a separate building block |
|---|---|
| PreConstructionReminders | Concentra las reglas de dominio (defaults, estados, prompts) y puede probarse sin HTTP ni Angular; cambia por reglas de negocio. |
| PreConstructionDesign | Aísla el acceso de solo lectura al árbol aidlc/ y la resolución segura de rutas; cambia por convenciones de archivos. |
| PreConstructionRoutes | Adaptador HTTP con validación y RFC 9457; cambia con el contrato de la API. |
| PreConstructionRemindersService | ACL/estado Angular que aísla a los componentes de las respuestas HTTP y del SSE existente. |
| PreConstructionBanner | Ciclo de vida global en el shell distinto del de la vista de Diseño; debe ser ligero y no intrusivo. |
| DesignView | Ruta perezosa /design con carga y estados propios de los artefactos. |
| MermaidRenderer | Encapsula la librería vendor de Mermaid y el zoom/pan para poder probar el fallback y reutilizar el render. |

**Alternativas rechazadas en la descomposición:**

- Mezclar dominio y rutas HTTP en un único componente: rechazado porque impide probar las reglas de dominio sin el servidor HTTP y acopla la máquina de estados al contrato REST.
- Repartir la lógica en los módulos existentes de workspace/aidlc sin componentes nuevos: rechazado porque mezcla una responsabilidad nueva con la lectura del estado AI-DLC y el visor de documentos existentes.
- Un único componente Angular para banner y vista de Diseño: rechazado porque el banner vive en el shell (global) y la vista es una ruta perezosa con su propio ciclo de vida; juntarlos acopla dos superficies con cambios independientes.
- Reutilizar `DocumentViewerComponent` sin servicio de estado propio: rechazado porque el render de Mermaid como SVG con zoom/pan y los estados vacíos por sección requieren lógica propia.

## Regla de entrega

La instrucción de presentar y validar con la persona el plan de componentes y cambios de estado antes de modificar código es un control de proceso, no un componente de ejecución. Se satisface revisando y aprobando los artefactos de Domain Design y Functional Design antes de iniciar Code Generation; no añade un componente runtime ni modifica los límites funcionales del catálogo.
