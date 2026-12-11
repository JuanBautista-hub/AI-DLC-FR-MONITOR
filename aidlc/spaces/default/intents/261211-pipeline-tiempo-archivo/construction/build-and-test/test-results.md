# Resultados de build y pruebas

## Build

- **Comando**: `npm run build`
- **Resultado**: correcto; CSS y bundle Angular generados en `dist/app/browser/`.
- **Advertencias**: el build no localizó `C:\vendor\fontawesome\css\all.min.css` ni `C:\tailwind.css`; la compilación terminó correctamente.

## Pruebas automatizadas

- **Suite Angular completa**: 239 total, 239 aprobadas, 0 fallidas, 0 omitidas.
- **BDD del pipeline**: 12 escenarios aprobados, 113 pasos aprobados, 0 fallidos.
- **Prueba Node del servidor**: 1 total, 1 aprobada, 0 fallidas, 0 omitidas.

| Comando | Resultado |
|---|---|
| `npm run test:bdd:pipeline` | 12 escenarios y 113 pasos aprobados. Incluye etapa activa/completada, tiempo total, eventos ambiguos, último archivo/contexto y correspondencia del selector raíz Angular. |
| `npm run test:pipeline-document` | 60 pruebas Angular/Karma aprobadas en ChromeHeadless. |
| `node --test server/aidlc.test.js` | 1 prueba de servidor aprobada; las marcas necesarias no se pierden tras el límite del feed de 400 filas. |
| `npm test -- --code-coverage` | 239 pruebas Angular aprobadas. Cobertura de líneas 93.54 %, ramas 75.90 %, funciones 93.60 %. |
| `node --experimental-test-coverage --test server/aidlc.test.js` | 1 prueba aprobada. Informe parcial de módulos de servidor cargados: `server/aidlc.js` 67.93 % de líneas; todos los módulos cargados 71.29 %. Este runner no combina su cobertura con Karma. |
| `(Invoke-WebRequest -Uri "http://127.0.0.1:5600/app/pipeline" -UseBasicParsing).Content.Contains('<app-shell>')` | `True`; la ruta entrega el selector Angular correcto. |

La verificación HTTP comprueba la entrada servida y el bundle se devuelve con HTTP 200; no ejecuta una navegación de extremo a extremo en un navegador. Las pruebas Angular usan ChromeHeadless para los componentes, pero no automatizan el arranque integral de `/app/pipeline`.

No se ejecutó una prueba completa antes del inicio de Code Generation; por ello no hay una línea base previa de comparación. Se ejecutó la suite completa al finalizar.

## Fallos y pruebas omitidas

- Una primera ejecución BDD de la regresión de arranque falló al detectar que `src/index.html` montaba `<app-root>` mientras `src/main.ts` arranca `<app-shell>`. Se corrigió el selector; la ejecución posterior pasó los 12 escenarios.
- No hay pruebas adicionales de integración, rendimiento o seguridad en la estrategia Minimal. No se escribieron pruebas sin ejecutar.
- El proyecto no declara scripts/configuración ESLint o Prettier; no se ejecutaron.
