# Requisitos de seguridad — U7: panel de herramientas

## Alcance y fuentes

Fuentes: `functional-spec.md`, `requirements.md` (NFR2, NFR3, NFR6) y `contract-summary.md` (C2/C2b/C3/C4/C5). U7 es UI local: reutiliza clientes existentes, no introduce endpoints ni cambia autenticación o autorización.

## Requisitos

| ID | Requisito verificable | Verificación |
|---|---|---|
| NFR2.1 | Los nombres de intent, etapa, unidad, rama y archivo provenientes del workspace se renderizan como texto; nunca se interpretan como HTML. | Probar valores con etiquetas HTML/script y comprobar que se muestran inertes en tarjeta, listas, errores y confirmación. |
| NFR2.2 | La comparación solo puede solicitar artefactos y revisiones devueltos por los endpoints existentes para el intent activo. La UI no construye una ruta de destino a partir de texto libre ni elude el confinamiento a `aidlc/` de C2/C2b. | Probar que solo selecciones recibidas de C2/C3 llegan a U4; las rutas fuera del intent activo no se ofrecen. La validación definitiva de ruta continúa en el backend propietario. |
| NFR2.3 | La UI reutiliza el mecanismo de origen confiable/token que ya usan los clientes para C2/C2b/C3/C4; no expone el token en texto, URL visible, mensajes o logs. | Inspeccionar solicitudes y errores; confirmar que el token solo se transmite por el mecanismo previsto por el cliente y no aparece en texto presentado. |
| NFR2.4 | Un error de historial o lectura no causa la pérdida de contenido abierto ni modifica borradores. Los errores se presentan mediante el tratamiento existente para RFC 9457 cuando aplique. | Simular respuestas 400/404/500 y verificar estado, contenido y borradores conservados. |
| NFR3.1 | El selector, la confirmación y las acciones del panel son utilizables por teclado y presentan foco visible; al cerrar la confirmación, el foco vuelve al control que la abrió. | Recorrido manual completo con teclado y comprobación de foco en cada transición. |
| NFR3.2 | Los controles tienen nombre accesible, los estados asíncronos se anuncian sin robar el foco y el texto mantiene contraste mínimo 4.5:1. | Inspección con lector de pantalla y comprobación de contraste en temas soportados. |
| NFR6.1 | Carga, vacío, rama confirmada `null`, dato parcial, error y solicitud IA ocupada se comunican como estados distinguibles; nunca se colapsa un error o dato ausente en `null`. | Pruebas de componente para cada estado y verificación de texto/semántica accesible. |

## Límites

- No se añade un modelo de permisos; el backend conserva sus validaciones y controles existentes.
- No se adjunta contenido del artefacto a las consultas rápidas. La persona revisa y envía el texto precargado.
- No se guardan prompts, selecciones de comparación ni datos de historial en almacenamiento persistente del navegador.
- U7 no emite tokens ni contenido sensible a telemetría; no se agrega una nueva superficie de logging.
