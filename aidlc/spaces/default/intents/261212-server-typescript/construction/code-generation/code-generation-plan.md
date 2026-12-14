# Plan de generación de código — migración TypeScript del servidor

## Summary

Builds: migración completa de producción backend a TypeScript bajo `server/`, CommonJS emitido a `dist/server/`, arranque que compila antes de ejecutar y módulos por dominios con puertos/adaptadores.
Touches: fuentes backend existentes enumeradas abajo, `server.js`, `package.json`, `tsconfig.json` y configuración TypeScript de backend por definir al implementar. No se toca frontend ni se añade infraestructura.
Tests: pruebas Node existentes permanecen JavaScript; escenarios BDD y pruebas backend dirigidas a requisitos; suite backend existente verde y cobertura mínima de líneas 80 % medida en la suite ensamblada completa.

Este workflow tiene cero Units: no hay segmentos de unidad ni manifest de Units; por tanto los pasos siguientes son el plan secuencial del workflow, no una descomposición artificial en unidades. No hay historias por decisión del scope `refactor`. Cada paso se traza directamente a FR/NFR/BR aprobados.

Antes de cualquier modificación de código se medirá el baseline existente: ejecución backend disponible y cobertura existente si hay configuración capaz de medirla. El inventario confirma pruebas `node:test` bajo `server/`, BDD Cucumber y tests Angular; no afirma que ninguna prueba o cobertura se haya ejecutado. Si no existe medición de cobertura backend actualmente configurada, se documentará esa limitación, sin inventar resultado o herramienta.

## Orden de implementación

- [ ] **Step 1 — Estructura/configuración base del backend.** Inspeccionar y fijar la configuración aislada de compilación de backend para emitir CommonJS desde `server/` a `dist/server/`, conservando la configuración Angular raíz; ajustar `package.json` para compilar backend y encadenar compilación antes de `npm start`. Integrar Express 5 como adaptador de aplicación HTTP, manteniendo la compatibilidad de handlers y contratos existentes. Añadir esqueletos TypeScript de composición/puertos solo cuando se necesiten, sin mover lógica todavía. Origen: `FR1`, `NFR1`, `BR1.9`; primero baseline ya mencionado, luego escenarios BDD de compilación/arranque antes de implementación. No supone una Unit.
- [ ] **Step 2 — Adaptar pruebas al artefacto compilado y definir escenarios BDD.** Actualizar imports de las pruebas backend JavaScript existentes para consumir `dist/server/`; escribir/ajustar escenarios Gherkin para build/arranque, errores RFC 9457, contratos HTTP/SSE/MCP, seguridad, persistencia/mtime/backup y ciclo de vida FIFO PTY antes de implementar sus cambios. Mantener intacto el frontend y sus specs. Origen: `FR1.1`, `FR2`–`FR2.3`, `NFR2`–`NFR4`, `BR1.3`–`BR1.10`; BDD precede implementación y cada prueba unitaria precede al código correspondiente.
- [ ] **Step 3 — Tipar arranque, configuración, límites y adaptadores compartidos.** Migrar `server.js`, `server/app.js`, `server/config.js`, `server/db.js`, `server/lib/http.js` y `server/lib/fs-utils.js` a TypeScript; usar Express 5 en el adaptador HTTP del arranque sin cambiar los contratos de los handlers; resolver contratos de tipos reales, incluido `readBody`, y conservar compatibilidad CommonJS, dinámicos MCP y `node-pty`. Añadir primero las pruebas unitarias pertinentes en los archivos `.test.js` existentes. Origen: `FR1`, `NFR1`, `NFR3`, `NFR4`, `BR1.9`, `BR1.10`.
- [ ] **Step 4 — Separar persistencia, proyecto y archivos.** Migrar `server/aidlc.js`, `server/project.js`, `server/files.js` a servicios de dominio sobre puertos/adaptadores de persistencia/filesystem; conservar rutas seguras, formatos y ubicación, backup y conflicto `mtime`. Primero sus pruebas unitarias/regresión, luego implementación. Origen: `FR2.2`, `NFR3`, `NFR4`, `BR1.2`, `BR1.3`.
- [ ] **Step 5 — Separar aprobaciones, actividad, store y watcher.** Migrar `server/approvals.js`, `server/approval-history.js`, `server/activity.js`, `server/store.js` y `server/watcher.js`; separar responsabilidades sin cambiar historial durable, orden de consultas, notificaciones ni SSE. Prueba unitaria antes de cada cambio lógico. Origen: `FR2`, `FR2.3`, `NFR3`, `BR1.1`, `BR1.7`.
- [ ] **Step 6 — Separar IA y terminal por servicio/puerto/adaptador.** Migrar `server/ai.js` y `server/agent.js`; separar configuración/secretos, selección de contexto, proveedor/reintentos/streaming y ciclo PTY. Mantener eventos SSE, autorización, buffer, FIFO y stop-drain. Añadir primero pruebas unitarias para éxito y errores/edge cases de cada componente afectado. Origen: `FR2.1`, `FR2.3`, `NFR3`, `NFR4`, `BR1.5`, `BR1.6`, `BR1.8`.
- [ ] **Step 7 — Router por dominio, MCP y ensamblaje final.** Migrar `server/routes.js` y `server/mcp.js`; adelgazar el router, conectar handlers de dominio mediante interfaces y compartir servicios con MCP. Todas las respuestas de error de API, incluso rutas previamente existentes, se mapean en el límite HTTP a RFC 9457 `application/problem+json`, con status compatible y sin secretos; preservar éxitos, rutas, métodos, autorización, herramientas y resultados MCP. Primero pruebas y escenarios de contrato; luego refactor de implementación. Origen: `FR2`, `FR2.1`–`FR2.3`, `NFR3`, `NFR4`, `BR1.1`, `BR1.4`, `BR1.5`, `BR1.7`.
- [ ] **Step 8 — Retirar producción JavaScript antigua, validar y documentar.** Eliminar fuentes de producción `.js`/`.d.ts` de `server/` solo después de migrar sus implementaciones y consumidores; mantener los `server/**/*.test.js`. Verificar build, arranque, suite backend completa, BDD aplicable, interoperabilidad y ESLint + Prettier; Build and Test mide 80 % sobre toda la suite ensamblada, nunca sobre subconjunto. No rebajar baseline ni umbral. Origen: `FR1`, `FR1.1`, `NFR1`–`NFR4`, `BR1.9`, `BR1.10`.

