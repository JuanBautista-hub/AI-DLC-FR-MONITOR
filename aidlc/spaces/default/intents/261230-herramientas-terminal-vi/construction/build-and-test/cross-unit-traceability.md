# Trazabilidad cruzada final — Build and Test

## Fuentes

- `aidlc engine sensor-traceability --stage build-and-test` (salida completa capturada el 2027-01-01, `pass: true`, `uncovered: []`)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/code-generation/traceability.json`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u2-header-context/code-generation/traceability.json`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u3-window-tools/code-generation/traceability.json`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u4-e2e-playwright/code-generation/traceability.json`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`, `inception/contract-design/contract-summary.md`

## Veredicto de la puerta de cobertura cruzada

**Veredicto: PASS** — `pass: true`, `uncovered: []`. Todos los IDs rastreados por esta ejecución (requisitos funcionales, requisitos no funcionales y criterios de aceptación) están cubiertos por al menos una unidad/archivo construido o marcado `N/A` con motivo; no hay elementos sin cubrir ni entregas cruzadas pendientes (`handed_off` vacío).

- Requisitos funcionales cubiertos: **32/32**
- Requisitos no funcionales cubiertos: **6/6** (NFR1–NFR6)
- Criterios de aceptación cubiertos: **71/71**
- Elementos sin cubrir: **0**
- Handed-off sin construir: **0**

## Cobertura por ID

### Requisitos funcionales (FR)

| ID | Cubierto | Owning stage / Unit | Target file(s) | Cobertura a través de |
|---|---|---|---|---|
| FR1.1 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-launcher-policy.ts`<br>`server/routes/terminal-routes.ts`<br>`server/tests/terminal-launcher-policy.test.js` | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.1.7 |
| FR1.2 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-launcher-policy.ts`<br>`server/routes/terminal-routes.ts`<br>`server/tests/terminal-launcher-policy.test.js` | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.1.7 |
| FR1.3 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-launcher-policy.ts`<br>`server/routes/terminal-routes.ts`<br>`server/tests/terminal-launcher-policy.test.js`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-feedback.component.ts`<br>`src/app/terminal/terminal-view/terminal-api-client.service.ts`<br>`src/app/terminal/terminal-view/launcher-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts` | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.1.7, AC1.2.1, AC1.2.2, AC1.2.3, AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5 |
| FR1.4 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-launcher-policy.ts`<br>`server/routes/terminal-routes.ts`<br>`server/tests/terminal-launcher-policy.test.js` | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.1.7 |
| FR2.1 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/launcher-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-feedback.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts` | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5 |
| FR2.2 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/launcher-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-feedback.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts` | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5 |
| FR2.3 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/launcher-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-feedback.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/terminal-preferences.store.ts`<br>`src/app/terminal/terminal-view/terminal-preferences.models.ts` | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5, AC6.1.1, AC6.1.2, AC6.1.3 |
| FR2.4 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `src/app/terminal/terminal-view/launcher-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-feedback.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/quick-command-bar.component.ts` | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5, AC4.2.1, AC4.2.2, AC4.2.3 |
| FR3.1 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-metrics.ts`<br>`src/app/terminal/terminal-view/system-status-chip.component.ts` | AC3.1.1, AC3.1.2, AC3.1.3 |
| FR3.2 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-metrics.ts`<br>`src/app/terminal/terminal-view/system-status-chip.component.ts` | AC3.1.1, AC3.1.2, AC3.1.3 |
| FR3.3 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-context.ts`<br>`src/app/terminal/terminal-view/agent-terminal-header.component.ts`<br>`src/app/terminal/terminal-view/gate-chip-group.component.ts`<br>`src/app/terminal/terminal-view/terminal-header.models.ts` | AC3.2.1, AC3.2.2, AC3.2.3, AC3.2.4, AC3.2.5 |
| FR3.4 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-context.ts`<br>`src/app/terminal/terminal-view/agent-terminal-header.component.ts`<br>`src/app/terminal/terminal-view/gate-chip-group.component.ts`<br>`src/app/terminal/terminal-view/terminal-header.models.ts`<br>`src/app/terminal/terminal-view/review-artifact-button.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC3.2.1, AC3.2.2, AC3.2.3, AC3.2.4, AC3.2.5, AC3.3.1, AC3.3.2, AC3.3.3 |
| FR3.5 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-context.ts`<br>`src/app/terminal/terminal-view/agent-terminal-header.component.ts`<br>`src/app/terminal/terminal-view/gate-chip-group.component.ts`<br>`src/app/terminal/terminal-view/terminal-header.models.ts`<br>`src/app/terminal/terminal-view/review-artifact-button.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC3.2.1, AC3.2.2, AC3.2.3, AC3.2.4, AC3.2.5, AC3.3.1, AC3.3.2, AC3.3.3 |
| FR4.1 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/waiting-notice-bar.component.ts`<br>`src/app/terminal/terminal-view/terminal-header.models.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/quick-command-bar.component.ts` | AC4.1.1, AC4.1.2, AC4.1.3, AC4.1.4, AC4.2.1, AC4.2.2, AC4.2.3 |
| FR4.2 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-context.ts`<br>`src/app/terminal/terminal-view/agent-terminal-header.component.ts`<br>`src/app/terminal/terminal-view/gate-chip-group.component.ts`<br>`src/app/terminal/terminal-view/terminal-header.models.ts`<br>`src/app/terminal/terminal-view/waiting-notice-bar.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC3.2.1, AC3.2.2, AC3.2.3, AC3.2.4, AC3.2.5, AC4.1.1, AC4.1.2, AC4.1.3, AC4.1.4 |
| FR4.3 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/waiting-notice-bar.component.ts`<br>`src/app/terminal/terminal-view/terminal-header.models.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC4.1.1, AC4.1.2, AC4.1.3, AC4.1.4 |
| FR4.4 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/quick-command-bar.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC4.2.1, AC4.2.2, AC4.2.3 |
| FR5.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/terminal-search-bar.component.ts` | AC5.1.1, AC5.1.2, AC5.1.3 |
| FR5.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/terminal-window-tools.models.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC5.2.1, AC5.2.2, AC5.2.3 |
| FR5.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-search-bar.component.ts` | AC5.3.1, AC5.3.2, AC5.3.3 |
| FR6.1 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/launcher-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-feedback.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/terminal-preferences.store.ts`<br>`src/app/terminal/terminal-view/terminal-preferences.models.ts` | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5, AC6.1.1, AC6.1.2, AC6.1.3 |
| FR6.2 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.models.ts`<br>`src/app/terminal/terminal-view/terminal-preferences.store.ts` | AC6.2.1, AC6.2.2, AC6.2.3, AC6.2.4 |
| FR6.3 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.store.ts`<br>`src/app/terminal/terminal-view/terminal-preferences.models.ts` | AC6.1.1, AC6.1.2, AC6.1.3, AC6.2.1, AC6.2.2, AC6.2.3, AC6.2.4 |
| FR6.4 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.store.ts`<br>`src/app/terminal/terminal-view/terminal-preferences.models.ts` | AC6.1.1, AC6.1.2, AC6.1.3, AC6.2.1, AC6.2.2, AC6.2.3, AC6.2.4 |
| FR7.1 | Sí | build-and-test / `u1-terminal-skeleton`, `u3-window-tools` | `src/app/terminal/terminal-view/launcher-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/terminal-feedback.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/agent-terminal-header.component.ts` | AC2.1.1, AC2.1.2, AC2.1.3, AC2.1.4, AC2.1.5, AC7.1.1, AC7.1.2, AC7.1.3, AC7.1.4, AC7.1.5 |
| FR7.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/window-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-xterm-area.component.ts`<br>`src/app/terminal/terminal-view/more-commands-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC7.2.1, AC7.2.2, AC7.2.3, AC7.2.4, AC7.2.5, AC7.2.6, AC7.3.1, AC7.3.2 |
| FR7.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/more-commands-menu.component.ts`<br>`src/app/terminal/terminal-view/terminal-window.component.ts` | AC7.3.1, AC7.3.2 |
| FR7.4 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` | AC7.4.1, AC7.4.2, AC7.4.3 |
| FR7.5 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts`<br>`src/app/terminal/terminal-view/agent-terminal-header.component.ts` | AC7.5.1, AC7.5.2 |
| FR8.1 | Sí | build-and-test / `u4-e2e-playwright` | `e2e/tests/terminal-critical-flow.spec.ts`<br>`e2e/helpers/prerequisites.ts`<br>`playwright.config.ts`<br>`package.json` | AC8.1.1, AC8.1.2, AC8.1.3, AC8.1.4 |
| FR8.2 | Sí | build-and-test / `u4-e2e-playwright` | `e2e/tests/terminal-critical-flow.spec.ts`<br>`e2e/helpers/prerequisites.ts`<br>`playwright.config.ts`<br>`package.json` | AC8.1.1, AC8.1.2, AC8.1.3, AC8.1.4 |
| FR8.3 | Sí | build-and-test / `u4-e2e-playwright` | `e2e/tests/terminal-critical-flow.spec.ts`<br>`e2e/helpers/prerequisites.ts`<br>`playwright.config.ts`<br>`package.json` | AC8.1.1, AC8.1.2, AC8.1.3, AC8.1.4 |

