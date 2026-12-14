# Functional Spec — u4-history-diff

> Unit `u4-history-diff` (`service` + UI). Implementa US2.2, parte de US4.1, US5.1 y US5.3.
> Criterios asignados: AC2.2.1, AC2.2.2, AC4.1.1, AC5.1.1 y AC5.3.1.
> Fuentes: `unit-of-work.md`, `unit-of-work-story-map.md`, `stories.md`, `requirements.md`, `components.md`, `contract-summary.md` C2/C2b/C5 y decisión Q1 de esta etapa.

## Alcance

Implementar en el backend propio C2 `GET /api/artifact/history` y C2b `GET /api/artifact/content`, el cliente Angular `VersionHistoryClient`, `DiffEngine` y la pestaña central Diff en `ContentViewComponent`. No modificar el motor `aidlc` ni cambiar los contratos C2/C2b acordados. `ToolsPanelComponent` y la experiencia del selector de historial/etapa son propiedad de U7; U4 recibe sus parámetros de base/objetivo.

## Contratos consumidos

- **C2**: recibe `path`; entrega `meta`, `branch` y `versions` desde el historial Git del workspace.
- **C2b**: recibe `path` y `revision`; entrega el contenido histórico de ese artefacto.
- Errores HTTP usan RFC 9457 (`application/problem+json`); códigos/shape conservan C2/C2b.
- El endpoint se limita a archivos Markdown regulares bajo `aidlc/`; el path canónico debe permanecer dentro de esa raíz.
- **C1 / AC5.1.2 compartido**: U4 no cambia el guardado existente. Para que la cobertura de U4 no dependa solo del traspaso a U3, su entrega agrega o ejecuta una regresión en `server/tests/files-save.test.js` que intenta guardar un `memory.md`, un `aidlc-state.md` y un archivo `audit/`, comprueba `403` y verifica que el contenido original siga intacto. U3 verifica en Angular que el borrador se conserva al recibir 403.

## Flujos

### WF1 — Cargar historial y metadatos

1. Al abrir la pestaña `Comparar Cambios (Diff)` para un Markdown, `VersionHistoryClient` solicita C2 con la ruta actual.
2. `ArtifactHistoryHandler` normaliza/valida la ruta y comprueba que el archivo regular existe dentro de `aidlc/` antes de invocar Git.
3. El handler deriva `ArtifactMeta` de los segmentos de path: intent, etapa y Unit si la ruta está dentro de `construction/<unit>/`; obtiene `branch` del repositorio activo.
4. Retorna versiones del path exacto, alcanzables desde HEAD, más recientes primero. Cada `VersionInfo.id`, `revision` y `commit` usa el hash completo.
5. La ruta es validada en backend aun si el cliente la filtró; no se usa shell para construir la orden Git y el argumento de path sigue a `--`.

### WF2 — Archivo existente sin historial

1. Si el archivo existe pero no tiene commits Git del path, responder `200` con `meta`, `branch` y `versions: []`.
2. Si no hay repositorio, `branch=null` y `versions: []`.
3. `ContentViewComponent` conserva el documento y muestra “Sin historial Git disponible”; no confunde este caso con un archivo ausente.
4. Si el path no existe, responder `404` con RFC 9457.

**Q1 resuelta:** La persona eligió mostrar historial vacío con aviso para un archivo existente sin revisiones. `.gitignore` excluye algunos datos de runtime, por lo que Git no cubre todos los paths posibles de `aidlc/`.

### WF3 — Obtener el contenido de una revisión

1. Ante una selección de versiones, `VersionHistoryClient` solicita C2b por cada revisión requerida.
2. `ArtifactHistoryHandler` valida el mismo path permitido y exige una revisión Git válida, alcanzable y que contenga ese path.
3. Antes de `git show`, consulta el tamaño del blob con `git cat-file -s <revision>:<path>` y lo compara en bytes con el límite existente `config.maxFile` (512 KiB). El proceso de lectura usa `maxBuffer <= config.maxFile`; no puede emitir contenido ilimitado.
4. C2b solo responde `200` con el contenido completo. Si el blob excede 512 KiB, responde `400 application/problem+json` con un mensaje seguro indicando que esa revisión supera el límite de lectura y no puede compararse; no recorta ni entrega contenido parcial. Path/tipo/revisión inválidos también responden 400; artefacto/revisión ausente responde 404.
5. No se sustituye una revisión ausente ni una sobredimensionada por el contenido actual del archivo.

