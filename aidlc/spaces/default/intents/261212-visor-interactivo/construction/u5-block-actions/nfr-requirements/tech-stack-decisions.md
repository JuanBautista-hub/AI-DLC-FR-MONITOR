# Decisiones técnicas — U5

Fuentes: `technology-stack.md` del CodeKB, `requirements.md`, `functional-spec.md` de U5 y `contract-summary.md`.

| ID | Decisión y criterio de aceptación |
|---|---|
| NFR4.1 | En U5, escribir escenarios BDD y pruebas unitarias antes del código y ejecutar las verificaciones acotadas. Para integrar a `main`, FR6.1 exige evidencia del CI corregido por U8: mínimo global de 80 % de líneas por separado para Angular y servidor, ESLint y `format:check`, sobre la suite ensamblada. U5 no es propietario de esa configuración. |
| NFR5.1 | Reutilizar componentes Angular 20, Tailwind 4 y servicios de análisis/borrador existentes; la operación sigue en `127.0.0.1:5600` y la interfaz debe poder usarse a 1024 px. Verificar compilación, navegación y menú en ese ancho. U5 no añade dependencias de ejecución. |

## Integraciones

El anfitrión del workspace conecta la salida de la superficie contextual con el consumidor de IA cuando U6 lo aporte. U6 adapta la intención al asistente y a C4; U7 reutiliza la superficie del workspace desde el panel. U5 mantiene una salida comprobable con un consumidor simulado, sin depender de U6 para compilar o verificar el comportamiento local.
