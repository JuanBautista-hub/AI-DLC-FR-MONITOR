# Preguntas sobre el retorno a Terminal

## Contexto

El recorrido reportado es `/app/terminal → /app/intents → /app/terminal`. El análisis estático identifica multiplicación de conexiones SSE como hipótesis, todavía sin reproducción. No se ha cambiado la aplicación.

## Q1. [Desarrollo] Entorno donde ocurre

Para reproducir el bloqueo con el mismo comportamiento de conexiones, ¿en qué navegador ocurre?

A. Chrome o Edge, usando la aplicación local.
B. Firefox, usando la aplicación local.
C. Otro navegador o acceso mediante proxy; indicar cuál y cómo se abre la aplicación.
X. Other (please specify)

[Answer]:A

## Q2. [Desarrollo] Datos que dejan de cargar

Para verificar la corrección contra el síntoma que observas, ¿qué parte queda cargando al regresar?

A. Los datos de la vista Terminal (archivos, árbol o actividad), sin necesidad de abrir la consola del agente.
B. La consola del agente (salida o sesión PTY) al abrirla.
C. Ambas partes.
X. Other (please specify)

[Answer]:A
