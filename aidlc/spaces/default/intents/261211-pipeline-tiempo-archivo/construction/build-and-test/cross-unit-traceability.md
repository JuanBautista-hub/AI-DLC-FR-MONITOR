# Trazabilidad final de requisitos

**Resultado del verificador**: PASS — no se encontraron requisitos sin cobertura.

| ID | Estado | Etapa/archivo o justificación |
|---|---|---|
| FR1.1 | Cubierto | Code Generation: `src/app/pipeline/pipeline-view/pipeline-view.component.ts` |
| FR1.2 | Cubierto | Code Generation: `src/app/pipeline/models/pipeline-timing.models.ts` |
| FR1.3 | Cubierto | Code Generation: `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts` |
| FR1.4 | Cubierto | Code Generation: `src/app/pipeline/models/pipeline-timing.models.ts` |
| FR2.1 | Cubierto | Code Generation: `src/app/pipeline/models/pipeline-timing.models.ts` |
| FR2.2 | Cubierto | Code Generation: `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts` |
| FR2.3 | Cubierto | Code Generation: `src/app/pipeline/pipeline-view/pipeline-view.component.ts` |
| FR3.1 | Cubierto | Code Generation: `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts` |
| FR3.2 | N/A justificado | Code Generation: no hay telemetría para calcular tiempo activo de forma fiable. |
| FR4.1 | Cubierto | Code Generation: `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts` |
| FR4.2 | N/A justificado | Code Generation: el audit no registra señales explícitas correlacionadas de inicio/fin de operación del archivo. |
| FR4.3 | Cubierto | Code Generation: `src/app/pipeline/models/pipeline-timing.models.ts` |
| FR4.4 | N/A justificado | Code Generation: la ruta es texto escapado; no hay navegación ni apertura desde el pipeline. |
| NFR1 | Cubierto | Code Generation: `src/app/pipeline/pipeline-view/pipeline-view.component.ts` |
| NFR2 | Cubierto | Code Generation: `src/app/pipeline/models/pipeline-timing.models.ts` |
| NFR3 | Cubierto | Code Generation: `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts` |

La única regresión agregada en el build pipeline fue el selector de montaje Angular: `src/index.html` debe montar `<app-shell>`, que es el componente que `src/main.ts` arranca.
