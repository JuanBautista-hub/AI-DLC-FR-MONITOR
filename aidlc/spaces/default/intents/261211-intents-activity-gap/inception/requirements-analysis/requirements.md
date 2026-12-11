# Requisitos — Intents con pipeline de fases, visor de archivos y aprobaciones

## Análisis de la intención

La persona quiere conservar el listado de intents y ver dentro de cada intent el flujo por fases (Initialization, Ideation y las demás) con sus etapas y artefactos. Además necesita un visor de archivos moderno —pantalla completa, zoom, marcas y edición— y que Aprobaciones muestre todo lo que el servidor entrega, con avisos de eventos sin confundir SSE con el registro de auditoría.

La petición inicial fue: “Rediseña /app/intents; actualmente es una lista y es difícil de identificar”. Después precisó que en `/app/intents` solo ve Intents, Pipeline y Aprobaciones, que no recibe eventos y que Actividad no se ve; en `http://127.0.0.1:5600` sí observa la experiencia completa.

## Requisitos funcionales

### FR1 — Fases del pipeline dentro de Intents

El sistema SHALL conservar el listado de intents y mostrar el pipeline por fases dentro del detalle del intent en `/app/intents`.

- **FR1.1** `/app/intents` SHALL conservar el listado actual y su identificación por nombre, estado y progreso disponible.
- **FR1.2** El detalle del intent seleccionado SHALL mostrar las fases y etapas (Initialization, Ideation, Inception, Construction y Operation) con su estado y progreso.
- **FR1.3** La vista SHALL seleccionar inicialmente el intent activo (o el primero disponible) y permitir seleccionar otro intent sin perder el contexto.
- **FR1.4** La selección de una fase o etapa SHALL mostrar sus artefactos y documentos asociados dentro de la vista de Intents.

**Criterios de aceptación (BDD)**

- Given un workspace con intents, When la persona abre `/app/intents`, Then ve el listado y las fases del intent activo junto a sus etapas y estados.
- Given la persona selecciona otro intent, When se actualiza el detalle, Then las fases y etapas corresponden al intent elegido.
- Given la persona selecciona una etapa, When abre su sección de artefactos y un archivo, Then el visor ocupa el panel de artefactos y permite volver a la lista.

### FR2 — Acceso a las secciones implementadas

El sistema SHALL permitir navegar desde la navegación Angular a Intents, Aprobaciones y Actividad.

- **FR2.1** Las entradas de Aprobaciones y Actividad SHALL ser enlaces navegables y no controles deshabilitados.
- **FR2.2** El enlace activo SHALL reflejar la ruta seleccionada y conservar el indicador accesible de página actual.
- **FR2.3** Cada aprobación pendiente SHALL mostrar todas sus opciones y todos sus documentos asociados; el documento elegido SHALL abrirse en el panel de visor contiguo sin desplazar fuera de vista la lista.

**Criterios de aceptación (BDD)**

- Given la aplicación Angular abierta, When la persona usa la navegación, Then puede abrir Intents, Aprobaciones y Actividad sin escribir manualmente las rutas.
- Given una ruta de esas secciones está activa, When se renderiza la navegación, Then la sección correspondiente se identifica como actual.
- Given una aprobación pendiente tiene varias opciones y documentos asociados, When se muestra en Aprobaciones, Then aparecen todas las opciones y todos los documentos como elementos seleccionables.
- Given la persona abre uno de esos documentos, When el visor aparece, Then permanece contiguo a la lista y permite volver a Aprobaciones sin perder la lista.

### FR3 — Entrada unificada a Angular

El sistema SHALL servir la aplicación Angular también en `http://127.0.0.1:5600/`, de modo que la raíz y `/app/intents` den acceso a la misma experiencia de observabilidad.

**Criterios de aceptación (BDD)**

- Given el servidor local está disponible, When la persona abre `/`, Then se carga la aplicación Angular y su página de Intents.
- Given la persona abre `/app/intents`, When la aplicación termina de cargar, Then se presenta la misma experiencia de Intents que desde `/`.

### FR4 — Avisos de eventos y actividad consultable

