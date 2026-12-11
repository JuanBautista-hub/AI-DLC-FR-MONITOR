# Instrucciones de pruebas — intents-activity-gap

## Runner y línea base

- BDD: Cucumber.js 13 con pasos TypeScript cargados por `tsx/cjs`; `npm run test:bdd:intents` ejecutó los 7 escenarios actuales: 7 aprobados, 70 pasos aprobados.
- Angular: Jasmine/Karma con ChromeHeadless. Antes de cambios se ejecutaron 239 pruebas Angular: todas aprobadas. El comando de línea base usó el script `npm test`, cuya inclusión predeterminada abarca todos los `src/app/**/*.spec.ts`; no es el comando acotado que se usará para esta corrección.
- Servidor: Node.js >=18; las regresiones de módulos CommonJS pueden ejecutarse con el runner nativo `node:test`.
- No añadir dependencias de prueba para este cambio.

## Comandos de esta corrección

Ejecutar desde la raíz del repositorio:

```bash
npx cucumber-js features/intents.feature features/intents-entry.feature
```

```bash
npx ng test --watch=false --include='src/app/app-shell/**/*.spec.ts' --include='src/app/intents/**/*.spec.ts' --include='src/app/pipeline/**/*.spec.ts' --include='src/app/approvals/**/*.spec.ts' --include='src/app/document/**/*.spec.ts' --include='src/app/activity/**/*.spec.ts'
```

```bash
node --test server/routes-intents.test.js server/store-sync.test.js server/files-save.test.js
```

```bash
npm run test:bdd:approvals
```

```bash
npm run lint
npm run format:check
```

El plan deberá hacer que la ruta exacta de BDD y los nombres de las pruebas Node coincidan con los archivos realmente añadidos. `server/files-save.test.js` es la regresión de guardado del servidor: escribe el archivo, conserva la copia de seguridad, detecta la versión obsoleta y rechaza el guardado sin token; no ejercita `GET /api/file`, cuya lectura se cubre a nivel de contrato de cliente en `src/app/intents/services/viewer-data.service.spec.ts`. No ejecutar `npm test` con el include predeterminado para la ronda acotada: ese script incluye todas las pruebas Angular del repositorio.

## Orden de escritura y ejecución

1. Escribir los escenarios Gherkin antes de la implementación y ejecutarlos para comprobar que detectan la brecha.
2. Escribir las regresiones unitarias antes del código de cada componente/capa; ejecutar sus comandos y guardar la evidencia del fallo esperado.
3. Implementar la capa afectada y repetir su comando hasta que pase, sin omitir los escenarios BDD.
4. Al cierre, ejecutar explícitamente `npm run test:bdd` (incluye los escenarios de Aprobaciones), `npm test`, `node --test server/routes-intents.test.js server/store-sync.test.js server/files-save.test.js`, `npx ng test --watch=false --code-coverage`, `npm run lint`, `npm run format:check` y `npm run build:app`.

## Cobertura esperada

- Piso obligatorio del proyecto: al menos 80 % de cobertura de líneas, medido sobre el conjunto completo de pruebas de la aplicación antes de integrar a `main`.
- Para medir la cobertura local completa: `npx ng test --watch=false --code-coverage` desde la raíz. Angular actualmente tiene `codeCoverage: false` por defecto en `angular.json`; el comando lo activa sin cambiar ni reducir umbrales.
- Build and Test debe comprobar el piso en el conjunto completo, no inferirlo de las pruebas dirigidas a esta corrección. Existe `.github/workflows/ci.yml`, que ejecuta BDD, pruebas Angular, cobertura y builds; por decisión de la persona, no se añadieron allí los pasos de lint/formato, así que T4 se verifica localmente mediante los dos comandos anteriores.
- Bugfix: añadir regresiones dirigidas para la navegación, raíz y avisos SSE; mantener verde el resto de la suite.

## Dobles y datos

- En pruebas Angular, usar `TestBed`, servicios stub y `Subject<ViewerEvent>` para controlar eventos SSE; no abrir conexiones de red reales.
- En pruebas del servidor, utilizar solicitudes/respuestas locales simuladas y datos de audit/estado controlados; no modificar el workspace AI-DLC real.
- Afirmar que la ruta raíz dirige a `/app/intents`, las secciones navegables son Intents, Aprobaciones y Actividad, los eventos notables producen el toast elegido y los eventos `sync` sin actividad legible no lo producen.
- Comprobar que Aprobaciones conserva todas las opciones/documentos recibidos y que el visor ocupa el panel contiguo con un retorno a la lista.
- Verificar que Intents conserva el listado y muestra allí el pipeline del intent seleccionado, que el menú no muestra Pipeline y que Aprobaciones enseña todas las opciones/documentos con el visor en el panel contiguo.
- Cubrir el visor: barra superior agrupada, pantalla completa, zoom, marca persistente, edición con token y versión, conflicto conservando el borrador, borrador conservado al cerrar, borrador descartado al cancelar y guardado en curso que termina tras cerrar.
