# Instrucciones de compilación — visor interactivo Markdown

## Prerrequisitos y configuración

- Ejecutar desde la raíz del workspace con Node.js y npm instalados y dependencias ya instaladas (`npm ci` en un checkout limpio).
- El proyecto es local; no requiere servicios externos, secretos ni credenciales para compilar o ejecutar las pruebas. Las pruebas de IA usan dobles.
- Chrome/ChromeHeadless está disponible para las pruebas Karma que ejercitan DOM y navegación.

## Compilación

```bash
npm run build:css
npm run build:app
npm run build:server
```

`npm start` también compila CSS, Angular y servidor antes de iniciar el servidor local. No ejecutar ni desplegar durante esta validación.

## Verificación

- Confirmar que cada compilación termina con código 0. Los avisos CommonJS preexistentes de dependencias Xterm no son fallos.
- Si una compilación falla, conservar el comando, código de salida y diagnóstico en `test-results.md`; no modificar dependencias ni umbrales para ocultar el fallo.

## Problemas comunes

- Si faltan módulos, instalar las dependencias declaradas desde el lockfile con `npm ci`.
- Si Karma no puede iniciar Chrome, configurar el Chrome disponible según el entorno y volver a ejecutar la prueba; no marcar como verificada una prueba de navegador que no se ejecutó.
- Los fallos de cobertura requieren revisar la suite y los artefactos de cobertura; nunca reducir el umbral del 80 %.