El sistema SHALL avisar de eventos notables recibidos mientras la persona usa Intents y SHALL mostrar el registro de actividad actualizado al abrir Actividad.

- **FR4.1** Mientras `/app/intents` está abierto, los eventos SSE notables SHALL producir un toast con su mensaje y nivel correspondiente.
- **FR4.2** La sección Actividad SHALL obtener el feed actualizado del registro de auditoría al abrirse; SHALL mantener la actualización basada en eventos SSE según los contratos existentes.
- **FR4.3** Los mensajes SSE que solo ordenan sincronizar o refrescar datos y no representan una actividad legible SHALL actualizar los datos necesarios sin generar una entrada/toast vacío.

**Criterios de aceptación (BDD)**

- Given Intents está abierto y llega una notificación o un evento notable por SSE, When la aplicación lo procesa, Then muestra un toast con el mensaje y nivel adecuados sin recargar la página completa.
- Given ocurrió actividad desde la última consulta, When la persona navega a Actividad, Then ve los eventos presentes en el registro de auditoría actualizado.
- Given llega un evento de sincronización sin contenido de actividad legible, When la aplicación lo procesa, Then no muestra un toast ni una fila vacía.
- Given la conexión SSE se interrumpe temporalmente, When el navegador recupera la conexión, Then la aplicación continúa recibiendo eventos sin requerir una recarga manual completa.

### FR5 — Visor de archivos

El sistema SHALL presentar los documentos en un visor con barra superior única de acciones agrupadas, y SHALL permitir editar y guardar los documentos que el servidor declara editables.

- **FR5.1** La barra superior SHALL reunir en un solo lugar las acciones de edición, visualización y archivo, diferenciadas por grupo y con iconos.
- **FR5.2** El visor SHALL permitir pantalla completa y zoom (aumentar, reducir y restablecer).
- **FR5.3** El visor SHALL permitir marcar y desmarcar el documento, conservando la marca entre sesiones del navegador.
- **FR5.4** El visor SHALL permitir editar y guardar los documentos editables usando el token del servidor y la versión leída; ante un conflicto de versión SHALL conservar el borrador y avisar.
- **FR5.5** El borrador sin guardar SHALL conservarse por documento aunque el visor se cierre o cambie de etapa o intent; un guardado en curso SHALL completarse aunque el visor se cierre.

**Criterios de aceptación (BDD)**

- Given un documento abierto, When la persona usa la barra superior, Then encuentra agrupadas las acciones de edición, visualización y archivo.
- Given un documento abierto, When la persona amplía o ajusta el zoom, Then el documento cambia de tamaño y puede restablecerse.
- Given un documento editable, When la persona edita y guarda, Then el archivo cambia en disco y el visor muestra el contenido nuevo.
- Given un borrador sin guardar, When el visor se cierra o cambia el contexto, Then el borrador se conserva y al reabrir el documento se recupera con un aviso.
- Given un guardado en curso, When el visor se cierra, Then el guardado termina y el borrador se descarta.

## Requisitos no funcionales
No se añadieron NFR: la solicitud y las respuestas no especifican objetivos cuantificables de rendimiento, disponibilidad o escala. La interfaz existente debe conservar el comportamiento local y Angular.

## Restricciones

- El producto se ejecuta localmente en `127.0.0.1:5600` mediante el servidor Node existente.
- La experiencia de observabilidad es Angular; el backend actual separa la página estática raíz, la SPA `/app`, el feed de auditoría `/api/activity` y los eventos de servidor `/api/events`.
- Las respuestas de error de API siguen el contrato de errores RFC 9457 ya acordado por el equipo.

## Supuestos

- El listado de Intents existente conserva su presentación y sus datos; el pipeline por fases/etapas se muestra dentro del detalle de cada intent.
- “Eventos” en esta solicitud incluye las notificaciones/eventos SSE que el backend envía; el feed persistente de Actividad continúa basado en auditoría.
- La entrada `/` debe llegar a la experiencia Angular, de acuerdo con la respuesta Q2.

## Fuera de alcance

- Rediseñar el listado de intents con tarjetas, fechas u otros metadatos nuevos; la persona aclaró que el listado actual está bien.
- Mantener una pestaña de navegación Pipeline: el pipeline se muestra dentro de Intents.
- Reemplazar el registro de auditoría como fuente persistente de Actividad.

