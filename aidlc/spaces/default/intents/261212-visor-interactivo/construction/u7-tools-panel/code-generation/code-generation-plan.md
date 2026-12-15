# Plan de generación de código — U7: panel de herramientas

## Summary

- Builds: panel lateral de contexto, comparación entre etapas, acciones de sección y consultas rápidas al asistente existente.
- Touches: `src/app/workspace/tools-panel/`, `src/app/workspace/workspace-view/workspace-view.component.ts`, `src/app/workspace/content-view/content-view.component.ts`, `features/tools-panel.feature` y sus pruebas.
- Tests: 8–12 pruebas unitarias/componentes, 5–8 escenarios BDD, más validaciones de teclado, estados asíncronos y límites de integración.

## Alcance y dependencias

Implementar la coordinación de UI de U7 para FR4.1–FR4.4 y sus criterios asignados, reutilizando `ViewerDataService`, `VersionHistoryClient`, `DiffEngine`, `BlockActionsComponent`, `AiActionsService` y el estado de vista actual. No se crean endpoints, modelos de servidor, almacenamiento persistente ni un servicio global paralelo.

La respuesta cruda de C3 no está completamente especificada en `contract-summary.md`. Para no redefinir C3, el panel consumirá `ViewerDataService.getIntentState()` y `getStageFiles()` y sus view models/adaptadores existentes (`IntentDetail.stages` y `StageArtifact[]`). Se comprobará su compatibilidad con el backend actual mediante pruebas; si una respuesta real no coincide con esos adaptadores, detener esa parte y reportar el desacuerdo al propietario de C3, sin inferir campos ni cambiar el contrato desde U7.

## Assumptions

None.

## Implementación y pruebas

1. **Estructura y preparación del runner** [x]
   - Confirmar la configuración existente de Angular/Karma/Jasmine y Cucumber/tsx; no instalar dependencias.
   - Añadir `features/tools-panel.feature` y `features/steps/tools-panel.steps.ts` como pruebas de comportamiento, y reservar el comando exacto de Cucumber para esta feature: `npx cucumber-js features/tools-panel.feature`.
   - Registrar el comando unitario acotado a los specs de U7: `npx ng test --watch=false --include=src/app/workspace/tools-panel/**/*.spec.ts`. Debe poder ejecutarse desde la raíz del workspace antes del primer ciclo test-first.
   - Los escenarios BDD cubrirán: contexto intent/rama/etapa/unidad; carga y error de etapas sin inventar destinos; selección explícita de artefactos y revisiones en ambos lados; preservación de vista ante error u obsolescencia; delegación de acciones de sección; consulta rápida como borrador sin envío automático.

2. **BDD antes de implementar** [x]
   - Escribir los escenarios Given/When/Then en español y sus pasos verificables antes del código de producción.
   - Ejecutar solo `npx cucumber-js features/tools-panel.feature`; conservar su resultado rojo como evidencia del comportamiento todavía no implementado, sin sustituirlo por asserts que pasen incondicionalmente.

3. **Contratos de presentación y caso base de componente** [x]
   - Crear `src/app/workspace/tools-panel/tools-panel.models.ts` para los estados de carga por fuente, las identidades de selección y la solicitud de comparación; no duplicar `VersionInfo`, `StageArtifact`, `IntentDetail` ni `DiffResult`.
   - Crear primero `src/app/workspace/tools-panel/tools-panel.component.spec.ts` con la prueba de render/estado inicial y el fixture del panel; ejecutar el comando unitario exacto del paso 1 y dejar constancia de que el runner descubre el spec.
   - Crear después `src/app/workspace/tools-panel/tools-panel.component.ts` y su template/styles standalone, con estado transitorio local mediante signals y fuentes existentes inyectadas.

4. **Ciclo TDD — contexto, selección y estados** [x]
   - Añadir primero pruebas unitarias para la tarjeta de contexto (rama conocida, `null`, ausente/error), respuesta `stages` vacía o parcial, y carga/error/reintento de `getStageFiles()`.
   - Implementar la presentación segura como texto y poblar candidatos exclusivamente desde `IntentDetail.stages`; consultar archivos mediante `ViewerDataService.getStageFiles()`. Filtrar destinos sin archivos y agrupar por unidad solo con el dato entregado por el view model.
   - Probar cambios de intent/etapa/artefacto que invalidan selecciones, cancelación lógica de resultados tardíos, y conservación del documento/draft cuando falla una petición.

5. **Ciclo TDD — comparación y navegación** [x]
   - Añadir primero pruebas para base y destino seleccionados explícitamente, ausencia de historial, confirmación deshabilitada si falta una identidad y error de versión/ruta obsoleta.
   - Implementar cargas bajo demanda con `VersionHistoryClient.history(path)` solo para rutas elegidas; invocar `DiffEngine.compare()` con IDs de `VersionInfo`, dejando a U4 la lectura C2b y el cálculo. Emitir el resultado/selección al workspace para que `ContentViewComponent` muestre el Diff existente; no calcular otro diff en U7.
   - Implementar «Saltar» por identidad de sección ya disponible, sin reparsear el Markdown ni depender de títulos repetidos; validar `<3 s` en el artefacto de referencia de ~500 líneas.

