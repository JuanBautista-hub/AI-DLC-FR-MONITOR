# Mapa de dependencias externas — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/delivery-planning/bolt-plan.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/delivery-planning/delivery-planning-questions.md` (Q5 = A)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-dependency.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/units-generation/unit-of-work-story-map.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/domain-design/components.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/stories.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/refined-mockups/mockups.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`

## Resumen

**No hay dependencias externas bloqueantes** (Q5 = A): no hay APIs de terceros, equipos externos, aprobaciones regulatorias ni ventanas de disponibilidad de datos en el alcance (`scope-document.md`, `requirements.md`). El proyecto es local y se ejecuta en la máquina de desarrollo con `npm start` en `127.0.0.1:5600`.

Las únicas dependencias con calendario o disponibilidad local son el propio servidor del visor y el navegador Chrome/Edge para la base E2E; ninguna bloquea los Bolts de runtime (Bolts 1, 2 y 4).

## Mapa de elementos condicionados → Bolts

| Elemento / dependencia | Tipo | Propietario | Tiempo o requisito | Bolt(s) que lo consume(n) | Plan si se retrasa o falta |
|---|---|---|---|---|---|
| Servidor local del visor (`npm start`; Node >= 18; `node-pty`; puerto `127.0.0.1:5600` o `PORT`) | Local (misma máquina) | La propia persona operadora | Inmediato; se arranca al verificar cada Bolt | Bolt 1 (base), y lo usan Bolt 2 y Bolt 4 para la demo/verificación | Recompilar con `npm start`; si `node-pty` no está disponible, la UI degrada con `available: false` sin romper el servidor (`components.md`, `TerminalSession`). |
| Navegador Chrome/Edge local + `@playwright/test` (devDependency añadida en U4) | Local (misma máquina) | La propia persona operadora | Se añade en Bolt 3 (U4); ejecución local | Bolt 3 (`u4-e2e-playwright`); protección posterior de Bolt 4 | Si falta el navegador o el servidor, la suite E2E falla con causa clara (FR8.2/AC8.1.2) y los Bolts de runtime continúan; Playwright no se ejecuta en CI en esta versión (FR8.3). |
| Checkpoints de construcción y gate de aprobación de etapa (walking skeleton y cada Unit) | Interno (decisión humana) | La persona operadora | En cada Bolt; el walking skeleton tiene checkpoint propio (skeleton-on) | Todos los Bolts | No se avanza al siguiente Bolt sin aplicar el checkpoint/verificación correspondiente; es una pausa prevista, no un retraso externo. |
| Aprobación humana del comando de verificación de construcción | Interno (decisión humana) | La persona operadora | Antes de iniciar Construction (esta etapa, `verification-command.txt`) | Todos los Bolts (se reutiliza en cada checkpoint Unit/batch) | Queda un comando pendiente de decidir; el primer checkpoint lo pide antes de verificar. |
| APIs de terceros / equipos externos / aprobaciones regulatorias / ventanas de datos | Externo (declarado fuera de alcance) | — | No aplica | Ninguno | No hay ninguno en el alcance aprobado; si apareciera uno se añadiría a este mapa y se reevaluaría el Bolt afectado. |

## Notas por Bolt

- **Bolt 1 (`b1-terminal-skeleton`)**: requiere el servidor local y `node-pty` reales (no mocks) para el walking skeleton; es la única dependencia que puede impedir la demo real del slice, y su ausencia se trata con el estado `available: false` y el aviso de la UI, no con un bloqueo de código.
- **Bolt 2 (`b2-header-context`)**: sin dependencias externas nuevas; consume el servidor local ya necesario para Bolt 1 y `aidlc-state.md`/árbol del intent (datos locales del proyecto).
- **Bolt 3 (`b3-e2e-playwright`)**: es el único que depende del navegador local Chrome/Edge y de la instalación de `@playwright/test`; por diseño es un entregable no-runtime que no altera el workflow de CI (`contract-summary.md` C6).
- **Bolt 4 (`b4-window-tools`)**: sin dependencias externas nuevas; usa `@xterm/xterm` y addons ya presentes en `package.json` y APIs del navegador con degradación explícita (portapapeles, Picture-in-Picture).

## Supuestos y puntos abiertos heredados

- `[assumption]` El contrato de eventos y el manejo del PTY se mantienen estables al añadir la allowlist en `/api/agent/start` (`requirements.md`); a validar en diseño/construcción y demostrado en Bolt 1.
- `[assumption]` El módulo `os` de Node y `localStorage` están disponibles en el entorno local Windows con Node >= 18 (`requirements.md`); a validar en Bolt 1/Bolt 2.
- `[assumption]` Las pruebas E2E base con Playwright pueden ejecutarse localmente sin servicios externos ni navegador adicional no disponible (`requirements.md`); a validar en Bolt 3.
- `[assumption]` `aidlc-state.md` y el estado del intent exponen información suficiente para detectar Gates pendientes y su artefacto asociado; si no, aplica el fallback "Gate no detectado" y el modo manual (`requirements.md`); a validar en Bolt 2.
- `[assumption]` Confirmar el estado de formato/lint preexistente al construir, porque `main` conserva el workflow anterior hasta integrar el PR (`requirements.md`, `team-practices.md`); no es dependencia externa, es una comprobación local en el primer Bolt.
