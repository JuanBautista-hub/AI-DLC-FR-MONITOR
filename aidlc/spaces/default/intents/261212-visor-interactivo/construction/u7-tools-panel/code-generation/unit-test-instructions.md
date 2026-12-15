# Instrucciones de pruebas unitarias — U7: panel de herramientas

## Configuración

- Frontend: Angular 20, Karma + Jasmine, configuración existente de `angular.json`/`karma.conf.cjs`; no instalar ni reemplazar runners.
- BDD: Cucumber + Gherkin en español, con steps TypeScript cargados por `cucumber.js` mediante `tsx/cjs`.
- U7 no modifica código de servidor. No se ejecutan pruebas de servidor como sustituto de las pruebas Angular/BDD de esta unidad.

## Comandos exactos de esta unidad

Ejecutar desde la raíz del workspace:

```bash
npx ng test --watch=false --include=src/app/workspace/tools-panel/**/*.spec.ts
npx cucumber-js features/tools-panel.feature
npx ng test --watch=false --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts --karma-config=scripts/karma.ai-actions.conf.cjs
```

El primer comando se limita a los specs bajo `src/app/workspace/tools-panel/`; el segundo ejecuta exclusivamente la feature de U7. El tercer comando ejecuta el spec de integración de Workspace con el perfil ChromeHeadless1024 existente, incluido el recorrido real del botón del panel hasta ContentView. Verificar que los runners arrancan y descubren sus archivos; usar los mismos comandos para los ciclos Red/Green.

## Alcance esperado

- Mantener 5–8 pruebas por componente nuevo; para `ToolsPanelComponent`, objetivo de 8–12 pruebas que cubran render, datos, selecciones explícitas, invalidación de resultados, estados vacíos/error, acciones delegadas y consultas rápidas.
- Añadir pruebas unitarias para los modelos/helpers puros si contienen decisiones no triviales.
- Añadir escenarios Given/When/Then para los flujos principales: tarjeta contextual, lista de artefactos por etapa, comparación base/destino, errores/obsolescencia, acciones de sección y consultas precargadas sin envío automático.
- Incluir el camino feliz y al menos dos casos de error o borde por componente; los dobles HTTP deben incluir estados diferidos, fallidos y respuestas que ya no corresponden a la selección vigente.
- Probar nombres/rutas/errores como texto inerte, rama confirmada `null` diferenciada de dato ausente, y que los fallos no limpian vista ni borradores.
- Verificar accesibilidad de teclado, foco y estados anunciados; revisar contraste mínimo 4.5:1.
- Medir el salto a un encabezado dentro de `<3 s` sobre el documento de referencia de ~500 líneas y registrar el máximo observado.

## Orden de trabajo

1. Escribir primero escenarios BDD (Given/When/Then), antes de implementar.
2. Para cada componente/helper testable, escribir una prueba unitaria que falle antes de su implementación (TDD), y luego implementar el mínimo para pasarla.
3. No convertir la postura mixta del equipo en una secuencia TDD por capas distinta: preservar exactamente escenarios BDD antes del código y unitarias TDD por unidad.
4. Mantener dobles de C3 conformes a los view models reales expuestos por `ViewerDataService`; no inventar un esquema crudo para `GET /api/intent` o `GET /api/stage`.

## Datos y dobles

- Usar `IntentDetail`, `StageArtifact`, `ArtifactHistory`, `VersionInfo`, `DiffResult` y `BlockContext` existentes; construir fixtures mínimos tipados y deterministas.
- Proveer dobles de `ViewerDataService`, `VersionHistoryClient`, `DiffEngine`, `AiActionsService` y el puente de acciones del contenido, según el límite bajo prueba.
- Los nombres de intent, etapa, unidad, rama, artefacto y errores pueden contener cadenas tipo HTML para confirmar que se renderizan literalmente.
- Mantener las selecciones de rutas/revisiones en memoria de la prueba; no usar `localStorage`, archivos reales del intent ni llamadas de red.

## Cobertura esperada

El piso general del proyecto es 80 % de cobertura de líneas en Angular y servidor. Build and Test lo verifica sobre la suite completa ensamblada, no sobre la suite filtrada de U7. No modificar umbrales globales para que el comando de esta unidad pase; una medición unitaria puede quedar por debajo porque no ejecuta pruebas de otras Units.
