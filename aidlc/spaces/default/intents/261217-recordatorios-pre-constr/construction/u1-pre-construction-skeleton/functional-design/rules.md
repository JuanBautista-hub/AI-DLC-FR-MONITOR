# Business Rules — u1-pre-construction-skeleton

> Fuentes: `requirements.md`, `unit-of-work.md`, `contract-summary.md`, `components.md` y respuestas de `functional-design-questions.md`.

```yaml
rules:
  - id: BR1.1
    statement: "Si la configuración no existe o le faltan claves o contiene valores no permitidos, se fusiona campo a campo con los valores por defecto y se descartan los valores inválidos sin romper la lectura."
    category: policy
    applies_to: ReminderConfiguration
    trigger: "Carga de configuración (GET /reminders o evaluación del banner)."
    logic: "IF configuración ausente o campo ausente/inválido THEN usar el valor por defecto de ese campo y conservar los campos válidos; la siguiente escritura sanciona la configuración corregida."
    violation_behavior: "Nunca falla la lectura por un campo inválido; se usa el default de ese campo."
    source: FR1.3
  - id: BR1.2
    statement: "La validación de database acepta enabled booleano, mode optional, artifact database-schema.md, format mermaid-er y status en el conjunto permitido; un valor inválido en una actualización devuelve 400."
    category: validation
    applies_to: DatabaseReminder
    trigger: "PUT /reminders o validación de la configuración cargada."
    logic: "IF algún campo no cumple el tipo o el conjunto permitido THEN rechazar con 400 (RFC 9457) en la API o usar el default al cargar."
    violation_behavior: "Error 400 application/problem+json; no se altera la configuración almacenada."
    source: FR1.1
  - id: BR1.3
    statement: "La validación de uiMockups acepta enabled booleano, mode optional, tool en penpot|figma|html-prototype|excalidraw, artifact ui-mockups.md, externalUrl vacío o URL http/https válida y status en el conjunto permitido; un valor inválido devuelve 400."
    category: validation
    applies_to: UiMockupsReminder
    trigger: "PUT /reminders o validación de la configuración cargada."
    logic: "IF algún campo no cumple el tipo, el conjunto permitido o externalUrl no es vacío ni http/https válida THEN rechazar con 400 (RFC 9457) en la API o usar el default al cargar."
    violation_behavior: "Error 400 application/problem+json; no se altera la configuración almacenada."
    source: FR1.2
  - id: BR1.4
    statement: "La configuración se persiste una sola vez por proyecto bajo la clave preconstruction.reminders en el almacén local del visor, sin editar archivos de solo lectura del intent."
    category: constraint
    applies_to: ReminderConfiguration
    trigger: "Lectura o escritura de configuración."
    logic: "IF se guarda la configuración THEN escribir solo en data/viewer.db o data/viewer.json bajo preconstruction.reminders; nunca en memory.md, aidlc-state.md ni audit/."
    violation_behavior: "Se rechaza la operación sin modificar archivos del intent."
    source: FR1.5
  - id: BR1.5
    statement: "PUT /reminders aplica una actualización parcial: los campos y recordatorios omitidos conservan su valor almacenado; status no se acepta y enviarlo devuelve 400."
    category: validation
    applies_to: ReminderConfiguration
    trigger: "PUT /reminders con ReminderConfigurationUpdate."
    logic: "IF el cuerpo incluye status o una propiedad no permitida THEN 400; ELSE fusionar solo los campos presentes sobre la configuración actual y devolver RemindersState del intent."
    violation_behavior: "Error 400 RFC 9457; la configuración almacenada queda intacta."
    source: FR1.4
  - id: BR2.1
    statement: "Cuando el intent seleccionado tiene el artefacto de un recordatorio con enabled true y status pending, el status pasa a drafted; la detección solo se evalúa cuando cambian los artefactos del intent seleccionado en disco."
    category: policy
    applies_to: DatabaseReminder, UiMockupsReminder
    trigger: "Cambio en disco de database-schema.md o ui-mockups.md del intent seleccionado."
    logic: "IF recordatorio.enabled = true AND recordatorio.status = pending AND existe el artefacto en el intent seleccionado THEN status := drafted."
    violation_behavior: "Si no se cumple la condición, no hay cambio de estado."
    source: FR4.4
  - id: BR2.2
    statement: "Si desaparece el artefacto del intent seleccionado y el status es drafted, el status vuelve a pending; nunca se modifican approved, skipped ni enabled false, y cambiar de intent no altera el estado persistido."
    category: policy
    applies_to: DatabaseReminder, UiMockupsReminder
    trigger: "Desaparición del artefacto en el intent seleccionado."
    logic: "IF recordatorio.status = drafted AND deja de existir el artefacto en el intent seleccionado THEN status := pending; ELSE no cambiar status."
    violation_behavior: "Ningún otro estado se ve afectado."
    source: FR4.4
  - id: BR2.3
    statement: "La acción Continuar a Construction marca skipped los recordatorios aplicables con status pending o drafted del intent seleccionado; es idempotente y no bloquea la transición."
    category: policy
    applies_to: ReminderConfiguration
    trigger: "POST /reminders/continue con el intent seleccionado."
    logic: "IF el intent existe THEN para cada recordatorio aplicable con status pending o drafted: status := skipped; devolver 200 con RemindersState; si ya no hay pendientes/drafted aplicables devolver 200 con el estado actual. IF el intent no existe THEN 404."
    violation_behavior: "Error 404 si el intent no existe; un fallo de almacén devuelve 500."
    source: FR3.2
  - id: BR2.4
    statement: "La acción No volver a recordar en este intent pone enabled false en el recordatorio indicado sin modificar su status, cualquiera que sea el status actual; es idempotente."
    category: policy
    applies_to: DatabaseReminder, UiMockupsReminder
    trigger: "POST /reminders/{reminder}/disable."
    logic: "IF reminder es database o uiMockups THEN enabled := false, conservar status y devolver 200 con RemindersState; repetir devuelve 200 sin efectos adicionales."
    violation_behavior: "400 si reminder no es válido; 404 si la clave no existe; 500 si falla la persistencia."
    source: FR3.3
  - id: BR2.5
    statement: "La acción de aprobar solo pasa un recordatorio de drafted a approved para el intent seleccionado; si ya está approved devuelve 200 sin cambios y si está pending o skipped devuelve 409."
    category: policy
    applies_to: DatabaseReminder, UiMockupsReminder
    trigger: "POST /reminders/{reminder}/approve con el intent seleccionado."
    logic: "IF intent o reminder no existen THEN 404; IF status = drafted THEN status := approved y 200; IF status = approved THEN 200 sin cambios; IF status en pending|skipped THEN 409."
    violation_behavior: "Error 404 o 409 RFC 9457 según corresponda."
    source: FR4.4
  - id: BR2.6
    statement: "Un recordatorio no aplica al intent seleccionado cuando enabled es false, status es skipped, o status es approved sin artefacto en ese intent; un recordatorio pending sin artefacto sí aplica."
    category: policy
    applies_to: ReminderApplicability
    trigger: "Cálculo de aplicabilidad al leer recordatorios o evaluar el banner."
    logic: "IF enabled = false OR status = skipped OR (status = approved AND NOT existe artefacto en el intent seleccionado) THEN not-applicable; ELSE applies."
    violation_behavior: "La aplicabilidad es derivada y no modifica el estado persistido."
    source: FR4.5
  - id: BR2.7
    statement: "El banner solo se muestra si existe al menos un recordatorio aplicable con enabled true y status pending; en otro caso la transición ocurre limpia sin avisos."
    category: policy
    applies_to: ReminderConfiguration
    trigger: "Intento o detección de transición del intent seleccionado a Construction."
    logic: "IF existe recordatorio con enabled = true AND status = pending AND aplicabilidad = applies THEN mostrar banner; ELSE no mostrar avisos."
    violation_behavior: "La ausencia de avisos no altera el estado ni bloquea la transición."
    source: FR2.5
  - id: BR3.1
    statement: "Los prompts autogenerados usan los textos exactos por recordatorio y herramienta: database fijo; uiMockups con penpot o figma sustituyendo [tool], con html-prototype su texto propio y con excalidraw el texto de Penpot/Figma con Excalidraw."
    category: calculation
    applies_to: PromptSet
    trigger: "Generación de prompts al leer recordatorios."
    logic: "IF recordatorio = database THEN texto de database; IF recordatorio = uiMockups THEN seleccionar el texto según tool (penpot, figma, html-prototype, excalidraw)."
    violation_behavior: "Siempre se devuelve un prompt no vacío para cada recordatorio."
    source: FR3.4
  - id: BR3.2
    statement: "Copiar prompt para la IA copia el prompt del recordatorio al portapapeles, muestra confirmación y mantiene status pending."
    category: policy
    applies_to: PreConstructionRemindersService, PreConstructionBanner
    trigger: "Clic en Copiar prompt para la IA."
    logic: "IF el prompt está disponible THEN copiar al portapapeles, mostrar confirmación y no cambiar status."
    violation_behavior: "Si el portapapeles falla, mostrar error no intrusivo sin cambiar estado."
    source: FR3.1
  - id: BR3.3
    statement: "Continuar a Construction permite avanzar de inmediato sin bloquear la transición y marca skipped los recordatorios aplicables pending o drafted."
    category: policy
    applies_to: PreConstructionBanner, PreConstructionRemindersService
    trigger: "Clic en Continuar a Construction."
    logic: "IF el usuario pulsa Continuar a Construction THEN invocar la acción continue para el intent seleccionado, actualizar el estado y nunca impedir la navegación/avance."
    violation_behavior: "Si la API falla, mostrar error no intrusivo y permitir reintentar o continuar sin bloqueo."
    source: FR2.4
  - id: BR3.4
    statement: "No volver a recordar en este intent pide confirmación indicando que desactiva los recordatorios para todo el proyecto y, si se confirma, envía la acción disable del recordatorio."
    category: policy
    applies_to: PreConstructionBanner
    trigger: "Clic en No volver a recordar en este intent."
    logic: "IF el usuario confirma THEN invocar disable del recordatorio; IF cancela THEN no cambiar nada."
    violation_behavior: "Sin confirmación no se desactiva ningún recordatorio."
    source: FR3.3
  - id: BR3.5
    statement: "Al cambiar el intent seleccionado a Construction se muestra un banner ligero o popover no intrusivo con la etiqueta Opcional / Sugerido; si ambos recordatorios aplican y están pending, un único banner los agrupa con acciones individuales de copiar prompt y una acción común Continuar a Construction."
    category: policy
    applies_to: PreConstructionBanner
    trigger: "Cambio del estado del intent seleccionado a Construction anunciado por el estado/SSE existente del visor."
    logic: "IF el intent cambia a Construction y BR2.7 indica mostrar THEN renderizar un banner agrupando los recordatorios aplicables con etiqueta Opcional / Sugerido, acciones individuales de copiar prompt y la acción común Continuar a Construction."
    violation_behavior: "El banner nunca bloquea la navegación ni el avance."
    source: FR2.1
  - id: BR4.1
    statement: "El stream SSE nuevo emite snapshot inicial de reminders y artifacts al conectar y eventos reminders/artifacts ante cambios, usando el intent de la suscripción; sin replay y con Last-Event-ID ignorado; autenticación solo por mismo origen."
    category: policy
    applies_to: PreConstructionRoutes, PreConstructionRemindersService
    trigger: "GET /api/pre-construction/events?intent=<slug> y cambios de configuración/artefactos."
    logic: "IF se conecta U2 con intent válido THEN enviar snapshot inicial (reminders, artifacts) y después eventos reminders/artifacts de C2; validar solo mismo origen."
    violation_behavior: "Si falta intent devolver 400; si el origen no es válido rechazar la conexión."
    source: FR2.1
  - id: BR4.2
    statement: "La API HTTP devuelve errores RFC 9457 y la UI usa timeout de cliente de 5 s; ante fallo muestra error no intrusivo con reintentar/recargar, conserva el último estado válido y nunca bloquea la transición."
    category: policy
    applies_to: PreConstructionRoutes, PreConstructionRemindersService, PreConstructionBanner
    trigger: "Cualquier llamada HTTP de configuración, acciones o artefactos."
    logic: "IF la llamada supera 5 s o devuelve error THEN mostrar error no intrusivo con opción de reintentar/recargar y conservar el último estado válido; no bloquear la transición."
    violation_behavior: "Ningún error de red o de API bloquea la interfaz ni la transición a Construction."
    source: FR1.4
  - id: BR4.3
    statement: "La lectura de artefactos se confina a <record>/inception/pre-construction/ del intent seleccionado y el dominio nunca modifica memory.md, aidlc-state.md ni audit/."
    category: authorization
    applies_to: PreConstructionDesign, PreConstructionReminders
    trigger: "Lectura de artefactos o escritura de configuración."
    logic: "IF la ruta solicitada sale de la carpeta canónica o es un symlink THEN rechazar; las escrituras solo van al almacén local del visor."
    violation_behavior: "Rechazo con 400/403 según corresponda sin tocar archivos del intent."
    source: FR1.5
```

