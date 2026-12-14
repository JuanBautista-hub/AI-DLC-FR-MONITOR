# Diseño de monitorización — U6: acciones de IA

La observabilidad de U6 es local y no añade una plataforma externa. El texto del bloque, las respuestas del proveedor, los prompts y las credenciales no se incorporan a registros. Los estados visibles de la acción son la fuente de diagnóstico para la persona usuaria. No existe monitorización operativa persistente, recolección de métricas en producción ni ruta de alertas a un equipo: la herramienta se ejecuta localmente y no tiene un entorno de producción.

## Métricas e indicadores

| Métrica | Fuente | Umbral | Importancia |
|---|---|---|---|
| Acciones de IA activas | Estado de `AiAction` en el cliente | Máximo 1 acción en streaming por instancia del asistente | Evita solicitudes simultáneas y atribuciones cruzadas de respuestas. |
| Estado terminal SSE recibido | Consumidor SSE de C4 | Cada solicitud termina en `done`, `error` o `aborted`; cierre sin terminal se presenta como error | Detecta streams incompletos sin fingir que la respuesta acabó correctamente. |
| Actualizaciones visuales durante streaming | Cola de `delta` y `requestAnimationFrame` | Máximo 1 actualización por frame | Protege la respuesta de la interfaz durante la generación progresiva. |
| Eventos de solicitudes anteriores aplicados | Verificación del identificador activo | 0 | Una respuesta tardía no debe modificar una acción nueva. |
| Contenido sensible en registros nuevos | Revisión de logs y prueba del servidor existente | 0 prompts, respuestas del proveedor, excepciones sin filtrar o credenciales | Evita exponer información del usuario o secretos al diagnosticar fallos. |

## Alertas

| Alerta | Condición | Severidad | Destino |
|---|---|---|---|
| Acción interrumpida | Error SSE, cierre prematuro o cancelación | Informativa | Estado de error accesible en la interfaz (`role="alert"`). |
| Proveedor no configurado | Falta la configuración necesaria | Informativa | Mensaje «IA no configurada» y acceso a configuración. |
| Solicitud duplicada durante streaming | Se intenta iniciar otra acción activa | Informativa | Aviso en la interfaz; no se inicia una segunda petición. |

## SLI y SLO

| Indicador de verificación en CI (no es SLI operativo) | Criterio de aceptación de prueba | Ejecución |
|---|---|---|
| Respuesta de la interfaz a una interacción durante un stream determinista | El enlace al título indicado deja visible el encabezado en menos de 3 s; deben aparecer fragmentos antes de `done` | Prueba repetible en CI: recorrido de 5 s, documento de 500 líneas y fragmentos de 256 caracteres cada 100 ms, en Chrome a 1024 px |
| Aislamiento de eventos entre acciones | 100 % de los eventos con identificador anterior se ignoran | Pruebas automatizadas en CI con respuesta tardía y reintento |
| Presentación íntegra de fallos | 100 % de los cierres sin evento terminal se marcan incompletos y conservan el texto parcial | Pruebas automatizadas en CI de error, cancelación y cierre prematuro |

Estos criterios son pruebas automatizadas de regresión, no SLI/SLO de servicio: las mediciones existen únicamente durante la ejecución de CI, no se retienen como series temporales ni generan alertas operativas. La única respuesta fuera de CI es el estado de error accesible mostrado en la interfaz local.

## Registros y trazas

No se añade registro de contenido ni trazado distribuido: el servicio permanece en el proceso local y una plataforma externa no está prevista. La interfaz muestra los estados de streaming, finalización y error; los registros del servidor mantienen categorías genéricas de error y excluyen excepciones, respuestas, texto de bloque y credenciales.
