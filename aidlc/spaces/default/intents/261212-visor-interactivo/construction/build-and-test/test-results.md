# Resultados de pruebas — visor interactivo Markdown

## Comandos y resultados

| Comando | Resultado |
|---|---|
| `npm run build:css` | Exit 0; Tailwind compiló correctamente. |
| `npm run build:app` | Exit 0; compilación Angular correcta. Avisos CommonJS existentes para Xterm. |
| `npm run build:server` | Exit 0. |
| `npm run test:server:coverage` | 89/89 correctas; 88,69 % de líneas. |
| `npm test` | 420/420 correctas en Chrome Headless. Se observaron mensajes de error/sanitización previstos por pruebas negativas; no hubo fallos. |
| `npm run test:bdd` | 117 escenarios y 1.593 pasos correctos. |
| `npx ng test --watch=false --code-coverage` | 420/420 correctas; 89,95 % de líneas (2.023/2.249). |
| `npm run verify:coverage` | Correcto; piso Angular de 80 % superado. |
| `npm run lint` | Correcto. |
| `npm run format:check:all` | Exit 1; Prettier detectó problemas de formato en 128 archivos del conjunto global. No se reformatearon archivos en esta etapa. |

## Rendimiento y accesibilidad

- NFR1.1: el registro de integración U5 informa 466,2 ms hasta visibilidad del encabezado en un documento de 500 líneas, con Chrome Headless y el índice listo. No es una nueva medición aislada de U7.
- NFR1.2 y los límites de error/obsolescencia: suites Angular/BDD completas correctas.
- Revisión manual completa de teclado, lector de pantalla y contraste ≥4.5:1: no ejecutada; NFR3.1 y NFR3.2 permanecen sin verificar manualmente.
- No se usó un proveedor IA real ni se ejecutó CI remoto.

## Fallos y salidas

- Gate de formato global: 128 archivos necesitan revisión/formato; el comando no produjo un listado resumido de propiedad. No se modificaron archivos masivamente como parte de la ejecución de pruebas.
- Suites: 0 pruebas fallidas, 0 omitidas.
- No se añade `## Loop-Back Log`: no se ejecutó un loop-back.

## Loop-Back Log

### Loop-back 1 — 2026-12-14T21:36:00Z

- **Diagnóstico:** la verificación completa de Build and Test encuentra brechas de trazabilidad NFR en U1/U6/U7 y 128 archivos que no cumplen `format:check:all`; los comandos de compilación, las suites y los pisos de cobertura pasan. NFR3.1/NFR3.2 además requieren una revisión manual que no se realizó.
- **Root-cause stage:** code-generation (artefactos/inventarios de U1, U6 y U7) y build-and-test (formato global).
- **Planned fix:** actualizar la evidencia/manifiestos y pruebas de las Units afectadas para resolver los NFR reportados; aplicar Prettier al código producido antes de volver a ejecutar las comprobaciones. No cambiar contratos ni umbrales.
- **Estimated impact:** esfuerzo alto por múltiples Units y revalidación; costo financiero $0; riesgo medio de alterar formato en archivos de otras Units, por lo que los cambios deben limitarse a fuentes rastreadas y revisarse.
