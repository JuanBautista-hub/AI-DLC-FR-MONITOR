# Resumen de Build and Test

## Estado general

- **Build**: correcto.
- **Suite Angular**: 239 pruebas aprobadas; cobertura de líneas 93.54 %.
- **BDD**: 12 escenarios y 113 pasos aprobados.
- **Servidor**: prueba de `server/aidlc.js` aprobada.
- **Trazabilidad**: todos los FR/NFR cubiertos o justificados como `N/A`.
- **Disponibilidad de la vista**: la entrada HTTP corregida monta `<app-shell>` y devuelve el bundle JS. La navegación real completa en navegador no se automatizó en esta ejecución.
- **Preparación**: build y pruebas listos para revisión; una comprobación visual de `/app/pipeline` en el navegador queda pendiente.

## Tipos de pruebas ejecutados

- Escenarios BDD de pipeline y arranque de Angular mediante Cucumber.
- Pruebas unitarias Angular/Karma/Jasmine en ChromeHeadless.
- Prueba Node nativa de la proyección de auditoría del servidor.
- Build de CSS y Angular.
- Verificación HTTP del HTML servido.

La estrategia Minimal no requiere nuevos archivos de instrucciones de integración, rendimiento o seguridad; no se generaron.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BUILD-APP | `package.json` · `build` | Build de CSS y Angular sin error | Completado; el bundle está en `dist/app/browser/` | `npm run build` | build-and-test | Met |
| NFR1 | `requirements.md` · NFR1 | Reloj local cada segundo; sin HTTP por segundo; SSE reancla datos | El test con reloj simulado avanzó el tiempo sin nuevas solicitudes de artefactos; los eventos SSE existentes siguen actualizando el detalle | `npm test -- --code-coverage`, 239 pruebas aprobadas | build-and-test | Met |
| NFR2 | `requirements.md` · NFR2 | Marcas válidas y correlación determinista; incompletos no se inventan | Pares válidos calculan duración; duplicados, inválidos y límites empatados resultan no disponibles | `npm run test:pipeline-document`; `npm run test:bdd:pipeline`; `node --test server/aidlc.test.js` | build-and-test | Met |
| NFR3 | `requirements.md` · NFR3 | No expandir lectura ni navegación insegura de rutas | El archivo se presenta como texto Angular escapado; no se agregó navegación ni endpoint de archivos | `src/app/pipeline/pipeline-timeline/pipeline-timeline.component.ts` | build-and-test | N/A |
| COVERAGE-80-CI | `aidlc/spaces/default/memory/team.md` · Testing Posture | Piso de 80 % de cobertura de líneas verificado en CI antes de integrar | Karma midió 93.54 % de líneas en Angular. El comando Node nativo midió 67.93 % en `server/aidlc.js` y 71.29 % en los módulos de servidor cargados; el proyecto no tiene cobertura combinada ni plan de CI en este intent | `npm test -- --code-coverage`; `node --experimental-test-coverage --test server/aidlc.test.js` | N/A — no hay CI Pipeline en este plan | N/A — el plan no ejecuta CI Pipeline; la verificación CI del piso se realiza antes de integrar |
| BROWSER-PIPELINE | `requirements.md` · escenario de la ruta `/app/pipeline` | La aplicación debe montarse y mostrar su contenido en navegador | El HTML servido contiene `<app-shell>` y el bundle responde HTTP 200; no se automatizó la ejecución de la ruta en navegador | BDD de selector raíz y verificación HTTP; `npm run test:bdd:pipeline` | build-and-test | Unverified — comprobación visual real pendiente; se presenta en la aprobación |

## Limitaciones conocidas

- Los estilos `C:\vendor\fontawesome\css\all.min.css` y `C:\tailwind.css` no se localizaron en esta configuración; no impidieron el build.
- El audit actual no mide tiempo activo ni una operación de archivo aún abierta; el producto indica que esos datos no están disponibles y muestra solamente el último archivo registrado.
- La medición de cobertura de Karma no incluye el servidor; la ejecución nativa de Node reporta los módulos de servidor cargados por su prueba y no constituye una cobertura combinada de todo el proyecto.
