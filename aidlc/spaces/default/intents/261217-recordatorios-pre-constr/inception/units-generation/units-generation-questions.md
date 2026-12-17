# Preguntas de generación de unidades

## Q1. [Arquitecto] ¿Qué estrategia de límites de unidades prefieres?

¿Cómo agrupar los 7 componentes del diseño de dominio en unidades de trabajo?

- A. Tres unidades por capacidad: backend de recordatorios y artefactos (`PreConstructionReminders`, `PreConstructionDesign`, `PreConstructionRoutes`, kind `service`), servicio Angular y banner (`PreConstructionRemindersService`, `PreConstructionBanner`, kind `ui`) y vista de Diseño con renderer Mermaid (`DesignView`, `MermaidRenderer`, kind `ui`).
- B. Cuatro unidades: dominio backend (`PreConstructionReminders`, `PreConstructionDesign`), rutas HTTP (`PreConstructionRoutes`), servicio Angular (`PreConstructionRemindersService`) y componentes UI (`PreConstructionBanner`, `DesignView`, `MermaidRenderer`).
- C. Dos unidades: backend completo (`PreConstructionReminders`, `PreConstructionDesign`, `PreConstructionRoutes`) y frontend Angular completo (`PreConstructionRemindersService`, `PreConstructionBanner`, `DesignView`, `MermaidRenderer`).
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q2. [Arquitecto] ¿Qué granularidad prefieres para las unidades?

¿Unidades más gruesas (menos unidades, más trabajo por unidad) o más finas (más unidades, cambios más pequeños)?

- A. Tres unidades medianas (una por capacidad: backend, banner, vista de Diseño), suficientemente pequeñas para probar y revisar por separado.
- B. Cuatro o más unidades finas (separar dominio, rutas, servicio y UI), más paralelizables pero con más integración.
- C. Dos unidades gruesas (backend y frontend), mínima coordinación pero cambios grandes.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q3. [Arquitecto] ¿Cómo prefieres gestionar las dependencias y el paralelismo entre unidades?

¿Qué topología de dependencias refleja mejor el trabajo?

- A. DAG estricto por dependencia real: backend → servicio/banner → vista de Diseño; sin dependencias innecesarias entre unidades.
- B. Permitir que banner y vista de Diseño avancen en paralelo compartiendo solo el contrato HTTP del backend, aunque el servicio Angular se duplique o se adelante en cada una.
- C. Todo en secuencia estricta, una unidad cada vez, sin paralelismo.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q4. [Arquitecto] ¿Cómo se integran las unidades entre sí?

¿Qué mecanismo de integración debe usarse entre el backend y la UI Angular?

- A. API HTTP JSON síncrona del servidor Express (rutas `/api/pre-construction/...`) consumida por el servicio Angular, con errores RFC 9457; el estado del intent llega por el SSE y los servicios existentes del visor.
- B. Eventos SSE nuevos dedicados solo a recordatorios de Pre-Construction.
- C. Acceso directo de la UI al almacén local o a los archivos del árbol `aidlc/` sin pasar por la API.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: B

## Q5. [Arquitecto] ¿Cuál es el modelo de despliegue de las unidades?

¿Cómo se despliegan las unidades en esta aplicación local?

- A. Un único despliegue monolítico local (`npm start`): el servidor Express y la SPA Angular compilada se sirven juntos en `127.0.0.1:5600`.
- B. Despliegue independiente de backend y frontend en procesos separados.
- C. Híbrido: backend y frontend juntos en desarrollo, separados en producción.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q6. [Arquitecto] ¿Cómo conciliamos la integración por SSE nuevo con la API HTTP y el SSE existente?

En Q4 elegiste eventos SSE nuevos dedicados a recordatorios de Pre-Construction, pero en el diseño de dominio se acordó enganchar la detección de la transición al estado/SSE existente del visor y usar la API HTTP para configuración, acciones y artefactos. ¿Cómo debe quedar la integración?

- A. La API HTTP síncrona sigue siendo la vía para leer y actualizar configuración, acciones y artefactos, y además se añaden eventos SSE nuevos de Pre-Construction para notificar cambios de recordatorios/artefactos; el servicio Angular usa HTTP para pedir y un stream SSE nuevo para recibir actualizaciones.
- B. Solo eventos SSE nuevos: la UI recibe configuración, artefactos y cambios por el SSE nuevo; las acciones del usuario viajan por HTTP y sus efectos se reflejan en el SSE nuevo.
- C. Solo la API HTTP y el SSE general ya existente del visor, sin eventos SSE nuevos (se descarta Q4 = B).
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A
