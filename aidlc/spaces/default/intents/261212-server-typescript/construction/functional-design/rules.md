# Reglas de negocio y validación del servidor

## Fuente de verdad

```yaml
rules:
  - id: BR1.1
    statement: El punto de ensamblaje HTTP selecciona un handler de dominio y no contiene la lógica de negocio de ese dominio.
    category: constraint
    applies_to: HTTP request dispatch
    trigger: Cada solicitud que llega a una ruta funcional del servidor.
    logic: IF la ruta coincide con un dominio THEN delegar al handler de ese dominio mediante su interfaz explícita.
    violation_behaviour: La ruta no se procesa como éxito; se devuelve el error HTTP aplicable.
    source: FR2.1, FR2.2, FR2.3

  - id: BR1.2
    statement: Los módulos de dominio no acceden directamente a los detalles de persistencia o filesystem.
    category: constraint
    applies_to: Domain services and handlers
    trigger: Una operación de lectura o escritura de estado o archivo.
    logic: IF un módulo requiere datos persistentes o archivos THEN invocar el servicio o adaptador correspondiente, que aplica la resolución segura de rutas y conserva la semántica actual.
    violation_behaviour: Rechazar la operación fuera de los límites permitidos y no exponer ni modificar rutas externas al workspace.
    source: FR2.2, NFR4

  - id: BR1.3
    statement: Todo guardado editable valida autorización, ruta y versión base antes de reemplazar contenido.
    category: authorization
    applies_to: WorkspaceFile save
    trigger: Solicitud de guardar un archivo editable.
    logic: IF origen/token no está autorizado OR ruta no está permitida OR baseModifiedAt no coincide con la versión vigente THEN no reemplazar el archivo; ELSE conservar la copia de seguridad prevista y completar el reemplazo atómico.
    violation_behaviour: Devolver el código de rechazo o conflicto existente con `application/problem+json`; no perder el contenido vigente ni la copia de seguridad.
    source: FR2.2, NFR3, NFR4

  - id: BR1.4
    statement: Todas las respuestas de error de la API usan el formato RFC 9457 y ninguna incluye secretos.
    category: policy
    applies_to: All HTTP API error responses
    trigger: Cualquier ruta API detecta validación inválida, falta de autorización, recurso ausente, conflicto o fallo interno.
    logic: IF la operación termina en error THEN emitir `application/problem+json`, conservar el código HTTP compatible y limitar `detail` a información segura para el cliente.
    violation_behaviour: No devolver el envelope heredado `{ error: string }`, credenciales, secretos ni mensajes internos privados.
    source: NFR3, NFR4

  - id: BR1.5
    statement: Una solicitud de análisis de IA usa solo la configuración pública necesaria y el secreto permanece en el servidor.
    category: authorization
    applies_to: AI configuration and analysis
    trigger: Lectura/actualización de configuración de IA o inicio de análisis.
    logic: IF se consulta la configuración THEN omitir credenciales; IF se inicia análisis sin configuración/credencial válida o el proveedor falla THEN finalizar como error seguro, nunca como éxito.
    violation_behaviour: Devolver problem details seguros en HTTP o el evento SSE `error`; no emitir secretos ni una terminación `done` de éxito para una operación fallida.
    source: FR2.1, NFR3, NFR4

  - id: BR1.6
    statement: Los reintentos de IA no cambian el orden ni la forma pública de los eventos de streaming existentes.
    category: policy
    applies_to: Provider retry and analysis streaming
    trigger: El proveedor devuelve un fallo clasificado como reintentable por la implementación actual.
    logic: IF el fallo es reintentable THEN aplicar el límite y la estrategia de reintento existentes y emitir el evento `retry` correspondiente; ELSE terminar el flujo con `error`.
    violation_behaviour: No reintentar indefinidamente, no ocultar fallo final y no alterar los eventos SSE `start`, `delta`, `retry`, `notice`, `usage`, `done`, `aborted` y `error`.
    source: FR2.1, NFR3

  - id: BR1.7
    statement: Las aprobaciones y eventos de actividad conservan su historial durable y su entrega en tiempo real.
    category: lifecycle
    applies_to: Approval and ActivityEvent
    trigger: Creación o resolución de una aprobación, o publicación de actividad.
    logic: IF una aprobación cambia de estado THEN persistir la decisión conforme al mecanismo actual y publicar la proyección de actividad/SSE para los suscriptores aplicables.
    violation_behaviour: No responder como operación exitosa si falla la persistencia; conservar la entrega y formato existentes cuando se publica el evento.
    source: FR2.3, NFR3

  - id: BR1.8
    statement: Las entradas PTY se procesan en orden FIFO y la salida pendiente se drena antes de detener la sesión.
    category: lifecycle
    applies_to: TerminalSession input and stop
    trigger: Envío de entrada, resize o solicitud de detención de una sesión.
    logic: IF hay datos de entrada encolados THEN procesarlos FIFO; IF se solicita stop THEN completar el drenaje de salida conforme al comportamiento actual antes de marcar la sesión stopped.
    violation_behaviour: No descartar ni reordenar silenciosamente la entrada o la salida ya producida; reportar fallos de proceso de forma explícita.
    source: FR2.3, NFR3

  - id: BR1.9
    statement: El arranque local ejecuta el artefacto compilado del servidor con CommonJS y mantiene el enlace en loopback.
    category: constraint
    applies_to: Server build and startup
    trigger: Ejecución de `npm start`.
    logic: IF la compilación TypeScript falla THEN no iniciar servidor; ELSE ejecutar la salida compilada CommonJS y escuchar en `127.0.0.1:5600`.
    violation_behaviour: Fallar el arranque con diagnóstico de compilación o de inicialización, sin informar que el servidor está listo.
    source: FR1, NFR1

  - id: BR1.10
    statement: Las pruebas Node escritas en JavaScript importan la implementación TypeScript compilada del servidor, sin cargar fuentes duplicadas.
    category: constraint
    applies_to: Node server tests
    trigger: Ejecución de `server/**/*.test.js`.
    logic: IF se ejecutan las pruebas backend THEN resolver los imports contra el artefacto CommonJS generado para servidor.
    violation_behaviour: La ejecución de pruebas falla con diagnóstico si no puede resolver el artefacto compilado; no se considera satisfecha por una copia alternativa de la lógica.
    source: FR1.1
```

## Resumen

Las reglas mantienen los límites de seguridad existentes, formalizan el acceso a filesystem y persistencia, y fijan el contrato común de errores RFC 9457. Las integraciones IA, aprobaciones, actividad y terminal mantienen sus eventos, orden, durabilidad y comportamiento observable mientras cambian sus límites internos. La compilación CommonJS y las pruebas JavaScript usan la misma salida del servidor.
