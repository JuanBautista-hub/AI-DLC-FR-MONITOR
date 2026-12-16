# Resumen de compilación y pruebas

Compilan el servidor, Angular y los estilos. Las suites unitarias completas y las dos medidas de cobertura pasan. La suite BDD global falla en un escenario de estilos de Aprobaciones y Terminal; la validación global no está aprobada para publicación.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| COV-ANG | Reglas de proyecto y contrato de pruebas | ≥80 % líneas | 89,10 % | Suite Angular completa (Chrome Headless) y `npm run verify:coverage` | build-and-test | Met |
| COV-SRV | Reglas de proyecto y contrato de pruebas | ≥80 % líneas | 89,05 % | `npm run test:server:coverage` | build-and-test | Met |
| SUITE-GREEN | Contrato de pruebas express | Suites existentes sin fallos | 1 escenario BDD fallido | [Resultados](test-results.md) | build-and-test | Not Met |
| NFR1 | Requisitos | Exclusiones documentales y tratamiento como datos | Verificados en escenarios de recuperación y pruebas del servidor | `ai-project-context.feature`, `ai-project-context.test.js` | build-and-test | Met |
| NFR2 | Requisitos | ≤200 candidatos, ≤5 fragmentos de ≤2000 caracteres | 200 candidatos y 5 fragmentos dentro del máximo | `ai-project-context.feature` | build-and-test | Met |
| NFR3 | Requisitos | Sin diagnósticos sensibles; recuperación y cancelación | Pruebas de privacidad, stream y cancelación aprobadas | `ai-privacy.test.js`, escenarios BDD y pruebas de Angular en Chrome Headless | build-and-test | Met |
| CI | Contrato de pruebas | Configurar ejecución en etapa CI Pipeline | El plan no ejecuta CI Pipeline | Alcance express | ci-pipeline | N/A |
