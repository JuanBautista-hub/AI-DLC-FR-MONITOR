# Instrucciones de compilación — intents-activity-gap

## Requisitos previos

- Node.js >=18 y npm, con las dependencias del proyecto instaladas.
- Aplicación local Angular/Node; no se requieren credenciales, servicios remotos ni datos externos.

## Compilación

Desde la raíz del repositorio, ejecutar `npm run build`. El script compila Tailwind y después Angular para producción. La salida Angular queda en `dist/app/`.

## Verificación

- Confirmar salida exitosa de Tailwind y Angular.
- Los avisos sobre `C:\vendor\fontawesome\css\all.min.css` y `C:\tailwind.css` señalan rutas de hojas de estilo declaradas que Angular no copia; conservarlos como advertencias y verificar que el servidor mantiene las rutas estáticas.
- Para comprobar tipos/compilación Angular sin ejecutar Tailwind, usar `npm run build:app`.

## Diagnóstico

- Si faltan dependencias, ejecutar `npm install` en la raíz y repetir `npm run build`.
- Si la compilación Angular no encuentra una hoja de estilo, registrar la ruta y comprobar la configuración de assets/estilos del proyecto; no modificar archivos preexistentes fuera del alcance aprobado para ocultar la advertencia.
- No aplicar cambios de umbral de pruebas o cobertura para hacer pasar la compilación.
