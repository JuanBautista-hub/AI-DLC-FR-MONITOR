# Trazabilidad final — acceso al workspace interactivo

**Veredicto:** PASS. Ningún ID queda sin cubrir. Trabajo sin Units: todo lo construye la etapa `code-generation`.

Fuente: `aidlc engine sensor-traceability --stage build-and-test` (`pass: true`, `uncovered: []`).

| ID | Cubierto | Etapa / Unit | Archivo |
|---|---|---|---|
| AC1.1 | Sí | code-generation | `src/app/app-shell/app-shell.component.spec.ts` |
| AC1.2 | Sí | code-generation | `src/app/workspace/workspace-view/workspace-view.component.ts` |
| AC2.1 | Sí | code-generation | `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` |
| AC2.2 | Sí | code-generation | `src/app/workspace/workspace-view/workspace-view.component.spec.ts` |
| AC2.3 | Sí | code-generation | `src/app/workspace/workspace-view/workspace-view.component.ts` |
| AC3.1 | Sí | code-generation | `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` |
| AC3.2 | Sí | code-generation | `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` |
| AC4.1 | Sí | code-generation | `src/app/app-shell/app-shell.component.spec.ts` |
| AC4.2 | Sí | code-generation | `src/app/workspace/workspace-view/workspace-view.component.spec.ts` |
| NFR1 | Sí | code-generation | `src/app/workspace/workspace-view/workspace-view.component.ts` |
| NFR2 | Sí | code-generation | `src/app/workspace/workspace-view/workspace-view.component.ts` |
| NFR3 | Sí | code-generation | `features/workspace-navigation.feature` |

Las pruebas de comportamiento del navegador (pestaña, navegación, retorno, estado vacío, editor en la columna del contenido, índice, sin pantalla completa) corren en Chrome Headless mediante Karma, un motor de navegador real.

## Elementos sin cubrir

Ninguno.

## Observación

La revisión de Code Generation (R-02) señaló que AC2.2 vuelve a la lista de origen sin restaurar el intent y la etapa seleccionados; la trazabilidad lo cuenta como cubierto porque la prueba comprueba la ruta de retorno. La persona aprobó Code Generation con esa observación a la vista.
