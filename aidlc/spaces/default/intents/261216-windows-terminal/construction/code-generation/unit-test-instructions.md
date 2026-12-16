# Pruebas — Windows Terminal

Usar la configuración existente de Cucumber, Node y Jasmine/Karma con ChromeHeadless. Desde la raíz del repositorio:

```powershell
npm run build:server
node --test server/tests/windows-terminal.test.js
npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
npx cucumber-js features/windows-terminal.feature
```

Escribir primero los escenarios BDD y después las pruebas unitarias antes de las capas nuevas. Simular únicamente el lanzamiento del proceso en las pruebas automatizadas, con rutas sintéticas que incluyan espacios y cambios de proyecto. Las pruebas deben cubrir ventana y pestaña, plataforma no disponible, fallo de lanzamiento y rechazo de solicitudes sin autorización o con campos adicionales. Angular verifica que ambos botones envían el modo correspondiente y muestran el error.

Comprobación en Windows: abrir dos ventanas desde el monitor, verificar que «Nueva pestaña» apunta a la ventana más reciente, repetir con Windows Terminal cerrado y verificar la carpeta con `Get-Location`. Confirmar que las sesiones externas no envían entrada a la API del monitor. Build and Test verifica el piso de cobertura global del 80 % con la suite completa.
