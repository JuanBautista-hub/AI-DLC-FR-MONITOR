# Plan de corrección del retorno a Terminal

## Summary

- Builds: carga de Terminal al regresar de Intents y transporte SSE compartido con limpieza y reconexión.
- Touches: ViewerDataService, TerminalViewComponent, transporte de eventos y pruebas focalizadas Angular/BDD.
- Tests: regresiones existentes y dos casos adicionales de reconexión durante overview pendiente, con terminación por error o respuesta anterior al corte.

## Entradas y límites

Fuente: `../../inception/requirements-analysis/requirements.md` (FR1–FR3, NFR1–NFR2), `../../inception/reverse-engineering/developer-scan.md` y CodeKB `aidlc/spaces/default/codekb/aidlc-viewer/`.

Trabajo incremental sin Units: no se crean unidades, Bolts, esquemas, migraciones, dependencias nuevas ni endpoints. No se ha confirmado aún la saturación del navegador. Se corregirá la multiplicación demostrable de conexiones sin atribuir automáticamente a ella todos los síntomas.

## Orden de trabajo

Metodología `custom`, fuente `team`. Orden exacto:

Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).

## Pasos

- [x] Step 1: Verificar runners existentes con las pruebas focalizadas ya presentes; ejecutar baseline completa Angular, BDD, servidor, lint y formato antes de cambios de aplicación. Registrar fallos preexistentes sin arreglos ajenos al bug. Mantener la rama de feature actual y el trabajo previo sin commits ni integración automática. (FR3, NFR1)
- [x] Step 2: Escribir primero `features/retorno-terminal.feature` y `features/steps/retorno-terminal.steps.ts`, con escenarios ejecutables del transporte: consumidores simultáneos comparten conexión, retirar uno no desconecta al resto y cambio de space libera el flujo anterior. Antes de implementar, añadir pruebas Red en `src/app/intents/services/viewer-data.service.spec.ts` y, si se extrae el transporte puro indicado abajo, `src/app/intents/services/shared-event-stream.spec.ts`. Ejecutar Red y conservar evidencia del fallo funcional, no de imports rotos. (FR2, FR3)
- [x] Step 3: Implementar Green y refactorizar en verde el transporte compartido propiedad de `ViewerDataService`. Extraer a `src/app/intents/services/shared-event-stream.ts` solo el ciclo de conexión puro necesario para reutilizarlo en los escenarios BDD. Compartir una conexión física `/api/events` por instancia de servicio y space entre llamadas distintas a suscripción, incluyendo Activity/Approvals y PTY que ya delegan. Mantener parseo de mensajes, reconexión nativa y errores tipados; cerrar al último consumidor y al destruir el propietario, reabrir al cambiar de space sin entregar eventos tardíos del anterior. Exponer notificación de apertura/reapertura para el consumidor Terminal sin alterar el payload de eventos backend ni usar replay ilimitado de salida PTY. (FR2, NFR2)
- [x] Step 4: Antes de tocar Terminal, escribir y ejecutar Red en `src/app/terminal/terminal-view/terminal-navigation.spec.ts` y `terminal-view.component.spec.ts`: ida/vuelta tres veces manteniendo inyector root y consumidores persistentes relevantes, datos normales y vacíos, actualización de ediciones y refresco tras reconexión. No sustituir todos los eventos por `EMPTY`/`NEVER`. Usar EventSource controlado para contar conexiones y emitir eventos, y HTTP controlado para datos; timeout de prueba de 10 segundos por caso asíncrono, no SLA de producto. Si la prueba no reproduce la cola real, declararlo. (FR1, FR2, FR3)
- [x] Step 5: Sustituir el EventSource privado de `src/app/terminal/terminal-view/terminal-view.component.ts` por las suscripciones al transporte compartido y su apertura/reapertura. Conservar la carga inicial, refresco al reconectar, filtrado de ediciones por proyecto, protección de borradores y cambios de space. Liberar suscripciones al salir sin detener el PTY ni cerrar la conexión de otros consumidores. Evitar refrescos simultáneos innecesarios en el montaje sin perder la recuperación posterior a una reconexión. Ejecutar Green y refactorizar con pruebas pasando. (FR1, FR2, NFR2)
- [x] Step 6: Ejecutar regresión focalizada, escenarios BDD y comprobación de compatibilidad de `agent-terminal.component.spec.ts`, aprobaciones y actividad. Usar navegador Chrome/Chromium disponible contra app local para observar recorrido real y solicitudes/conexiones HTTP/1.1, sin lanzar un agente ni escribir datos del usuario. Si no se puede reproducir o ejecutar esta comprobación, registrar herramienta/condición faltante y no afirmar causa raíz confirmada. Si el síntoma persiste o exige cambiar backend/otra superficie, detenerse y proponer ajuste del plan antes de ampliar el alcance. (FR1–FR3, NFR2)
- [x] Step 7: Ejecutar suites completas y cobertura del 80 % Angular/servidor, lint, formato de archivos modificados y builds. No modificar umbrales ni configs para hacerlas pasar. Configuración de runners existente reutilizada sin cambios; no instalaciones ni cambios generales de CI previstos. Los comandos completos están abajo, separados de los focalizados. (NFR1)
- [x] Step 8: Completar `code-summary.md` y `traceability.json` de esta etapa: archivos, evidencia Red/Green y antes/después, pruebas no ejecutadas y límites, decisiones y correspondencia con los cinco requisitos. Marcar casillas solo tras completar cada paso y entregar revisión del trabajo terminado. (FR3, NFR1, NFR2)

