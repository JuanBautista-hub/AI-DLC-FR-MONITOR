# Resumen de compilación y pruebas

Compilan el servidor, Angular y los estilos; lint y las pruebas del servidor pasan. En la ejecución del 16 de diciembre de 2026 fallan dos pruebas Angular de Pipeline, dos escenarios BDD y la comprobación global de formato. La validación global no está aprobada para publicación.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| COV-ANG | Reglas de proyecto y contrato de pruebas | ≥80 % líneas | 89,14 %; suite fallida | Suite Angular completa en Chrome Headless | build-and-test | Met |
| COV-SRV | Reglas de proyecto y contrato de pruebas | ≥80 % líneas | 89,80 % | `npm run test:server:coverage` | build-and-test | Met |
| SUITE-GREEN | Contrato de pruebas express | Suites existentes sin fallos | 2 pruebas Angular y 2 escenarios BDD fallidos | [Resultados](test-results.md) | build-and-test | Not Met |
| FORMAT | Reglas de proyecto | Formato conforme | 160 archivos señalados | `npm run format:check:all` | build-and-test | Not Met |
| NFR1 | Requisitos | Exclusiones documentales y tratamiento como datos | Verificados en escenarios de recuperación y pruebas del servidor | `ai-project-context.feature`, `ai-project-context.test.js` | build-and-test | Met |
| NFR2 | Requisitos | ≤200 candidatos, ≤5 fragmentos de ≤2000 caracteres | 200 candidatos y 5 fragmentos dentro del máximo | `ai-project-context.feature` | build-and-test | Met |
| NFR3 | Requisitos | Sin diagnósticos sensibles; recuperación y cancelación | Pruebas de privacidad, stream y cancelación aprobadas | `ai-privacy.test.js`, escenarios BDD y pruebas de Angular en Chrome Headless | build-and-test | Met |
| CI | Contrato de pruebas | Configurar ejecución en etapa CI Pipeline | El plan no ejecuta CI Pipeline | Alcance express | ci-pipeline | N/A |