## Archivos fuente de producción previstos para migración

Inventario inspeccionado: `server.js`; `server/agent.js`, `server/aidlc.js`, `server/activity.js`, `server/ai.js`, `server/approval-history.js`, `server/approvals.js`, `server/app.js`, `server/config.js`, `server/db.js`, `server/files.js`, `server/mcp.js`, `server/project.js`, `server/routes.js`, `server/store.js`, `server/watcher.js`, `server/lib/fs-utils.js`, `server/lib/http.js`. También se inspeccionaron declaraciones existentes `server/activity.d.ts`, `server/approval-history.d.ts`, `server/approvals.d.ts`, `server/lib/http.d.ts`; resolverlas mediante tipos fuente compatibles, no mantener declaraciones contradictorias. Los archivos de producción `.js` migrados dejan de ser fuentes ejecutables; su destino será `.ts` bajo `server/`. `server.js` pasa a ser TypeScript dentro de `server/` y se ejecuta la salida `dist/server.js` conforme a la configuración elegida.

Cambios de configuración planeados: `package.json`, `tsconfig.json` (solo separación de opciones Angular/backend si resulta necesaria) y posible configuración dedicada de compilación backend. No se inventa ni añade dependencia de producción sin justificarla en el cambio aprobado.

## Archivos de pruebas identificados

Pruebas backend Node existentes inspeccionadas por inventario: `server/activity.test.js`, `server/ai.test.js`, `server/aidlc.test.js`, `server/approval-history.test.js`, `server/approvals.test.js`, `server/files-save.test.js`, `server/project.test.js`, `server/routes-intents.test.js`, `server/routes.test.js`, `server/store-sync.test.js`. Se mantienen JavaScript y se ajustan sus imports al artefacto compilado cuando corresponda. BDD existente usa `features/**/*.feature` y steps en `features/steps/`; los escenarios concretos a cambiar/añadir se decidirán después de inspeccionar esos archivos durante la implementación, no se da por hecho un nombre de escenario. No se planean cambios a pruebas Angular.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).",
  "scope": "refactor",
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
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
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
  "input_sha256": "sha256:76b86669912511ffc3c9846830a807e38aac4127531ad8e98c85959650647d57",
  "contract_sha256": "sha256:1b552f72d231c120139ece7136a3a14ca44ce7d463f92d9777ef257c1af50e05"
}
```
