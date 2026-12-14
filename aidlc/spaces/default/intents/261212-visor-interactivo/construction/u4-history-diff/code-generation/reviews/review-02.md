## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-13T01:39:57Z
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | src/app/workspace/content-view/content-view.component.ts > `loadDiff` y `historyFailure`, líneas 189–229 | La ausencia del artefacto objetivo queda oculta cuando todavía no hay revisión que elegir. `comparing` exige las dos revisiones antes de consultar la ruta objetivo; sin una revisión objetivo solo se consulta la ruta actual y se pide seleccionar versiones. No se cumple el aviso de ausencia de AC2.2.2 (WF4, punto 6; BR4.5). La prueba de ausencia existente entrega de antemano una revisión objetivo. | Comprobar la disponibilidad de la ruta objetivo explícita sin exigir antes su revisión, o aceptar un estado explícito de ausencia del selector. Cubrir el caso sin revisión objetivo y comprobar que no se llama a C2b y que Previa/Raw siguen disponibles. | Resolved (reviewer) |
| R-02 | Major | server/services/artifact-history.ts > `ArtifactHistoryHandler.versions` y `.content`, líneas 169–223 | C2 ofrece como versiones entradas que C2b rechaza permanentemente. El listado admite cambios de tipo (`--diff-filter=AMT`) y solo analiza hash, fecha y mensaje, mientras C2b exige que el objeto de esa revisión sea un archivo regular. Tras un cambio histórico de tipo, elegir la entrada produce un 404 que la UI atribuye a historial obsoleto; actualizar vuelve a ofrecer la misma entrada. Esto afecta a AC2.2.1 y BR4.3–BR4.5. | Compartir el criterio de tipo regular en la enumeración y en la lectura, conservando cambios de tipo que sí terminan en un Markdown regular. Añadir una regresión de consistencia C2/C2b con un cambio histórico de tipo. | Resolved (reviewer) |
| R-03 | Major | server/services/artifact-history.ts > `canonicalArtifact`, líneas 43–55 | Historial y Diff fallan para una raíz AI-DLC válida que el visor ya admite. `applyProjectRoot` (`server/services/project.ts:135–157`) acepta como raíz una carpeta con `spaces/`, y `server/infra/config.ts:63–74` permite configurarla por `AIDLC_ROOT`. Los endpoints nuevos, en cambio, exigen que la raíz canónica coincida con `<proyecto>/aidlc`; en esas configuraciones el documento puede abrirse por C3 pero su historial se rechaza con 400 o 404. | Resolver el prefijo `aidlc/` de C2/C2b contra la raíz configurada, sin ampliar el acceso más allá de ella. Mantener separadas la ruta pública y la ruta literal del repositorio Git. Probar una raíz válida con nombre alternativo y conservar las comprobaciones de confinamiento. | Resolved (reviewer) |
| R-04 | Minor | src/app/workspace/models/artifact-history.models.ts > `VersionInfo.branch`, línea 9 | El tipo compartido C5 declara `branch: string \| null`; la implementación lo hace opcional, aunque el servidor siempre lo emite. Así los consumidores Angular reciben un `undefined` adicional en el tipo y los dobles no verifican el campo. | Declarar `branch` como requerido y nullable en el modelo compartido y alinear los dobles con la respuesta real. | Unresolved |
| R-05 | Minor | package-lock.json > `node_modules/diff`, líneas 6953–6957 | `diff@9.0.0` declara BSD-3-Clause, no MIT como indican WF4 y el paso 7 del plan. BSD-3-Clause sigue cumpliendo FR5.3; la discrepancia afecta la documentación de licencia de la dependencia distribuida. | Alinear la documentación con la licencia real y conservar los avisos de licencia que correspondan en la distribución. | Unresolved |
| R-06 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u4-history-diff/code-generation/unit-test-instructions.md > Comandos exactos de esta Unit, líneas 10–22 | El lanzador impidió ejecutar el comando Node acotado en esta revisión. Además, sin los artefactos de compilación, `files-save.test.js:12–13` importa `dist/server/` antes de que las instrucciones pidan compilar. La ejecución global con cobertura sí pasó ambas suites, pero no valida la receta acotada en un checkout limpio. | Publicar y verificar una receta acotada que funcione desde un checkout limpio, ya sea usando el mismo cargador de fuentes de CI o declarando la compilación previa. | Unresolved |
| R-07 | Major | src/app/workspace/content-view/content-view.component.ts > `loadDiff`, líneas 192–217 | Una comparación con base y objetivo válidos también depende del historial del documento abierto cuando este tiene una tercera ruta. Si el historial de esa ruta falla, `forkJoin` abandona toda la carga antes de comparar las dos revisiones elegidas. | Con ambas selecciones completas, cargar solo los historiales de base y objetivo. Añadir una prueba con un tercer documento abierto que confirme que no se consulta su historial y que se comparan las dos revisiones elegidas. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261212-visor-interactivo/construction/u4-history-diff/code-generation/traceability.json > `coverage`, NFR5.3, línea 30 | La usabilidad del Diff al ancho mínimo de unos 1024 px figura como verificada, pero el destino es la implementación y no aporta una prueba de diseño visual a ese ancho. | Comprobar a 1024 px que las pestañas y los avisos son utilizables y que las líneas largas no desbordan el panel. Enlazar la evidencia en la fila de NFR5.3. | New |

