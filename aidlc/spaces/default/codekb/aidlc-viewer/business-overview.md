# Panorama del producto

## Dominio y propósito

AI-DLC Viewer es una herramienta local para explorar y gestionar visualmente los registros de workflows AI-DLC. Lee el árbol `aidlc/` de un workspace, muestra intents, fases, artefactos, actividad/auditoría, aprobaciones, documentos y el estado de ejecución; incluye exploración del proyecto, una terminal PTY y asistencia de IA opcional.

## Funcionalidad principal

- Explorar intents y sus artefactos con navegación Angular; leer archivos de texto, abrir recursos raw permitidos y guardar Markdown editable con control optimista por `mtime` y copia de seguridad.
- Seguir actividad y cambios en tiempo real mediante SSE; observar y resolver aprobaciones del visor, y mostrar preguntas/aprobaciones durables derivadas de AI-DLC.
- Analizar documentos seleccionados con proveedores LLM compatibles mediante streaming, y ofrecer integración MCP por HTTP.
- Ejecutar una terminal local PTY y detectar rutas de archivos citadas para abrirlas desde la interfaz.
- La aplicación Angular mantiene el asistente de IA sobre la vista activa y muestra historial conversacional con documentos opcionales; la interfaz legacy requiere seleccionar documentos para el análisis.

## Usuarios y límites

Herramienta de desarrollo local, enlazada a `127.0.0.1:5600`; no es un servicio multiusuario ni un producto remoto. El backend es quien aplica límites, autorización de origen/token, rutas seguras, filtrado de secretos y límites de tamaño. La UI cliente no es una frontera de seguridad.

## Relación con la solicitud activa

El servidor Node/CommonJS es funcional pero concentra despacho HTTP y varios módulos amplios sin tipos estáticos. La iniciativa `server-typescript` pretende migrarlo a TypeScript y separar responsabilidades. Preservar las rutas y los contratos actuales (incluidos RFC 9457 donde ya se usa, formatos heredados, SSE, MCP, autenticación y persistencia) es requisito de compatibilidad derivado del sistema existente.
