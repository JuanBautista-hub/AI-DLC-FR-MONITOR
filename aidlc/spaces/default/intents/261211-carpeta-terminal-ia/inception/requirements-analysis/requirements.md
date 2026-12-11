# Análisis de requisitos

## Análisis de la intención

El usuario quiere que las funciones que faltan vuelvan a estar disponibles desde la interfaz principal del visor. El análisis del código confirmó que `/` abre la aplicación Angular, mientras que el selector de carpeta, la terminal y la IA están implementados en la interfaz anterior servida en `/legacy`. La decisión es conservar Angular como interfaz principal e integrar allí esas capacidades, además de ofrecer IA como asistente conversacional.

## Requisitos funcionales

### FR1 — Funciones disponibles en la interfaz principal

La interfaz Angular debe ofrecer acceso navegable al selector de carpeta, la terminal y la IA, sin requerir que el usuario abra `/legacy`.

**Criterios de aceptación**

- Given que el usuario abre la URL habitual del visor, when carga la aplicación Angular, then puede encontrar y abrir las vistas de carpeta, terminal e IA desde la navegación principal.
- Given que el usuario abre cada vista, when la ruta se activa, then aparece su contenido funcional y no un marcador deshabilitado o una página vacía.
- Given que el usuario usa una ruta directa de una de esas vistas, when recarga el navegador, then la aplicación vuelve a mostrar esa vista.

### FR1.1 — Selección de carpeta del proyecto

La interfaz principal debe permitir explorar carpetas y seleccionar la raíz del proyecto AI-DLC, conservando los tipos de carpeta aceptados por el servidor existente.

**Criterios de aceptación**

- Given que el usuario abre el selector, when el servidor devuelve las unidades y carpetas disponibles, then la interfaz muestra una ruta navegable y permite subir al directorio padre cuando corresponda.
- Given que el usuario selecciona una carpeta que contiene `aidlc/` o la propia carpeta `spaces/`, when confirma la selección, then el servidor actualiza la raíz y el proyecto activos y la interfaz refleja el nuevo proyecto/espacio.
- Given que una ruta no existe o no contiene una raíz AI-DLC válida, when se intenta seleccionarla, then la interfaz muestra el error recibido y conserva la raíz previa.

### FR1.2 — Terminal del agente

La interfaz principal debe mostrar una terminal interactiva conectada al servicio PTY existente, con estado de disponibilidad y errores visibles.

**Criterios de aceptación**

- Given que el servicio PTY está disponible, when el usuario inicia la terminal, then se abre una sesión en la carpeta del proyecto activo y se muestra su salida.
- Given que hay una sesión activa, when el usuario escribe, cambia el tamaño o detiene la terminal, then la acción se refleja en la sesión y en el estado presentado.
- Given que `node-pty` no está disponible o el inicio falla, when el usuario intenta abrir la terminal, then la vista permanece accesible y explica el error en lugar de ocultar la función.

### FR1.3 — Análisis de documentos con IA

La interfaz principal debe mostrar la experiencia existente de IA para configurar proveedor/modelo y analizar documentos seleccionados, reutilizando las rutas del servidor.

**Criterios de aceptación**

- Given que el usuario abre IA, when la configuración del servidor carga, then puede ver y editar proveedor, modelo y configuración disponible sin que se revele una clave almacenada.
- Given que el usuario selecciona documentos de texto permitidos y escribe una instrucción, when solicita el análisis, then recibe la respuesta progresivamente y un resultado final o un error legible.
- Given que falta una clave requerida, no hay documentos compatibles o el proveedor devuelve un error, when el usuario analiza, then recibe una explicación y puede corregir la configuración o selección.

### FR1.4 — Asistente conversacional

La experiencia de IA debe permitir una conversación de varios turnos, incorporando los turnos previos del usuario y del asistente al contexto de cada respuesta: usar los documentos seleccionados como contexto cuando los haya y permitir conversación general cuando no haya documentos seleccionados.

**Criterios de aceptación**