## Fuentes

- [desc] Initial description: “Rediseña /app/intents; actualmente es una lista y es difícil de identificar”.
- [Q5] Contexto adicional de la persona: “PRIMERO REVISA PORQUE SOLO TIENE INTENST , PIPELINE, APROBACIONES NO RECIBE EVENTOS Y ACTIIVIDAD NO SE VE AL MENOS EN http://127.0.0.1:5600/app/intents EN http://127.0.0.1:5600 SI SE VE COMPLETO”.
- [scope] Workflow-selected scope: bugfix.
- [Q1] Respuesta A: tarjetas con nombre, descripción corta, estado y fechas.
- [Q2] Respuesta A: habilitar Actividad y Aprobaciones en la navegación y hacer que `/` abra Angular.
- [Q3] Respuesta C: mostrar toast y actualizar el feed de Actividad al navegar a esa sección.
- [Q4] Respuesta D: mostrar ambas fechas solo cuando estén disponibles y omitir los campos faltantes.
- [Q6] Corrección posterior de la persona que sustituye Q1/Q4: “eSTAS HACIENDO MAL LOS INTENTS ESTBAN BIEN LO QUE IBAS A MOVER ES EL PIPELINE DE INITIALIZATION, IDEATION ETC..”. El listado de intents se conserva; esta indicación quedó sustituida por [Q7] y [Q8].
- [Q7] Corrección final del destino: “EL DETALLE DE LOS FASES DEBERIAN ESTAR EN LOS INTENTS”.
- [Q8] Corrección final de navegación: “EL MENU PIPELINE NO SERIA NECESARIO”.
- [Q9] Brecha de paridad de aprobaciones indicada con capturas: “el legado tiene [Image 1] el de angular solo muestra 1 [Image 2]”; Angular debe mostrar todas las opciones/documentos que el servidor ya entrega.
- [Q10] Solicitud del visor: “EL VISOR DE ARCHIVOS DEBE PODER MOSTRARSE EN PANALLA COMPLETA Y PODER EDITAR EL ARCHIVO DESDE AHI COMO SE HACE EN EL LEGADO PERO MEJORADO”.
- [Q11] Solicitud de la barra de acciones: “LOS BOTONES DEBEN ESTAR EN UN SOLO LUGAR, Y DIFERENCIARLO POR COLORES O GRUPOS PONLO EN LA PARTE SUPERIOR Y AGREGALE UNA OPCION PARA HACER ZOOM, MARCAR EL ARCHIVO” y “USA ICONOS DE FONT AWESOME”.
- [Q12] Solicitud de ubicación del visor: “AL ABRIR EL VISOR DE ARCHIVOS QUE SE ABRA EN Artefactos de la etapa … Y OCUPE EL 70%”.
- [Q13] Solicitud de cierre contextual: “AL SELECCIONAR OTRO INTENT QUE SE CIERRE O PONGA UN ALERT …” y “TAMBIEN DEBE FUNCIONAR CON LOS DETALLES DE INITIALIZATION ETC…”.
- Reverse Engineering: `aidlc/spaces/default/intents/261211-intents-activity-gap/inception/reverse-engineering/developer-scan.md`; CodeKB `business-overview.md`, `architecture.md` y `code-structure.md`.
- Evidencia del código inspeccionado: `src/app/app-shell/app-shell.component.ts`, `src/app/app.routes.ts`, `src/app/intents/models/intent-view.models.ts`, `src/app/activity/activity-view/activity-view.component.ts`, `src/app/activity/models/activity-view.models.ts`, `src/app/activity/services/activity-data.service.ts`, `server/routes.js`, `server/files.js`, `server/store.js`.

## Supuestos y preguntas abiertas

- No quedan decisiones funcionales abiertas tras las correcciones Q7–Q13: conservar la lista, mostrar el pipeline dentro de Intents, ocultar la pestaña Pipeline, presentar todos los documentos/opciones de cada aprobación y dotar al visor de pantalla completa, zoom, marcas y edición con conservación de borradores.