## Resumen de reglas

| ID | Categoría | Regla (resumen) | Fuente |
|---|---|---|---|
| BR1.1 | policy | Fusión con defaults y descarte de valores inválidos al cargar | FR1.3 |
| BR1.2 | validation | Validación de campos de `database` | FR1.1 |
| BR1.3 | validation | Validación de campos de `uiMockups` y `externalUrl` | FR1.2 |
| BR1.4 | constraint | Persistencia por proyecto en `preconstruction.reminders` sin tocar archivos de solo lectura | FR1.5 |
| BR1.5 | validation | `PUT /reminders` parcial, sin `status` | FR1.4 |
| BR2.1 | policy | `pending` → `drafted` al detectar artefacto en el intent seleccionado | FR4.4 |
| BR2.2 | policy | `drafted` → `pending` si desaparece el artefacto; nunca toca `approved`/`skipped`/`enabled: false` | FR4.4 |
| BR2.3 | policy | Continuar a Construction marca `skipped` los aplicables `pending`/`drafted` | FR3.2 |
| BR2.4 | policy | No volver a recordar pone `enabled: false` sin cambiar `status` | FR3.3 |
| BR2.5 | policy | Aprobar solo `drafted` → `approved`; idempotente si ya `approved`; `409` en `pending`/`skipped` | FR4.4 |
| BR2.6 | policy | Condición de aplicabilidad por intent (incluye «No aplica») | FR4.5 |
| BR2.7 | policy | Banner solo si hay recordatorio aplicable `enabled: true` y `pending` | FR2.5 |
| BR3.1 | calculation | Prompts exactos por recordatorio y herramienta | FR3.4 |
| BR3.2 | policy | Copiar prompt mantiene `pending` y confirma | FR3.1 |
| BR3.3 | policy | Continuar a Construction nunca bloquea el avance | FR2.4 |
| BR3.4 | policy | Confirmación de «No volver a recordar» a nivel de proyecto | FR3.3 |
| BR3.5 | policy | Banner en la transición a Construction con etiqueta y agrupación | FR2.1 |
| BR4.1 | policy | SSE nuevo: snapshot inicial, eventos `reminders`/`artifacts`, mismo origen | FR2.1 |
| BR4.2 | policy | Errores RFC 9457, timeout 5 s, UI no bloqueante con último estado válido | FR1.4 |
| BR4.3 | authorization | Confinamiento de lecturas y protección de archivos de solo lectura | FR1.5 |