- Given que hay documentos seleccionados, when el usuario envía un mensaje en la conversación, then la respuesta puede utilizar esos documentos como contexto.
- Given que no hay documentos seleccionados, when el usuario envía un mensaje, then puede conversar sin que el servidor rechace la petición por falta de archivos.
- Given que un mensaje anterior aporta un dato, when el usuario hace una pregunta de seguimiento en la misma conversación, then la respuesta usa ese dato de los turnos previos y no trata la pregunta como una petición aislada.
- Given que el usuario envía mensajes sucesivos en la misma conversación, when se genera cada respuesta, then la vista mantiene el intercambio visible y permite distinguir mensajes del usuario y del asistente.

## Requisitos no funcionales

### NFR1 — Protección de credenciales

Las claves de proveedores de IA deben permanecer en el servidor y nunca aparecer en las respuestas de configuración ni en el estado serializado del navegador. La interfaz solo puede mostrar si existe una clave configurada.

**Criterio de aceptación:** las pruebas de configuración confirman que la clave no se devuelve en la respuesta HTTP y que la interfaz indica únicamente su estado.

### NFR2 — Calidad y regresión

El cambio debe conservar la suite existente y cumplir el piso de cobertura de líneas de 80 % establecido para integrar cambios en `main`; para cada unidad, los escenarios BDD se escriben antes de implementar y la prueba unitaria antes del código.

**Criterio de aceptación:** la suite pertinente queda verde, la cobertura cumple el umbral y los nuevos flujos cuentan con escenarios de aceptación y pruebas unitarias.

## Restricciones

- La aplicación Angular permanece como interfaz principal; no se reemplaza por la página legacy.
- La implementación reutiliza las rutas y servicios disponibles para explorar y cambiar la raíz, PTY y configuración/análisis IA; cualquier extensión necesaria para el chat general debe conservar las validaciones del servidor.
- Se mantienen el stack Angular/Node existente y el despliegue local del visor.
- El alcance se limita a restaurar e integrar las funciones solicitadas; no incluye persistencia de conversaciones entre reinicios ni cambios a otros flujos del visor.

## Supuestos

- La conversación usa el proveedor y modelo configurados para IA.
- Los documentos seleccionados se usan como contexto cuando existen; sin selección, se permite una conversación general. Confirmado por la respuesta a Q3.
- “Modo IA” comprende el análisis de documentos y configuración existentes, además del asistente conversacional. Confirmado por la respuesta a Q2.

## Fuera de alcance

- Redirigir la URL principal a `/legacy` o depender de `/legacy` para acceder a estas funciones.
- Cambiar la compatibilidad de directorios de proyecto que ya aplica el servidor.
- Guardar el historial conversacional entre recargas o reinicios.
- Cambiar el backend PTY, los proveedores soportados o las políticas de credenciales, salvo lo mínimo necesario para ofrecer el flujo conversacional general.

## Assumptions & Open Questions

None.

## Sources

- Initial description: [desc] “bugfix no aparece para seleccionar la carpeta, no aparece la terminal, y el modo IA”.
- Workflow-selected scope: [scope] `bugfix`.
- Respuestas de requisitos: [Q1] Mantener Angular como interfaz principal e integrar allí selector, terminal e IA; [Q2] mostrar el análisis de documentos y permitir también asistente conversacional; [Q3] usar documentos seleccionados cuando existan y permitir chat general cuando no haya ninguno.
- `aidlc/spaces/default/codekb/aidlc-viewer/business-overview.md`: evidencia de la divergencia entre la ruta por defecto, Angular y `/legacy`.
- `aidlc/spaces/default/codekb/aidlc-viewer/architecture.md`: rutas y servicios existentes de carpeta, IA y terminal.
- `aidlc/spaces/default/codekb/aidlc-viewer/code-structure.md`: organización del cliente Angular, cliente legacy y servidor.
- `aidlc/spaces/default/memory/team.md`: prácticas de BDD/TDD y cobertura de líneas.
