# Pruebas focalizadas del retorno a Terminal

## Framework y preparación

Reutilizar Karma/Jasmine + ChromeHeadless (`karma.conf.cjs`, `angular.json`) y Cucumber/Gherkin español (`cucumber.js`, tsx/cjs). No instalar paquetes ni cambiar configuración de runners. Node, dependencias existentes y Chrome/Chromium deben estar disponibles; si faltan, detenerse y documentar la limitación.

Antes del primer ciclo test-first, verificar el runner con archivos que ya existen:

```text
npx ng test --watch=false --include=src/app/intents/services/viewer-data.service.spec.ts --include=src/app/terminal/terminal-view/terminal-navigation.spec.ts
```

## Comandos del cambio

Ejecutar desde la raíz, como comandos independientes:

```text
npx ng test --watch=false --include=src/app/intents/services/viewer-data.service.spec.ts --include=src/app/intents/services/shared-event-stream.spec.ts --include=src/app/terminal/terminal-view/terminal-navigation.spec.ts --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
npx cucumber-js features/retorno-terminal.feature
npx ng test --watch=false --include=src/app/terminal/terminal-view/agent-terminal.component.spec.ts --include=src/app/activity/services/activity-data.service.spec.ts --include=src/app/approvals/services/approvals-data.service.spec.ts
```

El segundo comando se ejecuta después de escribir feature y steps, primero antes de implementar y después de Green. La prueba del helper nuevo puede omitirse del filtro únicamente si no fue necesario extraerlo y sus casos están en ViewerDataService; no eliminar casos para hacer pasar el conjunto.

## Orden

Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).

Registrar Red con error de comportamiento esperado y Green del mismo comando. Una dependencia ausente, import roto o navegador no instalado no demuestra Red del defecto.

## Casos y datos

Aproximadamente 12 pruebas, aprovechando existentes cuando corresponda:

- FR1: recorrido Terminal/Intents/Terminal tres veces con un mismo inyector root, overview/árbol/actividad conocidos; variante vacía.
- FR2: múltiples suscriptores y llamadas independientes comparten EventSource; cancelar uno mantiene los otros; último consumidor cierra y nueva suscripción reabre; cambio de space cierra anterior e ignora eventos tardíos; mensajes malformados no terminan el stream; apertura/reconexión refresca; destrucción libera recursos.
- FR3: evidencia antes/después y recuento de conexiones; BDD usa la misma implementación pura, no un modelo duplicado que siempre pasa.
- NFR2: pruebas existentes PTY, aprobaciones y actividad permanecen verdes; no se inicia un proceso PTY real del usuario.
- Cada archivo nuevo debe cubrir happy path y al menos dos errores/bordes.

Fijar timeout asíncrono de regresión en 10 segundos; HTTP simulado responde determinísticamente, no hay sleeps. EventSource controlado emite open/message/error y registra creación/cierre. Mantener servicios root pertinentes reales, datos sintéticos sin secretos y restaurar stubs/localStorage en teardown.

Una comprobación de navegador real mediante herramientas disponibles puede validar la cola HTTP/1.1. La simulación HTTP de Angular no lo demuestra; no presentar su éxito como reproducción de saturación real.

## Expected coverage targets

## Regresión adicional: reconexión solapada

Antes de modificar producción, añadir dos pruebas en `terminal-view.component.spec.ts` con HTTP y notificaciones de apertura controlados:

- Reconexión con overview pendiente que falla después: se ejecuta una nueva consulta, su respuesta termina la carga y elimina el error.
- Reconexión con overview pendiente que devuelve una respuesta anterior al corte: se ejecuta una nueva consulta y su respuesta actualiza los datos; múltiples reaperturas se agrupan sin solicitudes simultáneas innecesarias.

Conservar el caso de apertura inicial sin consulta duplicada y el aislamiento de space/destrucción. Ejecutar Red y Green con el mismo filtro focalizado, sin sleeps y con timeout de 10 segundos:

```text
npx ng test --watch=false --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts
```

### Cobertura global

Cobertura de líneas mínima 80 % en Angular y servidor sobre suites completas del proyecto, verificada por Build and Test/CI, no sobre el filtro focalizado. Los comandos completos están en `code-generation-plan.md`. No rebajar umbrales ni cambiar configuraciones. NFR1 se verifica también con lint, formato y builds.