## Diseño técnico y alternativas

## Corrección solicitada: recuperación solapada

- [x] Step 9: Completar la recuperación SSE cuando una reapertura coincide con un overview pendiente. Primero escribir y ejecutar Red de dos regresiones en `src/app/terminal/terminal-view/terminal-view.component.spec.ts`: reapertura durante una petición que después falla, y reapertura durante una petición que después devuelve datos anteriores al corte. Conservar una invalidación pendiente y ejecutar una sola consulta de recuperación al finalizar la petición, tanto en error como en éxito; distinguir apertura inicial de reconexión para no duplicar la carga inicial. Limpiar esa invalidación al cambiar de space o destruir la vista, y mantener aislamiento de respuestas antiguas. Ejecutar Green, regresiones focalizadas, BDD, suites completas, lint, formato de archivos tocados, cobertura y builds; actualizar resumen y trazabilidad sin tocar los tres archivos con formato preexistente ni bajar umbrales. No repetir pasos ya realizados salvo sus verificaciones. (FR1, FR2, FR3, NFR1, NFR2)

### Alternativas consideradas

Elegido: conexión compartida con referencia a consumidores y notificación de apertura, propiedad del servicio root. Conserva API de mensajes de consumidores existentes y elimina conexiones duplicadas sin apagar sus funcionalidades.

Alternativa descartada: cerrar servicios root al salir de Intents. Interfiere con aprobaciones/recordatorios y no elimina las conexiones duplicadas entre consumidores activos.

Alternativa descartada: migrar servidor a HTTP/2 o recargar toda la página. Amplía infraestructura o enmascara el defecto y no corresponde al alcance.

El stream dedicado de recordatorios `/api/pre-construction/events` queda separado; la vista Live y otras conexiones fuera del recorrido no se migran sin evidencia de necesidad.

## Impacto

| Archivo/área | Cambio | Dependientes y riesgo |
|---|---|---|
| `src/app/intents/services/viewer-data.service.ts` | Propietario del transporte compartido y notificaciones de apertura | Intents, aprobaciones, actividad, recordatorios y PTY; riesgo transversal medio/alto |
| `src/app/intents/services/shared-event-stream.ts` | Extracción pura del ciclo de conexión para probarlo sin Angular | Nuevo módulo técnico sin persistencia ni cambios de dominio |
| `src/app/terminal/terminal-view/terminal-view.component.ts` | Reemplazar conexión independiente y preservar refresco | Archivos, árbol, borradores y carga; riesgo medio |
| Specs Angular indicadas y feature/steps nuevos | Regresiones de consumidores y navegación | No cambios a contratos backend |

No se cambian `AgentTerminalComponent`, los servicios de aprobaciones/actividad ni backend salvo que las pruebas demuestren una necesidad y se acuerde ampliar este plan. Sus pruebas existentes verificarán compatibilidad.

## Verificación completa en Build and Test

Ejecutar cada comando por separado desde la raíz:

```text
npm test
npm run test:bdd
npm run test:server
npm run lint
npm run format:check
npx ng test --watch=false --code-coverage
npm run verify:coverage
npm run test:server:coverage
npm run build:app
npm run build:server
```

Además, Prettier `--check` explícito sobre todos los archivos de aplicación/pruebas modificados, porque el script histórico de formato no cubre todos los paths.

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
      "text": "- **Methodology**: custom\n- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).\n- **Methodology evidence**: la persona confirmó el baseline en la entrevista (Q1 = A) y la postura mixta heredada de la corrección del equipo —escenarios BDD antes de implementar y pruebas unitarias TDD por unidad—; por eso la metodología sigue siendo `custom` y no una cadencia única.\n- **Cobertura**: piso de 80 % de líneas, sin cambios. La entrevista preguntó si se ajustaba o relajaba el piso (Q2 = B) y la persona respondió que se mantiene el 80 % y se corrige el CI (Q4 = A). El piso sigue siendo obligatorio antes de integrar un cambio a `main`.\n- **CI**: el pipeline debe verificar la cobertura de 80 % de líneas en **Angular y en el servidor**, y ejecutar lint/formato (ESLint + Prettier) como paso obligatorio antes de integrar. El workflow actual no lo cumple —`ci.yml` no ejecuta `test:server:coverage`, no fija umbral de cobertura para la app Angular ni corre `npm run lint` ni `format:check`—, así que este intent corrige el CI para que ambos gates sean efectivos, no solo declarados.\n- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba, y este piso explícito se suma a ella.\n- **Herramientas**: `node:test` (nativo de Node) para las unitarias del servidor; Karma + Jasmine para la app Angular; Cucumber + Gherkin en español para los escenarios BDD (`features/*.feature` y `features/steps/*.ts`); ESLint + Prettier para lint y formato.\n- **Tres niveles de prueba**: escenarios BDD de comportamiento (Contratos C1–C4, estados de vista, errores RFC 9457), unitarias de Angular junto a cada servicio/componente/modelo (`*.spec.ts`) y unitarias de servidor (`server/tests/*.test.js`) con cobertura de líneas.\n- **Datos de prueba**: los modelos puros (`*.models.ts`) se prueban sin Angular, de modo que los escenarios BDD validan los adaptadores y la ACL sin navegador."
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
  "input_sha256": "sha256:ff48bb3b9d6bbf47da83115cf4658634af58500ad3bee39885214c629d630a9b",
  "contract_sha256": "sha256:c6a69b546356a09b08ccf269f30d453599804549e7f91fd54ab896946756c612"
}
```
