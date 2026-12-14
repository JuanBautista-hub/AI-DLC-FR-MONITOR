# Diseño de seguridad — U7: panel de herramientas

## Alcance y fuentes

Fuentes: `security-requirements.md`, `performance-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md` (C2/C2b/C3/C4/C5). U7 no crea endpoints, permisos, almacenamiento ni dependencias externas.

## Controles

| ID | Control de diseño | Límite de responsabilidad |
|---|---|---|
| NFR2.1 | Los datos de metadatos, rutas, estados y texto precargado cruzan al template como valores; se usa el escape de interpolación del framework y no se inserta HTML dinámico. | El renderizador Markdown existente mantiene su propia sanitización según FR5.2. |
| NFR2.2 | Los destinos se seleccionan de resultados de los servicios existentes; el panel no admite una ruta de destino escrita libremente. U4 conserva el confinamiento de ruta/revisión en C2/C2b y el servidor sigue siendo autoridad de validación. | La selección en UI no sustituye controles de servidor. |
| NFR2.3 | Se reutiliza el cliente autenticado/origin-aware existente; el token permanece en el mecanismo de transporte y nunca se concatena a URL, mensaje visible o log. | U7 no recibe ni almacena el secreto como estado propio. |
| NFR2.4 | Las respuestas problem+json se presentan como texto seguro. Un fallo conserva el artefacto y borrador, y ofrece reintento cuando la operación es recuperable; errores definitivos no se reintentan en bucle. | U4 mantiene interpretación de errores y lectura de historial. |
| NFR3.1 | El panel, selector y confirmación forman una región de interfaz identificable y navegable por teclado. La confirmación recibe foco al abrir y lo devuelve al cerrar. | No se cambia la estructura de landmarks globales del workspace. |
| NFR3.2 | Estados asíncronos se anuncian en una región de estado no intrusiva; cada acción tiene nombre contextual y el diseño conserva contraste mínimo 4.5:1. | La verificación de tema/contraste comparte el sistema visual ya existente. |
| NFR6.1 | El modelo de presentación diferencia loading, empty, partial, error y éxito por fuente. La rama se considera conocida solo si el campo superior C2 existe; su `null` es confirmación sin repositorio, no error. | El panel no agrega métricas remotas ni almacena payloads. |

## Amenazas y mitigaciones

- **XSS por metadatos/textos:** tratar como texto; no interpolar HTML proporcionado por nombres de archivo, rama o respuestas.
- **Confusión de ruta/revisión:** mostrar ruta y versión de ambos lados antes de confirmar; U4 y backend validan path/revision y los mantienen bajo `aidlc/`.
- **Fuga de credenciales:** usar exclusivamente clientes existentes; no reflejar token en UI ni registrar datos de autenticación.
- **Respuesta fuera de contexto:** cada resultado se aplica solo si coincide con la identidad de consulta vigente; una respuesta obsoleta no cambia selección ni vista.
- **Pérdida de trabajo:** fallos del panel no limpian el borrador propiedad de U3.

No se introduce telemetría, cifrado local ni control de acceso nuevo; el modelo es local y de un solo usuario según el alcance establecido.