6. **Ciclo TDD — delegación al workspace y acciones** [x]
   - Añadir primero pruebas para acciones deshabilitadas sin sección, filtros existentes, y delegación de Editar/Preguntar IA/Resumir/Verificar Invariantes.
   - Conectar `ToolsPanelComponent` desde `WorkspaceViewComponent`. Reutilizar `onJump`, los toggles de U2, `openBlockEditor()` y `deliverBlockIntent()`; para disparar las cuatro acciones del panel, añadir en `ContentViewComponent` un puente mínimo hacia el `BlockActionsComponent` existente, sin duplicar lógica de U5. Mantener las políticas de editabilidad y la identidad del bloque seleccionado.
   - Aplicar `data-testid` a cada control interactivo nuevo. Mantener roles/nombres accesibles, foco visible, estados anunciados sin mover foco y contraste ≥4.5:1.

7. **Ciclo TDD — consultas rápidas al asistente** [x]
   - Añadir primero pruebas para las tres consultas fijadas en el diseño, su precarga como borrador y el rechazo cuando el asistente tiene una solicitud activa o pendiente.
   - Delegar mediante `AiActionsService.requestQuickQuery()` para abrir el asistente flotante existente. No enviar, adjuntar el artefacto ni guardar el prompt automáticamente; mostrar el aviso existente cuando el asistente no acepta otra entrada.

8. **Integración BDD, cobertura y trazabilidad** [x]
   - Conectar los pasos BDD al componente/servicios con dobles controlados y ejecutar de nuevo `npx cucumber-js features/tools-panel.feature` y `npx ng test --watch=false --include=src/app/workspace/tools-panel/**/*.spec.ts`.
   - Mantener 5–8 pruebas unitarias por componente nuevo y pruebas para límites de integración; incluir al menos dos casos de error/borde por componente. La cobertura ≥80 % de Angular y servidor se mide en Build and Test sobre el conjunto completo; no ajustar umbrales para hacer pasar U7.
   - Ejecutar `npm run build:app`, `npm run lint` y `npm run format:check` como comprobaciones de integración cuando el estado del repositorio ya incluya sus gates U8; no registrar como ejecutada una prueba que no se haya corrido.
   - En Step 5 generar `code-summary.md`, `source-manifest.json` con cada ruta de código/prueba creada o modificada y `traceability.json` con el comando de trazabilidad prescrito por AI-DLC. No tocar contratos de servidor ni componentes ajenos al puente de integración señalado.

## Relación entre pasos y requisitos

| Paso | Requisitos/historias cubiertos |
|---|---|
| 1–2 | US4.1–US4.4; preparar escenarios de comportamiento antes del código |
| 3–4 | US4.2, FR4.2, NFR2.1–NFR2.4, NFR6.1 |
| 5 | US4.1, US2.2, FR4.1, NFR1.1–NFR1.3 |
| 6 | US4.4, FR4.4, FR2.3, NFR3.1–NFR3.2 |
| 7 | US4.3, FR4.3, NFR6.1 |
| 8 | C2/C2b/C3/C4/C5 consumidos sin modificación; 80 % de cobertura de línea del proyecto comprobada en el conjunto completo |

## Límites de cambios

- No modificar `server/`, contratos C2/C2b/C3/C4/C5 ni el motor `aidlc`.
- No añadir paquetes: `diff`, Angular, RxJS, Karma/Jasmine y Cucumber ya están instalados; U7 reutiliza el diff de U4.
- Los cambios de integración en `WorkspaceViewComponent` y el puente de `ContentViewComponent` se limitarán a conectar la propiedad funcional de U7 con componentes existentes, sin reimplementar U1/U4/U5/U6.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "feature",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona confirmó el baseline en la entrevista (Q1 = A) y la postura mixta heredada de la corrección del equipo —escenarios BDD antes de implementar y pruebas unitarias TDD por unidad—; por eso la metodología sigue siendo `custom` y no una cadencia única.\n- **Cobertura**: piso de 80 % de líneas, sin cambios. La entrevista preguntó si se ajustaba o relajaba el piso (Q2 = B) y la persona respondió que se mantiene el 80 % y se corrige el CI (Q4 = A). El piso sigue siendo obligatorio antes de integrar un cambio a `main`.\n- **CI**: el pipeline debe verificar la cobertura de 80 % de líneas en **Angular y en el servidor**, y ejecutar lint/formato (ESLint + Prettier) como paso obligatorio antes de integrar. El workflow actual no lo cumple —`ci.yml` no ejecuta `test:server:coverage`, no fija umbral de cobertura para la app Angular ni corre `npm run lint` ni `format:check`—, así que este intent corrige el CI para que ambos gates sean efectivos, no solo declarados.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba, y este piso explícito se suma a ella.\n- **Herramientas**: `node:test` (nativo de Node) para las unitarias del servidor; Karma + Jasmine para la app Angular; Cucumber + Gherkin en español para los escenarios BDD (`features/*.feature` y `features/steps/*.ts`); ESLint + Prettier para lint y formato.\n- **Tres niveles de prueba**: escenarios BDD de comportamiento (Contratos C1–C4, estados de vista, errores RFC 9457), unitarias de Angular junto a cada servicio/componente/modelo (`*.spec.ts`) y unitarias de servidor (`server/tests/*.test.js`) con cobertura de líneas.\n- **Datos de prueba**: los modelos puros (`*.models.ts`) se prueban sin Angular, de modo que los escenarios BDD validan los adaptadores y la ACL sin navegador."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "custom",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Custom ordering - Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
      "Implementation and tests - preserve that exact ordering; do not convert it to layer-local TDD.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:41dcd72d3ef1041c6b980be2124392c8a1417883fffe71d73a4dac48909c0bea",
  "contract_sha256": "sha256:0f3707b5bc4bde18fda5b4cf1a2dbe8e3fec4c4a4b01e1e5185a6a17c012ca2c"
}
```
