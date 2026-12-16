# Instrucciones de pruebas

Proyecto existente: Cucumber para comportamiento, `node:test` para servidor y Karma/Jasmine para Angular. Verificar disponibilidad de Node, navegador y configuración existente antes de escribir los escenarios y pruebas. Primero escenarios BDD; después, para cada unidad de comportamiento, prueba unitaria antes de implementar.

## Comandos específicos previstos

Desde la raíz, tras crear los archivos correspondientes:

```powershell
npx cucumber-js features/archivo-terminal.feature
node --require tsx/cjs --require ./server/tests/coverage-redirect.cjs --test server/tests/archivo-terminal.test.js
npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
```

Comprobar previamente los ejecutores con archivos existentes; registrar cualquier dependencia o navegador indisponible. Aislar filesystem y procesos de IA con directorios de prueba y dobles controlados; no simular éxito de comprobaciones de seguridad. Cubrir acceso denegado, rutas simbólicas, cambios externos, fallos de guardado y conservación de edición.

Regresiones: usar los mismos comandos para original desaparecido al guardar y al navegar, copia distinta, reinicio del PTY y cambio de intent, orden por fecha en menos de un segundo y complemento con configuración previa, duplicada e inválida. Verificar la notificación hasta la lista con archivos reales de prueba y medir la actualización. Incluir también `npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-file.models.spec.ts`.

La meta global es 80 % de líneas tanto en Angular como servidor, verificada sobre la suite completa en Build and Test; las ejecuciones específicas no determinan ese piso global. No reducir umbrales.