### WF4 — Calcular y mostrar Diff

1. El selector que pertenece a U7 envía `basePath`, `baseVersion`, `targetPath` y `targetVersion` a la superficie Diff de `ContentViewComponent`. Para comparar etapas, U7 resuelve el artefacto objetivo en la etapa elegida y proporciona su ruta explícita; U4 no adivina identidad por nombre de archivo.
2. `DiffEngine` verifica que cada `(path, version)` pertenezca al historial ya cargado de ese path y pide ambos contenidos completos a C2b por separado: C2b(basePath, baseVersion) y C2b(targetPath, targetVersion). Esto permite comparar paths distintos entre etapas sin relajar la validación de cada revisión. Los dos paths deben cumplir independientemente BR4.1.
3. Si C2b devuelve 404 porque una revisión dejó de estar disponible entre C2 y C2b, descartar cualquier resultado parcial y mostrar “La revisión ya no está disponible; actualiza el historial”. Nunca sustituirla por contenido actual ni usar una revisión de otra ruta.
4. `DiffEngine` usa la librería `diff` (licencia MIT) para calcular el diff completo y contar sus líneas. Devuelve todos los hunks si hay hasta 1.000 líneas; por encima, conserva solo el prefijo de 1.000 líneas, marca `truncated=true` e informa `totalLines`. `ContentViewComponent` anuncia “Diff parcial: se muestran 1.000 de N líneas” y mantiene disponible el contenido completo en Previa/Raw. El límite afecta solo a la salida visible, no al contenido de C2b.
5. Si base y objetivo son la misma ruta y revisión, mostrar “Sin diferencias”; si no hay base o historial, mostrar estado vacío sin bloquear Preview/Raw.
6. Si la etapa objetivo no contiene el artefacto (AC2.2.2), mostrar el aviso de ausencia y mantener la vista operativa.

## Seguridad y fallos

- El handler solo acepta path normalizado bajo `aidlc/` y valida también la ruta canónica para impedir traversal y symlinks fuera de raíz.
- Invocar Git sin shell interpolation, usando argumentos separados y `--` antes del path; validar hash de revisión antes de `git show`.
- No leer paths fuera del repositorio ni ejecutar el contenido versionado. El texto mostrado es dato, no HTML activo.
- Los errores Git inesperados se normalizan a RFC 9457 sin incluir stack traces o rutas del sistema. Un archivo sin historial no es error.

## Diagrama de secuencia

```mermaid
sequenceDiagram
  participant View as ContentViewComponent
  participant Client as VersionHistoryClient
  participant Handler as ArtifactHistoryHandler
  participant Git as Repositorio Git
  View->>Client: solicitarHistorial(path)
  Client->>Handler: GET /api/artifact/history?path
  Handler->>Git: historial del path exacto
  Git-->>Handler: commits o lista vacía
  Handler-->>Client: meta, branch, versions
  Client-->>View: historial o estado vacío
  View->>Client: obtenerContenido(path, revision)
  Client->>Handler: GET /api/artifact/content?path&revision
  Handler->>Git: contenido en revisión validada
  Git-->>Handler: contenido
  Handler-->>View: contenido histórico
```

Fallback textual: `ContentViewComponent` solicita historial al cliente; el handler valida la ruta y consulta Git; para versiones seleccionadas, el cliente carga cada contenido vía C2b y el DiffEngine calcula hunks. Historial vacío y ausencias son estados informados de UI.

## Reglas de comportamiento

- **BR4.1–BR4.5**: path permitido, historial vacío cuando no hay commits, versiones ordenadas, diff de revisiones base/objetivo validadas por path propio, presentación truncada explícita y degradación visible si falta un artefacto.
- **BR5.1**: C2/C2b son del backend propio; no se modifica el motor `aidlc`.
- C5 comparte modelos TypeScript; U4 implementa `VersionInfo`, `ArtifactMeta`, `DiffResult` y `DiffHunk`, sin persistirlos.

## Assumptions & Open Questions

None.
