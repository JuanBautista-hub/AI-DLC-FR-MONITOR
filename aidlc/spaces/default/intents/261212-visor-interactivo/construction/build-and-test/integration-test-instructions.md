# Instrucciones de integración — visor interactivo Markdown

## Suites integradas

Ejecutar desde la raíz del workspace:

```bash
npm run test:server:coverage
npx ng test --watch=false --code-coverage
npm run verify:coverage
npm run test:bdd
npm run build:css
npm run build:app
npm run build:server
npm run lint
npm run format:check:all
```

La suite Angular se ejecuta en ChromeHeadless. Cucumber cubre los recorridos integrados y contratos; no utilizar proveedores de IA reales. Las pruebas servidoras usan dobles y fixtures aislados.

## Límites de aceptación

- Servidor y Angular deben conservar al menos 80 % de cobertura de líneas.
- Todos los escenarios BDD y pruebas Angular/servidor deben pasar.
- Lint, formato y compilaciones deben finalizar correctamente.
- Revisar en navegador el recorrido de teclado, foco, anuncios y contraste mínimo 4.5:1 en los temas soportados. No sustituir la revisión manual de contraste/lector de pantalla por pruebas de DOM.
- Para los recorridos del selector, comprobar que los fallos de metadatos no bloquean el contenido, que artefactos/revisiones se seleccionan explícitamente y que los errores conservan el contenido y los borradores.

## Evidencia

Registrar comando, resultado, cobertura y limitaciones en `test-results.md`. Distinguir las pruebas de integración en ChromeHeadless con servicios simulados de las pruebas contra servicios reales.
