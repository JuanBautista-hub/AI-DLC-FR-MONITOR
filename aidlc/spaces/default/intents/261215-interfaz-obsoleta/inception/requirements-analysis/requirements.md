# Requisitos — acceso al workspace interactivo

## Análisis del intent

La aplicación sigue presentando la vista anterior porque su navegación principal entra en Intents y los artefactos Markdown se abren en el lector genérico. La persona quiere poder llegar de forma visible al workspace interactivo y abrir allí los Markdown seleccionados, sin perder el camino de vuelta a la lista.

## Requisitos funcionales

### FR1 — Acceso visible al workspace

La navegación principal de la aplicación DEBE mostrar un enlace «Workspace» que abra la ruta Angular `/workspace` y permita regresar a Intents. La raíz `/` DEBE conservar la vista de Intents como entrada predeterminada.

- **AC1.1** Dado que la aplicación está en cualquiera de sus secciones, cuando la persona navega con teclado, entonces puede alcanzar y activar «Workspace» y el foco visible permanece perceptible.
- **AC1.2** Dado que no se ha seleccionado ningún artefacto, cuando se abre «Workspace», entonces se muestra un estado vacío que indica cómo abrir un Markdown desde Intents; no aparece un error de carga ni contenido anterior.

### FR2 — Abrir Markdown en el workspace

Cuando la persona selecciona un artefacto Markdown desde la vista de Intents o desde los artefactos de una etapa del Pipeline, la aplicación DEBE abrir `WorkspaceViewComponent` con la ruta del artefacto y el contexto disponible del intent, etapa y unidad. El workspace DEBE cargar la ruta seleccionada usando `ViewerDataService` y presentar el contenido con las herramientas interactivas existentes.

- **AC2.1** Dado un artefacto Markdown disponible, cuando se activa desde la lista de artefactos de Intents o Pipeline, entonces la ruta abre el workspace con el path exacto seleccionado y su contexto de intent/etapa/unidad cuando esos datos están disponibles.
- **AC2.2** Dado el workspace abierto desde una lista de artefactos, cuando la persona vuelve a la lista, entonces regresa a la lista y al contexto de navegación previo.
- **AC2.3** Dado que el path está ausente, malformado o no se puede leer, cuando el workspace carga, entonces muestra un estado vacío o de error seguro, sin conservar contenido de otra selección.

### FR3 — Mantener el lector de los demás formatos

Los artefactos que no sean Markdown DEBEN continuar abriéndose en el lector existente. La opción «Volver a artefactos» debe seguir disponible en ese lector.

- **AC3.1** Dado un artefacto JSON, imagen, HTML, tabla u otro formato admitido distinto de Markdown, cuando se abre desde la lista, entonces conserva el lector y el comportamiento actual.
- **AC3.2** Dado un artefacto abierto en el lector existente, cuando se activa «Volver a artefactos», entonces se cierra el lector y reaparece la lista de origen.

### FR4 — Presentación a pantalla completa dentro de la aplicación

El workspace DEBE ocupar el área principal disponible de la aplicación bajo su cabecera de navegación. La aplicación NO DEBE activar automáticamente el modo de pantalla completa del navegador; el control manual existente de pantalla completa puede seguir usándose.

- **AC4.1** Dado un Markdown abierto en el workspace, cuando se muestra la vista, entonces el workspace ocupa el área de contenido de la aplicación y la navegación del shell permanece accesible.
- **AC4.2** Al abrir el workspace no se invoca automáticamente la API de pantalla completa del navegador.

## Requisitos no funcionales

- **NFR1 — Accesibilidad**: el enlace Workspace, las acciones de abrir y volver, y el estado vacío deben ser accesibles por teclado, exponer nombres accesibles y conservar foco visible.
- **NFR2 — Seguridad**: los paths provenientes de la navegación se tratan como datos no confiables y se cargan mediante el servicio existente, que mantiene su confinamiento y validación. La implementación no inserta rutas ni contenido como HTML ejecutable.
- **NFR3 — Compatibilidad**: la corrección no cambia los contratos del servidor ni rompe `/`, `/intents`, `/pipeline` o el lector de formatos no Markdown.

## Restricciones

- Mantener Angular como la UI principal; no crear una interfaz paralela ni endpoints nuevos.
- Usar las rutas y `ViewerDataService` existentes.
- El servicio permanece local, en `127.0.0.1:5600`; no introducir despliegue remoto ni almacenamiento nuevo.
- Mantener la raíz `/` redirigiendo a `/intents`.

## Supuestos

- «Pantalla completa» significa que el workspace usa toda el área de trabajo de la aplicación, no que el navegador entre automáticamente en fullscreen. Confirmado por la respuesta Q1=A.
- Se aplica la opción **Both** elegida al revisar Reverse Engineering: acceso visible al workspace y apertura de los artefactos Markdown en esa vista, manteniendo el lector para otros formatos y la navegación de retorno.
- Cuando se accede a `/workspace` sin path seleccionado, un estado vacío explicativo es preferible a redirigir la raíz de la aplicación.

## Fuentes

- Descripción inicial: «Aun veo la interfaz anterior».
- Alcance elegido: bugfix.
- `aidlc/spaces/default/codekb/aidlc-viewer/architecture.md` y `code-structure.md`: la raíz va a `/intents`, `/workspace` es independiente, no aparece en el shell y el lector actual se monta desde listas de artefactos.
- Respuesta Q1=A: abrir el workspace a pantalla completa dentro de la aplicación, sin activar fullscreen del navegador.
- Decisión humana en la revisión de Reverse Engineering: **Both** (añadir acceso visible y abrir Markdown en el workspace).

## Fuera de alcance

- Eliminar el lector genérico existente.
- Redirigir automáticamente la raíz de la aplicación a `/workspace`.
- Activar fullscreen del navegador al navegar.
- Cambiar APIs del servidor o el análisis/renderizado del Markdown.

## Preguntas abiertas

None.
