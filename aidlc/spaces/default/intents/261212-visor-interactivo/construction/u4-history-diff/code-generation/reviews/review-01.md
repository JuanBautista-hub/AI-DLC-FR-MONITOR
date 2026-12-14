## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-13T01:29:45Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/app/workspace/content-view/content-view.component.ts > `loadDiff` y `historyFailure`, líneas 189–229 | La ausencia del artefacto objetivo queda oculta cuando todavía no hay revisión que elegir. `comparing` exige las dos revisiones antes de consultar la ruta objetivo; sin una revisión objetivo solo se consulta la ruta actual y se pide seleccionar versiones. No se cumple el aviso de ausencia de AC2.2.2 (WF4, punto 6; BR4.5). La prueba de ausencia existente entrega de antemano una revisión objetivo. | Comprobar la disponibilidad de la ruta objetivo explícita sin exigir antes su revisión, o aceptar un estado explícito de ausencia del selector. Cubrir el caso sin revisión objetivo y comprobar que no se llama a C2b y que Previa/Raw siguen disponibles. | New |
| R-02 | Major | server/services/artifact-history.ts > `ArtifactHistoryHandler.versions` y `.content`, líneas 169–223 | C2 ofrece como versiones entradas que C2b rechaza permanentemente. El listado admite cambios de tipo (`--diff-filter=AMT`) y solo analiza hash, fecha y mensaje, mientras C2b exige que el objeto de esa revisión sea un archivo regular. Tras un cambio histórico de tipo, elegir la entrada produce un 404 que la UI atribuye a historial obsoleto; actualizar vuelve a ofrecer la misma entrada. Esto afecta a AC2.2.1 y BR4.3–BR4.5. | Compartir el criterio de tipo regular en la enumeración y en la lectura, conservando cambios de tipo que sí terminan en un Markdown regular. Añadir una regresión de consistencia C2/C2b con un cambio histórico de tipo. | New |
| R-03 | Major | server/services/artifact-history.ts > `canonicalArtifact`, líneas 43–55 | Historial y Diff fallan para una raíz AI-DLC válida que el visor ya admite. `applyProjectRoot` (`server/services/project.ts:135–157`) acepta como raíz una carpeta con `spaces/`, y `server/infra/config.ts:63–74` permite configurarla por `AIDLC_ROOT`. Los endpoints nuevos, en cambio, exigen que la raíz canónica coincida con `<proyecto>/aidlc`; en esas configuraciones el documento puede abrirse por C3 pero su historial se rechaza con 400 o 404. | Resolver el prefijo `aidlc/` de C2/C2b contra la raíz configurada, sin ampliar el acceso más allá de ella. Mantener separadas la ruta pública y la ruta literal del repositorio Git. Probar una raíz válida con nombre alternativo y conservar las comprobaciones de confinamiento. | New |
| R-04 | Minor | src/app/workspace/models/artifact-history.models.ts > `VersionInfo.branch`, línea 9 | El tipo compartido C5 declara `branch: string \| null`; la implementación lo hace opcional, aunque el servidor siempre lo emite. Así los consumidores Angular reciben un `undefined` adicional en el tipo y los dobles no verifican el campo. | Declarar `branch` como requerido y nullable en el modelo compartido y alinear los dobles con la respuesta real. | New |
| R-05 | Minor | package-lock.json > `node_modules/diff`, líneas 6953–6957 | `diff@9.0.0` declara BSD-3-Clause, no MIT como indican WF4 y el paso 7 del plan. BSD-3-Clause sigue cumpliendo FR5.3; la discrepancia afecta la documentación de licencia de la dependencia distribuida. | Alinear la documentación con la licencia real y conservar los avisos de licencia que correspondan en la distribución. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u4-history-diff/code-generation/unit-test-instructions.md > Comandos exactos de esta Unit, líneas 10–22 | El lanzador impidió ejecutar el comando Node acotado en esta revisión. Además, sin los artefactos de compilación, `files-save.test.js:12–13` importa `dist/server/` antes de que las instrucciones pidan compilar. La ejecución global con cobertura sí pasó ambas suites, pero no valida la receta acotada en un checkout limpio. | Publicar y verificar una receta acotada que funcione desde un checkout limpio, ya sea usando el mismo cargador de fuentes de CI o declarando la compilación previa. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm run test:server:coverage && npm test && npm run test:bdd` | 86/86 Node, 87,93 % de líneas del servidor; 362/362 Angular; 95/95 escenarios y 1.326/1.326 pasos BDD. | Verificación de construcción ejecutada con `cmd` para interpretar `&&`. Incluye C2/C2b y la regresión C1; no mide cobertura de Angular. |
| `node --require tsx/cjs --test server/tests/artifact-history.test.js server/tests/files-save.test.js` | Bloqueado por el lanzador antes de iniciar Node. | La ejecución global anterior aporta evidencia de ambas suites; no se atribuye un resultado al comando literal. |
| `npx --no-install cucumber-js features/history-diff.feature` | 7/7 escenarios, 84/84 pasos. | Verifica el historial y los resultados del diff en los escenarios existentes. |
| `ng test --watch=false` con los tres filtros de U4 documentados | 23/23 pruebas. | Los casos existentes pasan; no cubren la selección de una etapa ausente sin revisión objetivo. |
| `npm run lint`; Prettier `--check` sobre los archivos JS/TS/JSON declarados; `tsc -p tsconfig.server.json --noEmit` | Correctos. | Comprobaciones sin emisión de código. No se repitieron los builds de producción ni la cobertura Angular. |

### Summary

Las regresiones existentes pasan, pero el historial y la comparación aún presentan fallos en tres casos admitidos: una etapa objetivo sin artefacto, una revisión histórica que no es un archivo regular y una raíz AI-DLC alternativa admitida por el visor. Los hallazgos funcionales se derivan de inspección estática; no se ejecutaron pruebas de explotación.
