# Trazabilidad integrada — visor interactivo Markdown

## Resultado

El comando canónico `aidlc engine sensor-traceability --stage build-and-test`, reejecutado el 2026-12-15 durante esta pasada, devuelve `pass: true` y `uncovered: []`. Todos los FR, AC y NFR asignados están cubiertos; NFR1.3 de U7 se conserva como `N/A` porque no tiene umbral numérico aprobado y pertenece a la validación de U4. Esta traza estructural no convierte en verificada la inspección manual de accesibilidad NFR3.1/NFR3.2, que se evalúa por separado en la matriz de objetivos.

## Requisitos funcionales y criterios

El comando informa cobertura para FR1.1–FR6.1 y AC1.1.1–AC6.1.1, incluidos FR4.1–FR4.4 y AC4.1.1–AC4.4.1 de U7. Ningún FR ni AC aparece en `not_built`.

## Cobertura NFR por unidad

| ID | Resultado | Elementos faltantes según el comando | Propietario |
|---|---|---|---|
| NFR1 | Cubierto | U1, U2, U4, U5, U6 y U7 tienen objetivos asignados; U7 NFR1.3 es `N/A` por ausencia de umbral aprobado. | U1, U2, U4, U5, U6 y U7 |
| NFR2 | Cubierto | Todos los objetivos de seguridad tienen cobertura trazable. | U1–U7 |
| NFR3 | Cubierto en la matriz | Los objetivos de accesibilidad tienen cobertura asignada; la verificación manual pendiente permanece documentada en `build-and-test-summary.md`. | U1, U4, U5, U6 y U7 |
| NFR6 | Cubierto | U1 NFR6.3 cuenta con refresco SSE y prueba de estado `partial`; los demás objetivos también están trazados. | U1, U2, U5, U6 y U7 |

## Hallazgos literales

- U6: se corrigieron los destinos de NFR1.1, NFR2.1, NFR3.1 y NFR6.1 para que sean rutas de evidencia existentes; el comando canónico los reconoce como cubiertos.
- U7 NFR1.1: el panel ejecuta la acción real «Saltar» en Chrome Headless 1024 px sobre un documento de 500 líneas; el objetivo está vinculado a `workspace-view.component.spec.ts`.
- U1 NFR6.3: el workspace recarga ante invalidaciones SSE `change`, conserva el último contenido y el modo en `partial`, y vuelve al estado de lectura tras una actualización correcta.
- No se identifican FR, AC ni NFR sin construir. La verificación manual de accesibilidad figura aparte y no se presenta como cubierta por esta matriz.
