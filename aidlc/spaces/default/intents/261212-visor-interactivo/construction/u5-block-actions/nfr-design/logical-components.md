# Componentes lógicos — U5

Derivado de `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md`.

En U5, `scalability-requirements.md`, `reliability-requirements.md` y `observability-requirements.md` no son entregables separados. El alcance local se especifica en `tech-stack-decisions.md`; la recuperación y los diagnósticos se especifican en `security-requirements.md` y se concretan en `security-design.md`.

| Componente | Responsabilidad |
|---|---|
| `ContentViewComponent` | Activa un contexto desde Previa mediante el mapa de líneas y mantiene Raw/Diff. |
| Anfitrión del workspace | Tiene el contexto vigente y conecta las acciones de Previa y, en U7, del panel derecho a los mismos manejadores. Invoca al editor U3 y enlaza la salida tipada con el adaptador de U6 cuando exista. |
| `BlockActionsComponent` | Presenta las acciones y los estados accesibles. Usa `ArtifactAnalyzerService` para los resultados del rango y emite las intenciones `ask` y `summarize` sin depender de U6. |
| `EditorPanelComponent` | Inserta plantillas en el borrador en la posición del cursor y mantiene el guardado C1 existente. |
| Adaptador de U6 | Al integrar U6, transforma la intención recibida en contexto para el asistente y C4. U5 se comprueba con un consumidor simulado. |

**NFR4.1.** Aplicar BDD y pruebas unitarias antes de implementar. La integración exige los controles de U8: cobertura global de líneas de al menos 80 % en ambas suites, lint y formato.

**NFR5.1.** Sin dependencias nuevas; Angular 20, Tailwind 4 y el servidor local existentes. Comprobar el recorrido contextual a 1024 px, incluido el acceso a los controles cuando el texto del bloque es largo.

U5 posee la intención local `{ kind: 'ask' | 'summarize'; path: string; blockText: string }`. `path` identifica el origen; no autoriza recuperar el archivo entero. U6 adapta únicamente `blockText` al contexto de C4 y no utiliza `paths` para la acción de bloque. El consumidor de prueba comprueba el objeto exacto, una sola entrega por activación, y que un cambio de selección posterior no modifica la instantánea entregada.