### Requisitos no funcionales (NFR)

| ID | Cubierto | Owning stage / Unit | Target file(s) / detalle | Cobertura a través de |
|---|---|---|---|---|
| NFR1 | Sí | build-and-test / `u1-terminal-skeleton`, `u4-e2e-playwright` | `server/services/terminal-launcher-policy.ts`<br>`server/routes/terminal-routes.ts`<br>`server/tests/terminal-launcher-policy.test.js`<br>`e2e/tests/terminal-critical-flow.spec.ts`<br>`e2e/helpers/prerequisites.ts`<br>`playwright.config.ts`<br>`package.json` | AC1.1.1, AC1.1.2, AC1.1.3, AC1.1.4, AC1.1.5, AC1.1.6, AC1.1.7, AC8.1.1, AC8.1.2, AC8.1.3, AC8.1.4 |
| NFR2 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context`, `u3-window-tools`, `u4-e2e-playwright` | u1-terminal-skeleton: NFR2.1, u1-terminal-skeleton: NFR2.2, u1-terminal-skeleton: NFR2.3, u1-terminal-skeleton: NFR2.4, u1-terminal-skeleton: NFR2.5, u1-terminal-skeleton: NFR2.6, u2-header-context: NFR2.1, u2-header-context: NFR2.2, u2-header-context: NFR2.3, u2-header-context: NFR2.4, u2-header-context: NFR2.5, u2-header-context: NFR2.6, u2-header-context: NFR2.7, u3-window-tools: NFR2.1, u3-window-tools: NFR2.2, u3-window-tools: NFR2.3, u3-window-tools: NFR2.4, u3-window-tools: NFR2.5, u3-window-tools: NFR2.6, u3-window-tools: NFR2.7, u3-window-tools: NFR2.8, u4-e2e-playwright: NFR2.1, u4-e2e-playwright: NFR2.5, u4-e2e-playwright: NFR2.2, u4-e2e-playwright: NFR2.3, u4-e2e-playwright: NFR2.4 | u1-terminal-skeleton: NFR2.1, u1-terminal-skeleton: NFR2.2, u1-terminal-skeleton: NFR2.3, u1-terminal-skeleton: NFR2.4, u1-terminal-skeleton: NFR2.5, u1-terminal-skeleton: NFR2.6, u2-header-context: NFR2.1, u2-header-context: NFR2.2, u2-header-context: NFR2.3, u2-header-context: NFR2.4, u2-header-context: NFR2.5, u2-header-context: NFR2.6, u2-header-context: NFR2.7, u3-window-tools: NFR2.1, u3-window-tools: NFR2.2, u3-window-tools: NFR2.3, u3-window-tools: NFR2.4, u3-window-tools: NFR2.5, u3-window-tools: NFR2.6, u3-window-tools: NFR2.7, u3-window-tools: NFR2.8, u4-e2e-playwright: NFR2.1, u4-e2e-playwright: NFR2.5, u4-e2e-playwright: NFR2.2, u4-e2e-playwright: NFR2.3, u4-e2e-playwright: NFR2.4 |
| NFR3 | Sí | build-and-test / `u1-terminal-skeleton` | u1-terminal-skeleton: NFR3.1, u1-terminal-skeleton: NFR3.2, u1-terminal-skeleton: NFR3.3, u1-terminal-skeleton: NFR3.4 | u1-terminal-skeleton: NFR3.1, u1-terminal-skeleton: NFR3.2, u1-terminal-skeleton: NFR3.3, u1-terminal-skeleton: NFR3.4 |
| NFR4 | Sí | build-and-test / `u1-terminal-skeleton` | u1-terminal-skeleton: NFR4.1, u1-terminal-skeleton: NFR4.2, u1-terminal-skeleton: NFR4.3, u1-terminal-skeleton: NFR4.4 | u1-terminal-skeleton: NFR4.1, u1-terminal-skeleton: NFR4.2, u1-terminal-skeleton: NFR4.3, u1-terminal-skeleton: NFR4.4 |
| NFR5 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context`, `u3-window-tools` | u1-terminal-skeleton: NFR5.1, u1-terminal-skeleton: NFR5.2, u1-terminal-skeleton: NFR5.3, u1-terminal-skeleton: NFR5.4, u1-terminal-skeleton: NFR5.5, u1-terminal-skeleton: NFR5.6, u2-header-context: NFR5.1, u2-header-context: NFR5.2, u2-header-context: NFR5.3, u2-header-context: NFR5.4, u3-window-tools: NFR5.1, u3-window-tools: NFR5.2, u3-window-tools: NFR5.3, u3-window-tools: NFR5.4 | u1-terminal-skeleton: NFR5.1, u1-terminal-skeleton: NFR5.2, u1-terminal-skeleton: NFR5.3, u1-terminal-skeleton: NFR5.4, u1-terminal-skeleton: NFR5.5, u1-terminal-skeleton: NFR5.6, u2-header-context: NFR5.1, u2-header-context: NFR5.2, u2-header-context: NFR5.3, u2-header-context: NFR5.4, u3-window-tools: NFR5.1, u3-window-tools: NFR5.2, u3-window-tools: NFR5.3, u3-window-tools: NFR5.4 |
| NFR6 | Sí | build-and-test / `u4-e2e-playwright` | u4-e2e-playwright: NFR6.2 | u4-e2e-playwright: NFR6.2 |

