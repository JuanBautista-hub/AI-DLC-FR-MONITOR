# Plan de generación de código — intents-activity-gap

## Summary

- Builds: listado de Intents con pipeline de fases en el detalle, visor de archivos editable y aprobaciones con todos los documentos/opciones.
- Touches: `src/app/intents/`, `src/app/pipeline/`, `src/app/approvals/`, `src/app/document/`, `server/routes.js`, `server/store.js`, `server/files.js` y pruebas relacionadas.
- Tests: regresiones Angular y BDD para fases en Intents, aprobaciones con varios documentos, visor editable y ciclos de sincronización SSE.

## Plan

1. [x] Confirmar los límites de los cambios e integrar los datos actuales: revisar las rutas, la lista de intents, el detalle con fases, las aprobaciones y el estado SSE. La persona aclaró que las fases se muestran dentro de Intents, la pestaña Pipeline no hace falta y Aprobaciones debe exponer todos sus documentos/opciones. Mantener el API local y el registro de auditoría existentes. (FR1–FR4)
2. [x] Verificar el runner existente y dejar anotados los comandos de prueba acotados; registrar como línea base 7 escenarios BDD y 239 pruebas Angular exitosas ejecutadas antes de modificar código.
3. [x] Escribir primero escenarios BDD Given/When/Then para actividad SSE y entrada raíz Angular; conservar los escenarios existentes de lista de intents. Ejecutar los escenarios antes de implementación y comprobar los casos de entrada y actividad. (FR2–FR4)
4. [x] Escribir primero las pruebas unitarias para mostrar las fases dentro de Intents, ocultar la pestaña Pipeline, presentar todos los documentos/opciones de aprobaciones y evitar broadcasts SSE en sincronizaciones sin cambios. Ejecutar las regresiones antes de cambiar esos componentes. (FR1, FR2, FR4)
5. [x] Mantener la prueba de servidor que comprueba que `/` conduce a la aplicación Angular; no enriquecer el resumen de Intents con fechas/descripción que la persona ya no pidió. (FR3)
6. [x] Conservar el listado de Intents; mostrar las fases y etapas en su detalle al lado de la lista e incrustar allí el timeline. Quitar la pestaña Pipeline del menú, sin quitar el timeline de Intents. (FR1.1–FR1.4)
7. [x] Habilitar los enlaces Angular de Actividad y Aprobaciones, mostrar el contador de pendientes y conservar todas las opciones/documentos de cada aprobación. Al abrir un documento, usar el panel lateral del visor y volver a las aprobaciones. Suprimir broadcasts SSE de sincronizaciones sin cambios. En Intents, los eventos SSE legibles/notables emiten toasts; Actividad conserva `/api/activity` como fuente del audit. (FR2.1–FR2.3, FR4.1–FR4.3)
8. [x] Cambiar la entrada `/` para abrir la experiencia Angular de Intents y conservar `/app/*` con su fallback SPA. (FR3)
9. [x] Ejecutar los escenarios BDD, las regresiones Angular y Node, la compilación de producción y la medición de cobertura sobre el conjunto completo; corregir fallos atribuibles a estos cambios sin rebajar objetivos. Confirmar el alcance trazable y documentar los archivos y resultados. (FR1–FR4)
10. [x] Visor de archivos: barra superior única con grupos e iconos, pantalla completa, zoom, marca persistente y edición con token y versión leída. Conservar el borrador por documento al cerrar o cambiar de contexto, avisar al reabrir, descartar al cancelar y dejar terminar un guardado en curso; guardar el borrador recuperado con su versión original para que el servidor detecte conflictos. (FR5.1–FR5.5)
11. [x] Corrección del loop-back 1 de Build and Test: añadir `eslint` y `prettier` como dependencias de desarrollo, con configuración mínima y scripts `npm run lint`, `npm run format:check` y `npm run format`; ejecutar el lint sobre el servidor y el formato sobre los archivos que este trabajo tocó, y corregir los hallazgos en esos archivos. Por decisión de la persona, `format:check`/`format` quedan acotados a los archivos de este cambio y el árbol completo queda en `format:check:all`/`format:all` (hoy con 42 archivos previos sin formatear); el alcance de ESLint se mantiene en el servidor y el workflow de CI no se modifica, de modo que T4 se verifica fuera de CI. `format` reutiliza la lista única de `format:check` mediante `npm run format:check -- --write`. (T4 del Testing Contract del equipo)

## Trazabilidad

| Paso | Requisitos |
|---|---|
| 1–5 | FR1–FR4 |
| 6 | FR1.1, FR1.2, FR1.3, FR1.4 |
| 7 | FR2.1, FR2.2, FR2.3, FR4.1, FR4.2, FR4.3 |
| 8 | FR3 |
| 9 | FR1–FR4 |
| 10 | FR5.1, FR5.2, FR5.3, FR5.4, FR5.5 |
| 11 | Objetivo de calidad T4 (lint y formato del equipo) |

## Archivos previstos

- Servidor: `server/routes.js`, `server/store.js`, `server/files.js` y pruebas Node de la raíz, de sincronización de aprobaciones y de guardado de documentos; no se enriquece ni se transforma la respuesta del listado de intents.
- Navegación: `src/app/app-shell/app-shell.component.ts` y su prueba.
- Intents/Pipeline: `src/app/intents/intents-view/intents-view.component.ts` incrusta `PipelineViewComponent`; fases/etapas se presentan en `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts`.
- Detalle legado: `src/app/intents/intent-detail/intent-detail.component.ts` y su prueba permanecen sin uso tras incrustar el pipeline en Intents; se corrigieron sus textos/enlace para no contradecir FR1 ni apuntar a Pipeline.
- Aprobaciones: modelos, panel, contenedor de vista, sincronización SSE del store y pruebas Angular/BDD/Node.
- Visor: `src/app/document/document-viewer/document-viewer.component.ts`, borradores en `src/app/intents/services/viewer-data.service.ts` y sus pruebas.
- BDD: `features/intents.feature`, `features/approvals.feature` y pasos asociados; un escenario separado de entrada/navegación si hace falta para probar el contrato HTTP raíz.
- Dependencias: se añaden `eslint` y `prettier` como dependencias de desarrollo (paso 11), con `eslint.config.js`, `.prettierrc.json` y `.prettierignore`; no se añaden dependencias de ejecución ni de prueba.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "bugfix",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona afirmó un enfoque mixto (Q3 = C,B):\n  escenarios BDD antes de implementar y pruebas unitarias TDD; por eso la\n  metodología es `custom` y no una cadencia única.\n- **Cobertura**: piso obligatorio de 80 % de cobertura de líneas, verificado en\n  CI antes de integrar un cambio a `main`.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la\n  `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba,\n  y este piso explícito se suma a ella.\n- **Herramientas**: pendientes de concretar al configurar CI; `node:test`\n  (nativo en Node >= 18) es la opción base para pruebas unitarias y el runner\n  BDD se elegirá junto con el pipeline."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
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
  "input_sha256": "sha256:b7c58cea15e3d504eb6484e5fbd0acf5a22a7570b4efa0f4ba09cc2e2b8e9aff",
  "contract_sha256": "sha256:6ed157023b297bde5d8d1d75028178070e41cf8819c74cfa4d67b38c40b0ac47"
}
```
