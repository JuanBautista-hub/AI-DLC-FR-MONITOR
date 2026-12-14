# Plan de generación de código — u4-history-diff

## Summary

- Builds: historial Git C2/C2b, modelos/versiones, cálculo de diff y pestaña Comparar Cambios.
- Touches: `server/`, `server/tests/`, `src/app/workspace/`, `src/app/` modelos/servicios, `features/`, `package.json` y lockfile.
- Tests: escenarios BDD, unitarias Angular y Node, e integración HTTP; cobertura global 80 % comprobada en Build and Test.

## Steps

- [x] Step 1 — Escribir escenarios BDD en español para historial disponible/vacío, rutas y revisiones rechazadas, comparación base/objetivo, truncamiento y ausencia de diferencias (US2.2, US4.1, US5.1, US5.3; AC2.2.1, AC2.2.2, AC4.1.1, AC5.1.1, AC5.3.1). Ejecutarlos antes de implementar y registrar la salida Red.
- [x] Step 2 — Verificar runner/configuración existente y comandos unitarios exactos de esta Unit; conservar Cucumber, Jasmine/Karma y `node:test` existentes. No añadir configuración redundante.
- [x] Step 3 — Escribir pruebas unitarias Node para validación/canonicalización de paths, historial por path y HEAD, metadatos, archivo sin historial/repositorio, C2b (path/revisión no válidos, no alcanzables o ausentes), límites de blob/streams y errores RFC 9457 seguros; incluir integración HTTP de C2/C2b. Escribir la regresión C1 que verifica 403 y bytes intactos para `memory.md`, `aidlc-state.md` y `audit/` (BR4.1–BR4.5, BR5.1; AC5.1.2).
- [x] Step 4 — Escribir pruebas unitarias Angular para modelos/cliente, DiffEngine y ContentViewComponent: carga por path, validación de versión contra historial propio, base/objetivo de paths distintos, respuestas stale 404 sin fallback, igualdad de revisiones, historial vacío, diff inerte como texto, 1.000/1.001 líneas y corte exacto de hunks, estados accesibles de carga/error/ausencia y continuidad de Preview/Raw (US2.2, US4.1, US5.3; AC2.2.1, AC2.2.2, AC4.1.1, AC5.3.1).
- [ ] Step 5 — Ejecutar ciclos TDD Red/Green/Refactor por capa de servidor (servicio/repo Git y endpoints) y por componente Angular (modelos/cliente, DiffEngine, UI), sin relajar límites de seguridad, RFC 9457 ni objetivos de NFR. Registrar fallos Red antes de implementar y mantener pruebas verdes en cada refactor.
- [x] Step 6 — Implementar `ArtifactHistoryHandler` y C2/C2b en el backend propio; confinamiento canonical de rutas Markdown bajo `aidlc/`, revisión Git por ruta exacta alcanzable desde HEAD, spawn sin shell/argumentos separados, streams acotados, blob completo hasta `config.maxFile` (512 KiB), y errores Problem Details sin datos internos. Integrar en el enrutamiento existente sin cambiar C1 ni el motor `aidlc` (FR5.1, NFR2, BR4.1–BR4.5, BR5.1).
- [ ] Step 7 — Añadir la dependencia de producción `diff` (MIT) y los modelos C5 `VersionInfo`, `ArtifactMeta`, `DiffResult` y `DiffHunk`, más `VersionHistoryClient` y `DiffEngine`. Calcular todas las líneas, exponer como máximo las primeras 1.000 líneas lógicas y señalar `truncated`/`totalLines`; obtener cada contenido completo por su propio `(path, revision)`.
- [x] Step 8 — Extender `ContentViewComponent` con la pestaña `Comparar Cambios (Diff)`, entradas explícitas `basePath`/`baseVersion` y `targetPath`/`targetVersion`, estados accesibles y `data-testid` en controles interactivos; mantener Previa/Raw disponible y el diff como texto seguro. No implementar selector/panel de U7.
- [ ] Step 9 — Ejecutar la regresión de `server/tests/files-save.test.js`, pruebas Node/Angular/BDD de U4, builds de servidor y Angular, lint y formato sobre los archivos modificados; corregir defectos sin bajar cobertura/umbrales. Documentar pruebas no ejecutadas y motivos.
- [x] Step 10 — Actualizar el testeo/traceabilidad y documentar decisiones y pruebas en los artefactos de Code Generation; registrar en `source-manifest.json` todos los archivos de código creados/modificados/eliminados por U4, incluida la regresión C1.

## Story-to-code traceability

| Plan steps | Story / acceptance criteria | Implementación |
|---|---|---|
| 1, 3, 6 | US2.2; AC2.2.1, AC2.2.2 | Rutas C2/C2b, handler Git y estados de historial/revisión |
| 1, 4, 7, 8 | US2.2, US4.1; AC2.2.1, AC2.2.2, AC4.1.1 | Modelos, cliente, diff por paths explícitos y pestaña Diff |
| 1, 3, 6, 9 | US5.1; AC5.1.1, AC5.1.2 | Path bajo aidlc/, RFC 9457, C1 protegido con regresión 403 |
| 1, 4, 7, 8 | US5.3; AC5.3.1 | Diff permisivo, truncamiento declarado y render seguro |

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

## Assumptions

- Ninguna.
