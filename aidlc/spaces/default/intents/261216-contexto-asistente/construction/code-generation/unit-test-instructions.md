# Instrucciones de pruebas

Usar las configuraciones existentes de Cucumber, Node y Karma. Antes de escribir escenarios ejecutables o pruebas nuevas, verificar los ejecutores con los comandos de línea base de los archivos actuales. Después crear los escenarios BDD y las pruebas unitarias antes del código correspondiente. Usar archivos temporales de prueba aislados y proveedor simulado; no usar credenciales ni llamar a proveedores reales.

## Comandos de línea base

```powershell
npx cucumber-js features/ai-actions.feature
```

```powershell
npx ng test --watch=false --include='src/app/ai/**/*.spec.ts'
```

```powershell
npm run build:server
```

```powershell
node --test server/tests/ai.test.js server/tests/ai-stream.test.js server/tests/ai-privacy.test.js
```

## Comandos de la funcionalidad

```powershell
npx cucumber-js features/ai-project-context.feature
```

```powershell
npx ng test --watch=false --include='src/app/ai/**/*.spec.ts'
```

```powershell
node --test server/tests/ai-project-context.test.js server/tests/ai-stream.test.js server/tests/ai-privacy.test.js
```

Cubrir cada requisito FR1–FR5 y NFR1–NFR3, incluyendo aislamiento entre proyectos, consentimiento, fuentes precisas, enlaces simbólicos, credenciales, límites, documentos desaparecidos y cancelación. El piso del 80 % de líneas para Angular y servidor se verifica sobre las suites completas en Build and Test; no se reducen umbrales para pasar pruebas focalizadas.
