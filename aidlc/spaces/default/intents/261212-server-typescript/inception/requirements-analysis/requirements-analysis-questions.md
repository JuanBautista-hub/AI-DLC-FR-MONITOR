# Preguntas para la migración del servidor a TypeScript

## Q1. [Desarrollo] Alcance de la migración

¿Qué código debe quedar escrito en TypeScript al terminar este trabajo? Los módulos de producción y las pruebas de Node hoy están en JavaScript.

- A. Migrar todo el código de producción del servidor, incluido el arranque, y mantener las pruebas JavaScript funcionales.
- B. Migrar el código de producción y también las pruebas del servidor.
- X. Other (please specify)

[Answer]:A

## Q2. [Desarrollo] Alcance de la separación de responsabilidades

El análisis identificó que `routes.js` concentra el despacho HTTP y varios dominios, y que `ai.js` concentra configuración, proveedores y streaming. ¿Hasta dónde debe llegar la separación en este trabajo?

- A. Separar rutas por dominio y dividir la integración de IA por responsabilidad, conservando los contratos externos y la ejecución CommonJS.
- B. Separar rutas por dominio y reorganizar también la persistencia y los servicios de archivos, aprobaciones y terminal, conservando los contratos externos y la ejecución CommonJS.
- X. Other (please specify)

[Answer]: B; también incluye separar explícitamente la integración de IA por configuración/secretos, contexto documental, proveedores, reintentos y streaming.

## Consolidated Summary Confirmation

- Migrar todo el código de producción del servidor, incluido el arranque, y mantener las pruebas JavaScript funcionales.
- Separar rutas por dominio; reorganizar persistencia y servicios de archivos, aprobaciones y terminal; separar explícitamente la integración de IA por configuración/secretos, contexto documental, proveedores, reintentos y streaming.
- Conservar la ejecución CommonJS y los contratos existentes que no sean de errores; todas las respuestas de error existentes y nuevas usarán RFC 9457 (`application/problem+json`) en vez de formatos heredados.

- Looks correct
- Request changes

[Answer]: Looks correct
