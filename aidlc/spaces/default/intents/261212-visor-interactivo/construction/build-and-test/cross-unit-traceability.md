# Trazabilidad integrada — visor interactivo Markdown

## Resultado

El comando canónico `aidlc engine sensor-traceability --stage build-and-test` devuelve `pass: false`. Todos los FR y AC reportados por la herramienta están cubiertos; hay cuatro grupos NFR incompletos, con elementos aún no construidos en unidades previas. No se atribuye a U7 la propiedad de reparar código de otras unidades.

## Requisitos funcionales y criterios

El comando informa cobertura para FR1.1–FR6.1 y AC1.1.1–AC6.1.1, incluidos FR4.1–FR4.4 y AC4.1.1–AC4.4.1 de U7. Ningún FR ni AC aparece en `not_built`.

## Cobertura NFR por unidad

| ID | Resultado | Elementos faltantes según el comando | Propietario |
|---|---|---|---|
| NFR1 | Incompleto | U6 NFR1.1; U7 NFR1.1. U7 NFR1.3 está explícitamente sin umbral numérico y no aplica como criterio de aprobación. | U6 y U7 |
| NFR2 | Incompleto | U6 NFR2.1 | U6 |
| NFR3 | Incompleto | U6 NFR3.1 | U6 |
| NFR6 | Incompleto | U1 NFR6.3; U6 NFR6.1 | U1 y U6 |

## Hallazgos literales

- U6: el sensor no pudo resolver desde el inventario sus pruebas de rendimiento, seguridad, accesibilidad y estados de IA en `src/app/ai/ai-actions-route.spec.ts`, `src/app/ai/ai-view/ai-view.component.spec.ts`, `server/services/ai.ts`, `server/tests/ai-privacy.test.js` y `src/app/app-shell/app-shell.component.spec.ts`.
- U7 NFR1.1: el artefacto de Code Generation conserva el objetivo como `GAP`; la evidencia de U5 (466,2 ms para navegación del índice en Chrome Headless) es una medición previa del índice compartido, no una verificación nueva del flujo de U7.
- No se identifican AC sin construir. La salida íntegra de cobertura se obtuvo del comando canónico en esta ejecución y los detalles están resumidos aquí sin alterar inventarios de otras Units.
