# Code Summary — u3-pre-construction-design-view

## Archivos creados/modificados

### Código de aplicación (workspace)

- `src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.ts` (creado): componente standalone `MermaidRenderer` con detección de `erDiagram`, carga perezosa del asset vendor `/vendor/mermaid.js`, render asíncrono a SVG, fallback a código fuente y controles accesibles de zoom/pan (ratón y teclado), estado de zoom textual y `data-testid`.
- `src/app/pre-construction/design-view/design-view.component.ts` (creado): vista standalone «Diseño (Pre-Construction)» con secciones «Base de datos» y «Mockups», extracción de bloques `mermaid`, estados cargando/vacío/error/«No aplica», enlace externo validado, acción «Marcar como aprobado» y reintento; consume solo `PreConstructionRemindersService` (contrato C3).
- `src/app/pre-construction/models/pre-construction.models.ts` (modificado): funciones puras `isErDiagramSource`, `extractMermaidBlocks`, `safeExternalUrl`, tipos `MermaidBlock`/`DesignSectionState` y etiquetas/constantes de diseño.
- `src/app/app.routes.ts` (modificado): ruta perezosa `/design` hacia `DesignViewComponent`.
- `src/app/app-shell/app-shell.component.ts` (modificado): pestaña «Diseño» (`/design`) sin alterar las pestañas existentes.

### Pruebas

- `features/design-view.feature` y `features/steps/design-view.steps.ts` (creados): 13 escenarios BDD en español para FR4.1–FR4.5, NFR1–NFR3 y NFR5, ejercitando `DesignView`, `MermaidRenderer` y el servicio con dobles de servicio, DOM y vendor Mermaid; hooks `Before`/`After` limitados a `@design-view`.
- `features/pre-construction.feature` y `features/steps/pre-construction.steps.ts` (modificados): escenarios etiquetados con `@pre-construction` y hooks `Before`/`After` limitados a esa etiqueta para que no sustituyan globals (`fetch`, `EventSource`, `DOMParser`, `XMLSerializer`, `mermaid`) en escenarios ajenos.
- `src/app/pre-construction/mermaid-renderer/mermaid-renderer.component.spec.ts` (creado): 10 pruebas Karma/Jasmine del renderer.
- `src/app/pre-construction/design-view/design-view.component.spec.ts` (creado): 15 pruebas Karma/Jasmine de la vista, ruta perezosa y aislamiento de fallos.
- `src/app/app-shell/app-shell.component.spec.ts` (modificado): conteo de pestañas y prueba de navegación, teclado y `aria-current` de «Diseño».

## Decisiones clave de implementación

- **Renderizado Mermaid**: `MermaidRenderer` usa `input.required<string>()` + `OnChanges` y expone `renderSource()` para re-renderizar al cambiar `source` (sin depender de `effect()` en contextos de prueba BDD sin navegador); el vendor se inicializa con `securityLevel: 'strict'` y el SVG se inyecta con `DomSanitizer.bypassSecurityTrustHtml` porque el sanitizador HTML elimina elementos SVG.
- **Aislamiento**: un fallo de render de un bloque queda como fallback de código fuente y un error del servicio se muestra como alerta no intrusiva con «Reintentar»; los estados de sección preservan el último contenido válido.
- **Enlace externo**: validación con `new URL()` y protocolo `http:`/`https:`; cualquier otro esquema o URL inválida se trata como ausente y no genera enlace.
- **Solo C3**: la vista no llama a la API HTTP ni al SSE; toda la lectura y la acción de aprobar pasan por `PreConstructionRemindersService`.
- **Aislamiento BDD**: los hooks de `pre-construction.steps.ts` y `design-view.steps.ts` se aplican solo a sus etiquetas (`@pre-construction`, `@design-view`) para no contaminar escenarios de otras features con dobles globales.

## Resumen de cobertura de pruebas

- BDD `design-view.feature`: 13/13 escenarios (237 pasos) en verde; BDD `pre-construction.feature`: 23/23 (430 pasos) en verde; suite BDD completa: 204/204 escenarios (3113 pasos) en verde.
- Angular U3 (renderer + vista): 30/30 en verde; shell: 11/11 en verde; suite completa: 633/633 en verde.
- Cobertura global (suite completa): Angular 89.11 % de líneas; servidor 91.40 % de líneas.
- Build: `npm run build:app` y `npm run build:server` correctos; ESLint y Prettier correctos. Angular informó el warning NG8102 preexistente en `src/app/document/document-content/document-content.component.ts:48`; Karma informó dos 404 de fuentes Font Awesome en la prueba del shell. No se cambiaron archivos fuera de U3 para esos avisos.

## Pruebas escritas pero no ejecutadas en esta etapa

- Ninguna prueba escrita en esta unidad quedó sin ejecutar.

## Desviaciones del plan

- En Windows PowerShell 5.1 el comando `npm run build:app && npm run build:server` no es válido por el operador `&&`; el desarrollador ejecutó ambos comandos de forma individual y ambos pasaron.
- Para registrar el Green aislado de `MermaidRenderer` fue necesario crear antes el archivo de `DesignView`, porque Karma/`tsconfig.spec.json` compila todas las specs aunque se use `--include`; ambas specs ya se habían escrito y ejecutado en Red previamente.
- **Step 8**: el plan asigna `code-summary.md`, `source-manifest.json` y `traceability.json` a este paso; los tres los escribió el orquestador en lugar del desarrollador (el plan quedó con la casilla Step 8 marcada por el orquestador).
