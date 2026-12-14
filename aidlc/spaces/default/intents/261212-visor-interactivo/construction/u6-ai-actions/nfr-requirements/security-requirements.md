# Seguridad, accesibilidad y fallos — U6

Fuentes: `functional-spec.md`, `requirements.md` y `contract-summary.md` C4/C5. Las reglas de interacción están en `functional-spec.md`; no hay un `rules.md` separado para esta unidad UI.

| ID | Requisito | Verificación |
|---|---|---|
| NFR2.1 | Una acción de bloque envía exclusivamente su instantánea en `prompt`, con `paths` e `history` vacíos. Mantener autenticación y same-origin de C4, no registrar texto ni credenciales; renderizar respuesta y errores como datos inertes. | Con historial y documentos seleccionados previamente, observar el cuerpo real simulado; verificar además que HTML de prueba no crea elementos ejecutables. |
| NFR3.1 | Abrir, escribir, enviar, cancelar y cerrar son operables por teclado con foco visible y contraste 4,5:1; anunciar estados de streaming, error, cancelación y falta de configuración sin perder las regiones existentes. | Pruebas de componentes con teclado, foco, roles y contraste a 1024 px. |
| NFR6.1 | `done` completa; error, `aborted`, cierre prematuro o cancelación informan fallo y conservan texto parcial marcado incompleto. Los eventos tardíos no cambian otra acción; reintentar crea una solicitud independiente. | Simular SSE fragmentado, errores HTTP, desconexión, cancelación y eventos tardíos. Comprobar que el borrador y el documento permanecen disponibles. |
