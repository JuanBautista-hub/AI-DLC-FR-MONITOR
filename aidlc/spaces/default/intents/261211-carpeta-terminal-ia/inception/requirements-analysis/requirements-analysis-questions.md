# Análisis de requisitos — preguntas

## Q1. Producto: interfaz de entrada

La URL principal abre una interfaz Angular que no muestra selector de carpeta, terminal ni IA; esas funciones están en `/legacy`. ¿Qué resultado quieres al abrir la URL habitual?

- A. Mantener Angular como interfaz principal e integrar allí el selector de carpeta, la terminal y la IA.
- B. Hacer que la URL principal abra la interfaz completa existente en `/legacy`; conservar Angular en `/app/`.
- C. Mantener Angular como interfaz principal y añadir un acceso visible a la interfaz completa `/legacy`.
- X. Other (please specify)

[Answer]:A

## Q2. Producto: modo IA

La interfaz existente tiene una pestaña IA para analizar documentos y configurar proveedor/modelo. ¿Qué significa “modo IA” en el resultado que esperas?

- A. Mostrar la pestaña existente de análisis de documentos y configuración de IA.
- B. Añadir un asistente conversacional integrado en la interfaz principal.
- C. Incluir ambas experiencias.
- X. Other (please specify)

[Answer]:A , PODRIA FUNCIONAR COMO ASISTENTE CONVERSACIONAL TAMBIEN

## Q3. Producto: contexto del asistente conversacional

Para el asistente conversacional de IA, ¿qué contexto debe usar al responder? Esto determina si la conversación requiere documentos seleccionados.

- A. Responder usando los documentos seleccionados; pedir selección cuando no haya documentos.
- B. Responder como chat general sin requerir documentos.
- C. Usar documentos seleccionados cuando existan y permitir chat general cuando no haya ninguno.
- X. Other (please specify)

[Answer]:C