### Criterios de aceptación (AC)

| ID | Cubierto | Owning stage / Unit | Target file(s) |
|---|---|---|---|
| AC1.1.1 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-launcher-policy.ts` |
| AC1.1.2 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-launcher-policy.ts` |
| AC1.1.3 | Sí | build-and-test / `u1-terminal-skeleton` | `server/routes/terminal-routes.ts` |
| AC1.1.4 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-launcher-policy.ts` |
| AC1.1.5 | Sí | build-and-test / `u1-terminal-skeleton` | `server/tests/terminal-launcher-policy.test.js` |
| AC1.1.6 | Sí | build-and-test / `u1-terminal-skeleton` | `server/routes/terminal-routes.ts` |
| AC1.1.7 | Sí | build-and-test / `u1-terminal-skeleton` | `server/routes/terminal-routes.ts` |
| AC1.2.1 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC1.2.2 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-feedback.component.ts` |
| AC1.2.3 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-api-client.service.ts` |
| AC2.1.1 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/launcher-menu.component.ts` |
| AC2.1.2 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC2.1.3 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC2.1.4 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-feedback.component.ts` |
| AC2.1.5 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC3.1.1 | Sí | build-and-test / `u1-terminal-skeleton` | `server/services/terminal-metrics.ts` |
| AC3.1.2 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/system-status-chip.component.ts` |
| AC3.1.3 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/system-status-chip.component.ts` |
| AC3.2.1 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-context.ts`<br>`src/app/terminal/terminal-view/agent-terminal-header.component.ts` |
| AC3.2.2 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/gate-chip-group.component.ts` |
| AC3.2.3 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/gate-chip-group.component.ts` |
| AC3.2.4 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/terminal-header.models.ts` |
| AC3.2.5 | Sí | build-and-test / `u1-terminal-skeleton`, `u2-header-context` | `server/services/terminal-context.ts`<br>`src/app/terminal/terminal-view/gate-chip-group.component.ts` |
| AC3.3.1 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/review-artifact-button.component.ts` |
| AC3.3.2 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC3.3.3 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/review-artifact-button.component.ts` |
| AC4.1.1 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/waiting-notice-bar.component.ts` |
| AC4.1.2 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/terminal-header.models.ts` |
| AC4.1.3 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC4.1.4 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/waiting-notice-bar.component.ts` |
| AC4.2.1 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/quick-command-bar.component.ts` |
| AC4.2.2 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/quick-command-bar.component.ts` |
| AC4.2.3 | Sí | build-and-test / `u2-header-context` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC5.1.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC5.1.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-search-bar.component.ts` |
| AC5.1.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-search-bar.component.ts` |
| AC5.2.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC5.2.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window-tools.models.ts` |
| AC5.2.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC5.3.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC5.3.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC5.3.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-search-bar.component.ts` |
| AC6.1.1 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.store.ts` |
| AC6.1.2 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.models.ts` |
| AC6.1.3 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.models.ts` |
| AC6.2.1 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.models.ts` |
| AC6.2.2 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.models.ts` |
| AC6.2.3 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.store.ts` |
| AC6.2.4 | Sí | build-and-test / `u1-terminal-skeleton` | `src/app/terminal/terminal-view/terminal-preferences.models.ts` |
| AC7.1.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/agent-terminal-header.component.ts` |
| AC7.1.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.1.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.1.4 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.1.5 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/agent-terminal-header.component.ts` |
| AC7.2.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/window-menu.component.ts` |
| AC7.2.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/window-menu.component.ts` |
| AC7.2.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC7.2.4 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC7.2.5 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC7.2.6 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-xterm-area.component.ts` |
| AC7.3.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/more-commands-menu.component.ts` |
| AC7.3.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.4.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.4.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.4.3 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.5.1 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/terminal-window.component.ts` |
| AC7.5.2 | Sí | build-and-test / `u3-window-tools` | `src/app/terminal/terminal-view/agent-terminal-header.component.ts` |
| AC8.1.1 | Sí | build-and-test / `u4-e2e-playwright` | `e2e/tests/terminal-critical-flow.spec.ts` |
| AC8.1.2 | Sí | build-and-test / `u4-e2e-playwright` | `e2e/helpers/prerequisites.ts` |
| AC8.1.3 | Sí | build-and-test / `u4-e2e-playwright` | `playwright.config.ts` |
| AC8.1.4 | Sí | build-and-test / `u4-e2e-playwright` | `package.json` |

## Elementos sin cubrir

Ninguno (`uncovered: []`). No hay filas `handed_off` pendientes: los criterios transferidos entre unidades durante el diseño quedaron construidos y rastreados por la unidad destino (por ejemplo, AC3.1.1 en `u1-terminal-skeleton` y los criterios de US5/US7.2–7.5 en `u3-window-tools`).

## Observaciones

- La puerta se apoya en los `traceability.json` de Code Generation de las cuatro unidades y en el rastreo del motor sobre el registro del intent; el veredicto no depende de una comprobación manual del conductor.
- Todas las filas cubiertas apuntan a archivos existentes del proyecto; no se detectaron huérfanos ni IDs `N/A` sin motivo.
