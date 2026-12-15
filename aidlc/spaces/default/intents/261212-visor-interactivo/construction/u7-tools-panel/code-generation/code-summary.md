# Resumen de código — U7: panel de herramientas

## Archivos creados o modificados

| Archivo | Cambio |
|---|---|
| `src/app/workspace/tools-panel/tools-panel.models.ts` | Estados y selecciones de comparación; funciones puras para validar selecciones, artefactos, consultas rápidas y respuestas vigentes. |
| `src/app/workspace/tools-panel/tools-panel.component.ts` | Panel standalone con contexto, etapas/artefactos/revisiones, estados de carga/error, comparación, acciones de sección y consultas rápidas. |
| `src/app/workspace/tools-panel/tools-panel.component.spec.ts` | 12 pruebas unitarias del componente y de sus decisiones de selección. |
| `src/app/workspace/workspace-view/workspace-view.component.ts` | Integración del panel, toggles, comparación y delegación de acciones al workspace existente. |
| `src/app/workspace/content-view/content-view.component.ts` | Puente hacia `BlockActionsComponent` y selección del modo Diff existente. |
| `src/app/workspace/workspace-view/workspace-view.component.spec.ts` | Fixtures para las dependencias del panel standalone al probar el workspace. |
| `src/app/workspace/content-view/content-view.component.spec.ts` | Fixtures de estado/historial/IA para el montaje integrado del workspace. |
| `src/app/ai/ai-actions-route.spec.ts` | Fixture sin historial de red para conservar el alcance de la prueba del asistente al montar el panel. |
| `features/tools-panel.feature` | 7 escenarios BDD ejecutables para comparación, destinos válidos, obsolescencia y consultas rápidas. |
| `features/steps/tools-panel.steps.ts` | Pasos BDD conectados a funciones puras usadas por el componente. |
| `aidlc/spaces/default/intents/261212-visor-interactivo/construction/u7-tools-panel/code-generation/source-manifest.json` | Inventario de rutas fuente modificadas por U7. |
| `aidlc/spaces/default/intents/261212-visor-interactivo/construction/u7-tools-panel/code-generation/traceability.json` | Cobertura de criterios y NFR asignados a U7. |

## Decisiones de implementación

- Se reutilizan `ViewerDataService` y sus view models actuales para C3, `VersionHistoryClient` para historiales, el Diff existente en `ContentViewComponent`, `BlockActionsComponent` para acciones y `AiActionsService` para abrir el asistente.
- La UI conserva estado transitorio local; no agrega endpoint, dependencia, persistencia ni contrato nuevo.
- Solo se aceptan artefactos devueltos por la etapa y ubicados bajo `aidlc/`. Las revisiones de base y destino requieren selección explícita; las respuestas tardías no sustituyen el contexto vigente.
- La comparación se solicita mediante acción explícita y el asistente recibe un borrador revisable, sin envío automático ni adjuntar el contenido del documento.

## Pruebas y validaciones

### Regresión de rendimiento NFR1.1

- Motor: Chrome Headless 159 usando el perfil de viewport ChromeHeadless1024 (`scripts/karma.ai-actions.conf.cjs`).
- Muestra: 1 corrida del escenario con documento generado de 500 líneas; selección de encabezado por `selectBlock()` y activación del botón real `section-jump`, recorriendo WorkspaceView y ContentView.
- Comando: `npx ng test --watch=false --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts --karma-config=scripts/karma.ai-actions.conf.cjs`.
- Tiempo medido desde el clic real en `section-jump` hasta que el encabezado quedó visible: **882.9 ms** (máximo observado de 1 muestra; salida real del spec), menor que 3000 ms.

| Comando | Resultado |
|---|---|
| `npx ng test --watch=false --include=src/app/workspace/tools-panel/**/*.spec.ts` | `TOTAL: 12 SUCCESS` (12 pruebas). |
| `npx cucumber-js features/tools-panel.feature` | `7 scenarios (7 passed)`; `84 steps (84 passed)`. |
| `npx ng test --watch=false --include=src/app/workspace/workspace-view/workspace-view.component.spec.ts --karma-config=scripts/karma.ai-actions.conf.cjs` | `TOTAL: 19 SUCCESS` (19 pruebas), incluido `section-jump`; imprimió `[NFR1.1-U7] Saltar desde el panel en Chrome Headless 1024 px, 500 líneas: 882.9 ms`. |
| `npm run build:app` | Correcto; reportó avisos CommonJS preexistentes de paquetes Xterm. |
| `npm run lint` | Correcto. |
| `npm run format:check:all` | Correcto; todos los archivos verificados siguen el formato Prettier. |

## Pendiente de verificación

- La regresión del salto a encabezado de 500 líneas está automatizada; en la ejecución registrada arriba el máximo observado fue 882.9 ms. La aserción de prueba mide el intervalo real y exige menos de 3000 ms.
- Validar manualmente el recorrido completo de teclado y el contraste en los temas soportados.
- La cobertura global de 80 % de Angular y servidor se verifica sobre la suite completa en Build and Test; no se ejecutó como cobertura global de U7.
- No se modificó el contrato C3. La forma real se consume mediante los adaptadores existentes; si el backend no coincide, debe resolverse con su propietario antes de extender el selector.

## Desviaciones

- Los siete escenarios BDD y las doce pruebas unitarias cubren la lógica y las decisiones del panel; la verificación manual de accesibilidad/rendimiento y la medición global quedan para Build and Test.
- La verificación de checkpoint encontró dependencias no provistas al integrar el panel en tres fixtures del workspace; los specs de integración ahora inyectan dobles explícitos para historial, detalle/etapas y asistente.
