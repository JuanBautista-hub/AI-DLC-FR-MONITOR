# Arquitectura

## Análisis de arquitectura
### Visión del sistema
Aplicación local Angular standalone, servida con backend Express; el servidor lee/actualiza los datos AI-DLC y ofrece API al cliente.

### Estilo arquitectónico
Monolito local modular: UI Angular y servidor HTTP dentro de un mismo proyecto npm.

### Relaciones entre componentes
```mermaid
flowchart LR
  Browser[Angular shell y rutas] -->|HTTP| Express[Servidor Express]
  Express --> FS[Árbol AI-DLC y archivos]
  Browser --> Router[Rutas intents, document, workspace]
```
Texto: el navegador selecciona vistas y consume API; Express accede al árbol local.

### Flujo de datos
`ViewerDataService` consulta rutas locales del servidor; las vistas de intents y pipeline representan resultados. El workspace obtiene el documento por path y analiza Markdown para índice, filtros y acciones.

### Decisiones de diseño clave
- `app.routes.ts`: ruta vacía redirige a `intents`; `workspace` y `document` son rutas distintas.
- `AppShellComponent.tabs` expone intents, aprobaciones, actividad, proyecto y terminal, pero no workspace. El acceso actual al workspace es entrar directamente en `/workspace`.
- `PipelineViewComponent` muestra `DocumentViewerComponent` en línea al abrir artefactos y le asigna `closeLabel="Volver a artefactos"`. Esta evidencia explica la captura como comportamiento actual, no como prueba de URL obsoleta.
- Cambio mínimo candidato para seguimiento: agregar entrada de navegación al workspace o dirigir los Markdown seleccionados a él conservando contexto. No forzar `/workspace` como ruta inicial: necesita ruta de artefacto y se omitiría la vista de intents.

### Oportunidades de mejora
Definir explícitamente el flujo de lectura: qué documentos van al lector genérico frente al workspace, y proporcionar acceso visible/contextual al workspace.

## Diagramas de interacción
```mermaid
sequenceDiagram
  participant U as Persona
  participant R as Router Angular
  participant P as PipelineView
  participant D as DocumentViewer
  U->>R: abre / (o inicia app)
  R->>R: redirige a /intents
  U->>P: selecciona etapa y artefacto
  P->>D: monta lector con path y etiqueta Volver a artefactos
  U->>D: cierra lector
  D->>P: emite closed
```
Texto: el flujo por defecto conduce a intents y la selección de artefactos abre el lector integrado; no navega al workspace.
