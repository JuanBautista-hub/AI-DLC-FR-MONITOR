# Reglas de negocio — u4-history-diff

> Unit `u4-history-diff`. Historial Git, contenido de revisiones y diff por ruta.
> Fuentes: US2.2/US4.1/US5.1/US5.3 en `stories.md`, FR2.2/FR4.1/FR5.1/FR5.3 en `requirements.md`, `components.md` y contratos C2/C2b.

```yaml
rules:
  - id: BR4.1
    statement: El historial se consulta por una ruta de artefacto textual permitida bajo aidlc/.
    category: constraint
    applies_to: ArtifactHistoryHandler
    trigger: GET /api/artifact/history o GET /api/artifact/content.
    logic: IF path está normalizado, es archivo regular Markdown bajo aidlc/ y la ruta canónica permanece dentro de la raíz THEN permitir consulta; ELSE responder 400 application/problem+json sin invocar Git.
    violation_behaviour: No aceptar rutas absolutas, traversal, symlinks fuera de aidlc/, opciones Git ni tipos no admitidos.
    source: FR2.2, FR5.1, AC5.1.1

  - id: BR4.2
    statement: Un archivo existente sin commits Git tiene historial vacío, no es un artefacto inexistente.
    category: policy
    applies_to: ArtifactHistoryHandler / ContentViewComponent
    trigger: El archivo existe pero no tiene revisiones alcanzables desde HEAD, o no hay repositorio Git.
    logic: IF archivo existe AND no hay commits THEN responder 200 con meta y versions=[]; IF no hay repo THEN branch=null; la UI muestra “Sin historial Git disponible” y conserva el documento.
    violation_behaviour: No devolver 404 por falta de revisiones; 404 se reserva para artefacto o revisión realmente ausente.
    source: C2, Q1, AC2.2.1

  - id: BR4.3
    statement: La consulta de versiones conserva identidad por path y orden cronológico más reciente primero.
    category: policy
    applies_to: ArtifactHistoryHandler / VersionHistoryClient
    trigger: Carga del historial del artefacto.
    logic: Consultar commits que contienen el path exacto, accesibles desde HEAD, sin seguir renombres a un path anterior; emitir id/revision/commit con el hash completo y versiones en orden descendente por timestamp.
    violation_behaviour: No mezclar commits de otros paths ni mostrar versiones de una rama no alcanzable desde HEAD.
    source: AC2.2.1, AC4.1.1

  - id: BR4.4
    statement: Un diff compara revisiones validadas por separado para los paths base y objetivo seleccionados explícitamente y limita solo la salida presentada.
    category: constraint
    applies_to: DiffEngine / VersionHistoryClient
    trigger: ContentView recibe dos VersionInfo.id elegidos para Comparar Cambios.
    logic: IF la selección base y la selección objetivo pertenecen cada una al historial de su propio path THEN solicitar ambos contenidos completos por C2b usando (basePath, baseRevision) y (targetPath, targetRevision), calcular el diff completo y contar sus líneas. Devolver como máximo las primeras 1.000 líneas mediante hunks, `truncated=true` y `totalLines` cuando el total excede el límite; en otro caso devolver todos los hunks con `truncated=false`. Para comparar etapas, U7 resuelve y envía el path real de cada versión.
    violation_behaviour: Cada revisión debe pertenecer al historial de su propio path; no sustituir una revisión ausente por el archivo actual ni ocultar que la salida visible es parcial.
    source: AC2.2.1, AC5.3.1

  - id: BR4.5
    statement: Una ruta o revisión ausente durante una comparación produce un estado informado y no rompe la vista.
    category: policy
    applies_to: ArtifactHistoryHandler / ContentViewComponent
    trigger: El artefacto o revision solicitados no existen en el instante de consulta.
    logic: Si el path no existe, responder 404 RFC 9457; si el archivo base/objetivo de una etapa no existe, la UI anuncia la ausencia y permanece operativa; si revision no existe o no contiene ese path, C2b responde 404.
    violation_behaviour: No renderizar un diff parcial o engañoso.
    source: AC2.2.2

  - id: BR5.1
    statement: El backend propio expone historial y rama Git sin alterar el endpoint C1 de guardado ni la protección de artefactos gestionados por AI-DLC.
    category: constraint
    applies_to: ArtifactHistoryHandler
    trigger: Solicitud de historial/metadatos o verificación de la política de guardado existente.
    logic: Responder mediante C2/C2b bajo aidlc/; obtener branch desde el repositorio activo o null; normalizar errores HTTP conforme RFC 9457. La escritura de memory.md, aidlc-state.md y audit/ continúa respondiendo 403 antes de modificar el archivo.
    violation_behaviour: No añadir operaciones, hooks ni cambios al motor aidlc; no filtrar rutas fuera de la raíz ni debilitar C1. U4 añadirá/verificará en `server/tests/files-save.test.js` la regresión de path protegido: 403 y bytes originales intactos; U3 conserva el borrador ante la respuesta.
    source: FR5.1, AC5.1.1
```

## Resumen de reglas

| Regla | Resultado |
|---|---|
| BR4.1 | Rutas textuales seguras, confinadas y con tipo admitido. |
| BR4.2 | Archivo existente sin historial → historial vacío con aviso; falta de repo → `branch=null`. |
| BR4.3 | Versiones del path exacto, alcanzables desde HEAD y más recientes primero. |
| BR4.4 | Diff entre dos revisiones validadas por separado para sus paths base y objetivo. |
| BR4.5 | Ausencias dan RFC 9457/aviso de UI sin romper la vista. |
| BR5.1 | C2/C2b pertenecen al backend propio; el motor aidlc no cambia. |
