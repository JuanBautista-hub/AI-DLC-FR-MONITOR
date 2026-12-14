# Especificación de infraestructura — U6: acciones de IA

## Despliegue

| Faceta | Decisión | Justificación |
|---|---|---|
| Modelo de cómputo | Aplicación monolítica local: Angular 20 en el navegador y Express en el proceso de desarrollo existente | U6 añade `AiActionsService` y reutiliza el asistente existente; no introduce un servicio desplegable nuevo. |
| Red | Mismo origen local en `127.0.0.1:5600`; las peticiones usan el cliente y la protección de origen/token existentes | Mantiene C4 sin cambios y evita abrir puertos o crear una frontera de red nueva. |
| Almacenamiento | Sin almacenamiento nuevo; la instantánea del bloque, la respuesta parcial y el estado de la acción viven en memoria del cliente | La conversación general existente conserva su propiedad; U6 no persiste prompts ni credenciales. |
| Entornos | Desarrollo local; CI valida el cambio. No se crean entornos de staging o producción | El modelo operativo del proyecto es local y el equipo ha decidido no introducir despliegue alojado. |
| Infraestructura como código | No aplica a esta unidad | No se crean recursos de infraestructura ni se modifican C4 o el servidor existente. |
| Dimensionamiento | Sin capacidad de servidor adicional prevista; el navegador agrupa las actualizaciones SSE en un máximo de una por frame | Evita trabajo de renderizado excesivo sin añadir recursos de cómputo. |

## Servicios de infraestructura

| Servicio | Función | Configuración | Notas |
|---|---|---|---|
| Express local existente | Sirve la aplicación y conserva `POST /api/ai/analyze` (C4) | Mismo proceso y configuración actuales | Sin endpoint, dependencia ni persistencia nuevos en el servidor. |
| Proveedor de IA configurado en el servidor existente | Genera respuestas SSE | Proveedor, modelo y URL base proceden de la configuración existente; el token se conserva en su cabecera actual | U6 no envía el token a registros ni al estado de la interfaz. |
| Transporte SSE existente | Entrega `start`, `delta`, `done`, `error` y `aborted` | Una petición activa por acción; cancelar aborta el transporte | Los identificadores de petición descartan eventos tardíos y los errores dejan la respuesta parcial marcada como incompleta. |

## Recursos compartidos

No se añaden recursos compartidos. U6 consume el asistente y el endpoint C4 existentes; U5 aporta el texto de bloque como instantánea local.

## Fuentes de diseño

- `performance-design.md`: procesamiento SSE sin bloquear la interfaz y agrupación de actualizaciones por frame.
- `security-design.md`: aislamiento del texto de bloque, protección de credenciales y registro genérico de errores.
- `scalability-design.md`: restricciones de capacidad y crecimiento aplicables a U6.
- `reliability-design.md`: cancelación, cierre prematuro y recuperación de una respuesta parcial.
- `observability-design.md`: estados y señales de observabilidad del stream.
- `logical-components.md`: responsabilidad de `AiActionsService` y reutilización del asistente existente.
- `components.md`: límites de U6 y componentes existentes que consume.
- `functional-spec.md`: flujos de Preguntar IA, Resumir, acciones rápidas y ciclo de vida.
