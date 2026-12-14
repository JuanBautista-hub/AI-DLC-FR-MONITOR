# Preguntas de diseño funcional: migración del servidor a TypeScript

## Q1. [Arquitectura] Límites de los módulos del servidor

Los requisitos piden separar rutas por dominio y apartar persistencia, filesystem, IA, aprobaciones y terminal de los handlers. ¿Qué organización debe guiar los módulos TypeScript? La recomendación es agrupar handlers y servicios por dominio, con adaptadores compartidos explícitos para filesystem/persistencia y proveedores, manteniendo un ensamblador HTTP pequeño.

- A. Módulos por dominio con handlers/servicios propios y dependencias compartidas detrás de interfaces claras (recomendado).
- B. Capas globales —rutas, servicios de aplicación, dominio e infraestructura— compartidas por todos los dominios.
- X. Other (please specify)

[Answer]:A

## Q2. [Build] Ubicación de fuentes y salida compilada

El backend debe compilar antes de arrancar, continuar en CommonJS y permitir que las pruebas JavaScript importen el servidor compilado. ¿Qué distribución de archivos prefieres? La recomendación es conservar `server/` como raíz del código fuente TypeScript y emitir JavaScript fuera de esa raíz, por ejemplo en `dist/server/`, para no mezclar fuente y salida generada.

- A. Convertir `server/` a fuentes `.ts`, compilar a `dist/server/` y arrancar el punto de entrada compilado (recomendado).
- B. Crear una raíz de fuentes separada, por ejemplo `server-src/`, y compilarla a `dist/server/`.
- X. Other (please specify)

[Answer]:A

## Q3. [Integración] Compatibilidad de proveedores y errores

La integración de IA usa varios proveedores, reintentos y streaming SSE; además, todos los errores de API deben pasar a RFC 9457 sin filtrar secretos. ¿Cómo deben compartir los proveedores el contrato interno de errores y eventos? La recomendación es normalizar fallos a un tipo interno sin secretos y conservar los eventos SSE actuales al traducirlos en la frontera HTTP.

- A. Contrato interno normalizado para errores y eventos, traducido a RFC 9457 o SSE en la frontera HTTP (recomendado).
- B. Mantener tipos internos distintos por proveedor y traducirlos a la respuesta pública solo en cada handler.
- X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Organizar el backend en módulos por dominio, con handlers y servicios propios, dependencias compartidas con interfaces explícitas y un ensamblador HTTP pequeño.
- Convertir `server/` en fuentes TypeScript y compilar a `dist/server/`; arrancar el punto de entrada compilado manteniendo CommonJS y permitiendo que las pruebas JavaScript importen la salida.
- Normalizar errores y eventos de proveedores internamente; traducirlos a RFC 9457 o a los eventos SSE existentes en la frontera HTTP, sin filtrar secretos.

- Looks correct
- Request changes

[Answer]: Looks correct
