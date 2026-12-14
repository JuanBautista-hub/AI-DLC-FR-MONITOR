# Bolt Plan — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `requirements.md`, `components.md`, `unit-of-work.md`, `unit-of-work-dependency.md`, `unit-of-work-story-map.md`, `contract-summary.md`, `team-practices.md`.
> Un **Bolt** es una pasada de construcción sobre una o más Units of Work, que termina en algo que corre.
> Orden económico (no solo topológico): walking skeleton → CI → mayor riesgo → valor. Serial, un solo desarrollador.
> Cada Bolt referencia su mob en `team-allocation.md`.

## Secuencia

| Bolt | Units | Tipo | DoD (definición de terminado) | Hipótesis de confianza | Demo esperado |
|------|-------|------|-------------------------------|------------------------|----------------|
| B1 | U1 `u1-workspace-skeleton` | 🦴 Walking skeleton | Un `.md` real se carga, se renderiza seguro (sanitizado, sin ejecutar HTML), muestra índice H1–H6 con salto y alterna Previa/Raw; corre de extremo a extremo con el proyecto actual. | La tubería UI → rutas existentes → render → disco funciona junta. | Abrir un artefacto largo, navegar por encabezados, alternar Previa/Raw. |
| B2 | U8 `u8-ci-quality` | Calidad | `ci.yml` verifica cobertura 80% en servidor (`test:server:coverage`) y umbral Angular, y ejecuta `lint` + `format:check`. | Los gates de `team.md` se vuelven efectivos, no solo declarados. | Un PR con cobertura/lint roto se bloquea. |
| B3 | U4 `u4-history-diff` | Riesgo alto | C2 (`/api/artifact/history`) y C2b (`/api/artifact/content`) implementados (RFC 9457, path confinado a `aidlc/`), `VersionHistoryClient`, `DiffEngine`, pestaña Diff con estados (sin versión previa, sin diferencias, truncado, ausente). | El historial git basta para comparar versiones/etapas. | Comparar un artefacto entre dos versiones y entre etapas. |
| B4 | U2 `u2-schema-filters` + U3 `u3-edit-drafts` | Valor | Contador de invariantes, filtros de tareas/invariantes, validación local de invariantes; edición dual + borrador en sesión + guardado con 409 y 403 en el conjunto no editable. | El conjunto editable se respeta y el borrador sobrevive a la navegación. | Editar un artefacto, forzar conflicto 409, y un no editable que responde 403. |
| B5 | U5 `u5-block-actions` | Valor | 4 acciones por bloque (`Editar`, `Preguntar IA`, `Resumir`, `Verificar Invariantes`) + inserción de plantillas solo en `Editar`. | Las acciones contextuales funcionan sin salir del visor. | Acciones por bloque sobre un artefacto. |
| B6 | U6 `u6-ai-actions` | Valor | `AiActionsService` envía el texto del bloque al `AiAssistant` interno con streaming y maneja error/"IA no configurada". | El contexto del bloque mejora las respuestas. | Preguntar y resumir con streaming. |
| B7 | U7 `u7-tools-panel` | Integración | Panel derecho: tarjeta de vinculación (intent/rama/etapa/unidad), selector → Diff, acciones de sección (salto/filtro/4 acciones), acciones rápidas de IA. | El panel ata las piezas y reúne el contexto del artefacto. | Usar el panel completo en un artefacto con historial. |

## Walking skeleton (B1)

- Primer Unit resuelto del DAG: `u1-workspace-skeleton`.
- Prerrequisitos: ninguno más allá del proyecto actual (rutas existentes `GET /api/file`, `ViewerDataService`/`ViewerStateService`).
- Check real de integración: `npm run test:server:coverage && npm test && npm run test:bdd` (ver `verification-command.txt`), más la demostración manual de abrir y navegar un `.md` real.
- No se considera entregado solo por pasar la revisión de diseño: debe ejecutarse de punta a punta.

## Dependencias de secuencia

- B1 antes de B3, B4, B5 (todos dependen de U1).
- B4 antes de B5 (U5 depende de U2 y U3); B5 antes de B6; B3 y B6 antes de B7 (U7 converge).
- B2 (U8) es independiente; se adelanta a B2 para que los gates de calidad apliquen a los Bolts siguientes.
- Desviación de orden topológico permitida: B2 no tiene aristas; colocarlo pronto es económico (calidad temprana) y no viola la DAG.
