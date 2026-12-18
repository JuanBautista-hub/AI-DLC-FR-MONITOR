# Reglas de negocio — Backend de recordatorios Pre-Construction

> Fuentes: `requirements.md`, `components.md` y `contract-summary.md`.

## Reglas

```yaml
rules:
  - id: BR1.1
    statement: Crear la configuración por defecto solo cuando no exista una válida guardada.
    category: policy
    applies_to: ReminderConfiguration
    trigger: Primera lectura de configuración del proyecto
    logic: IF no hay configuración persistida THEN inicializar database y uiMockups enabled=true, mode=optional, status=pending y sus valores constantes/default definidos.
    violation_behavior: Mantener la configuración válida existente; informar el error de almacenamiento sin reemplazarla por defaults.
    source: FR1.1, FR1.2, FR1.3
  - id: BR1.2
    statement: Aceptar únicamente los valores declarados para cada campo de configuración.
    category: validation
    applies_to: ReminderConfiguration
    trigger: Carga o actualización de configuración
    logic: IF un campo contiene valor no permitido THEN rechazar la actualización y conservar íntegra la configuración persistida.
    violation_behavior: Responder con RFC 9457 y estado HTTP 400; no normalizar silenciosamente.
    source: FR1.4, NFR4
  - id: BR1.3
    statement: Persistir configuración del proyecto fuera del árbol de artefactos AI-DLC.
    category: constraint
    applies_to: ReminderConfiguration
    trigger: Actualización de configuración o transición de recordatorio
    logic: IF hay una mutación válida THEN escribir la clave preconstruction.reminders en el almacén local existente de data/.
    violation_behavior: No escribir memory.md, aidlc-state.md, audit/ ni la carpeta de artefactos del intent.
    source: FR1.5, NFR3
  - id: BR1.4
    statement: Calcular aplicabilidad únicamente para el intent solicitado sin persistirla.
    category: calculation
    applies_to: ReminderConfiguration, DesignArtifact
    trigger: Lectura de recordatorios o artefactos con intent seleccionado
    logic: IF el recordatorio no debe mostrarse para ese intent THEN devolver not-applicable; ELSE devolver applies. El cálculo no cambia status ni enabled.
    violation_behavior: No mutar estado persistido por seleccionar otro intent.
    source: FR4.4, FR4.5
  - id: BR1.5
    statement: Pasar de pending a drafted cuando aparece el artefacto del intent seleccionado.
    category: policy
    applies_to: ReminderConfiguration, DesignArtifact
    trigger: Cambio en disco de database-schema.md o ui-mockups.md del intent seleccionado
    logic: IF status=pending AND el artefacto correspondiente existe THEN status=drafted.
    violation_behavior: Ignorar cambios en otros intents y no sobrescribir approved, skipped ni enabled=false.
    source: FR4.4
  - id: BR1.6
    statement: Revertir solo drafted a pending cuando desaparece el artefacto correspondiente del intent seleccionado.
    category: policy
    applies_to: ReminderConfiguration, DesignArtifact
    trigger: Desaparición en disco de un artefacto del intent seleccionado
    logic: IF status=drafted AND el artefacto correspondiente deja de existir THEN status=pending.
    violation_behavior: No revertir approved ni skipped; nunca reactivar enabled=false.
    source: FR4.4
  - id: BR1.7
    statement: Permitir aprobar solo un recordatorio drafted y marcar skipped solo los recordatorios pendientes aplicables.
    category: constraint
    applies_to: ReminderConfiguration
    trigger: Acción approve o continue
    logic: IF approve y status=drafted THEN status=approved; IF continue THEN status=skipped para cada recordatorio enabled y pending que aplica al intent.
    violation_behavior: Rechazar una transición inválida con problem+json y HTTP 409; una repetición ya aplicada devuelve estado actual sin efectos duplicados.
    source: FR2.3, FR3.2, FR4.4
  - id: BR1.8
    statement: Confinar la lectura de artefactos al registro y la carpeta canónica del intent.
    category: authorization
    applies_to: DesignArtifact
    trigger: Lectura de contenido de un artefacto
    logic: IF la ruta candidata no se resuelve dentro de <record>/inception/pre-construction/ THEN denegar la lectura.
    violation_behavior: No seguir enlaces simbólicos ni exponer contenido fuera del registro; devolver error RFC 9457.
    source: FR1.5, NFR3
  - id: BR1.9
    statement: Proteger las operaciones HTTP y el stream C2 con mismo origen y token de sesión del visor.
    category: authorization
    applies_to: PreConstructionRoutes
    trigger: Solicitud HTTP o conexión fetch-stream a /api/pre-construction/
    logic: IF falla la comprobación de origen o falta/es inválido x-viewer-token THEN no ejecutar ni transmitir datos.
    violation_behavior: Responder problem+json con HTTP 403 o cerrar el stream sin enviar contenido.
    source: NFR3, contract-summary.md C1, C2
  - id: BR1.10
    statement: Validar todos los campos de entrada y devolver errores HTTP RFC 9457.
    category: validation
    applies_to: PreConstructionRoutes
    trigger: Solicitud con parámetros, ruta o cuerpo inválidos
    logic: IF input es inválido THEN producir Problem con type, title, status, detail e instance; ELSE continuar la operación.
    violation_behavior: No filtrar error interno ni aceptar campos desconocidos en actualizaciones cerradas.
    source: FR1.4, NFR4
  - id: BR1.11
    statement: Generar prompts exactos por recordatorio y herramienta configurada.
    category: calculation
    applies_to: ReminderConfiguration
    trigger: Lectura de prompts
    logic: IF reminder=database THEN usar el texto exacto de FR3.4; IF uiMockups THEN seleccionar el texto exacto según tool.
    violation_behavior: No cambiar el texto, no generar artefactos y no marcar drafted por copiar un prompt.
    source: FR3.1, FR3.4
```

## Resumen de reglas

| Regla | Resultado principal | Requisitos |
|---|---|---|
| BR1.1–BR1.3 | Defaults seguros, validación y persistencia local | FR1.1–FR1.5 |
| BR1.4–BR1.7 | Aplicabilidad por intent y transiciones controladas | FR2.3, FR3.2, FR4.4–FR4.5 |
| BR1.8–BR1.10 | Rutas confinadas, autenticación y RFC 9457 | NFR3–NFR4 |
| BR1.11 | Prompts deterministas sin generar artefactos | FR3.1, FR3.4 |