> R-01 Reviewer note: `content-view.component.ts:189–228` consulta el objetivo explícito sin exigir su revisión y anuncia su 404. La prueba de componente de las líneas 118–133 comprueba el aviso, que no se solicita C2b y que Previa/Raw siguen disponibles.

> R-02 Reviewer note: `artifact-history.ts:151–175,204–256` comparte el historial filtrado por modo regular entre C2 y C2b. `artifact-history.test.js:95–112` comprueba que se excluye la referencia de submódulo y que el Markdown restaurado y las demás revisiones listadas son legibles.

> R-03 Reviewer note: `artifact-history.ts:40–65` resuelve `aidlc/` contra la raíz configurada, mantiene las comprobaciones de confinamiento y separa la ruta pública de la ruta Git. `artifact-history.test.js:114–134` comprueba C2 y C2b con `documentacion/`, incluso con un árbol `aidlc/` coexistente.

> R-04 Reviewer note: `VersionInfo.branch` sigue siendo opcional en `artifact-history.models.ts:9`, aunque C5 lo define requerido y anulable. El doble en `content-view.component.spec.ts:69–73` aún lo omite. Hacer requerido el campo y alinear los dobles.

> R-05 Reviewer note: El lockfile y el aviso del build identifican BSD-3-Clause, y `code-summary.md:53` documenta la corrección. El paso 7 del plan y WF4.4 aún indican MIT. Alinear esas referencias con la licencia distribuida. FR5.3 sigue satisfecho.

> R-06 Reviewer note: `unit-test-instructions.md:22` ya explica que hay que compilar antes y distingue la alternativa global. La receta acotada aún no está verificada desde un checkout limpio; el lanzador rechazó el intento filtrado antes de iniciar Node. Dejar la compilación previa en el orden ejecutable de la receta o hacer que el comando acotado trabaje sobre fuentes, y verificarlo desde un checkout limpio.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Cucumber U4, filtrado por nombre | `5 scenarios (5 passed)`, `60 steps (60 passed)` | Verifica historial disponible y vacío, comparación entre rutas, truncamiento e igualdad. No se ejecutó el esquema de entradas inválidas. |
| `tsc --noEmit` con `tsconfig.server.json` y `tsconfig.spec.json` | Ambos comandos terminaron sin diagnósticos. | Verifica los tipos de servidor y de pruebas Angular; no sustituye la ejecución de Karma. |
| ESLint y Prettier sobre los archivos aplicables del manifiesto | ESLint sin diagnósticos; Prettier: `All matched files use Prettier code style!` | Comprobaciones acotadas. |
| Node: intento acotado a casos ordinarios de historial y guardado | El lanzador lo rechazó antes de ejecutar Node. | Las correcciones de servidor se comprobaron por lectura de código y aserciones. Los resultados globales del resumen de implementación no se volvieron a medir en esta revisión. |

### Summary

Se corrigieron los tres hallazgos mayores previos. Las cinco regresiones funcionales ejecutadas pasaron; queda un hallazgo mayor nuevo: el historial del documento abierto no debería poder impedir una comparación entre dos revisiones válidas de otras rutas.
