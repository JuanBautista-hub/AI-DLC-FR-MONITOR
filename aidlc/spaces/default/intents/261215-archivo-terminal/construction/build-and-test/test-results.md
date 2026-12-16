# Resultados locales — archivo-terminal

Windows, Node 22, Chrome Headless 159. Ver [matriz final](build-and-test-summary.md#target-verification-matrix), [plan](../code-generation/code-generation-plan.md), [instrucciones](../code-generation/unit-test-instructions.md) y [resumen](../code-generation/code-summary.md).

| Comando | Salida | Evidencia |
|---|---:|---|
| `npm run build:server` | 0 | dist/server.js |
| `npm run build` | 0 | public/tailwind.css y dist/app/browser/index.html, 533,15 kB iniciales; avisos NG8102 y CommonJS de xterm |
| `npm run test:bdd` | 0 | 140/140 escenarios y 1919 pasos en Node |
| `npm run test:server:coverage` | 0 | TAP 101/101; líneas 88,64 %, ramas 75,70 %, funciones 75,89 % |
| `npx ng test --watch=false --code-coverage --reporters=dots` | 0 | Chrome Headless 468/468; 2158/2399 líneas |
| `npm run verify:coverage` | 0 | coverage/aidlc-viewer-app/lcov.info: 89,95 % |
| `npm run lint` | 0 | Sin incidencias |
| `npm run format:check:all` | 1 | Code style issues found in 21 files. Run Prettier with --write to fix. |

Sin pruebas fallidas ni omitidas. Los cuatro comandos focalizados de unit-test-instructions.md salieron con 0: 21 escenarios, 12 pruebas Node, 10 del componente y 11 del modelo en Chrome Headless, incluidos en las suites globales. Base previa: 119 escenarios, 89 servidor, 449 Angular. El ensayo del observador usa disco y HTTP local pero simula el evento de OpenCode e intercepta la publicación; no prueba la latencia visible del panel tras reconectar SSE. El guardado simultáneo sigue siendo un riesgo aceptado.

## Reintento local: formato y reconexión

- Apliqué Prettier a los 21 archivos detectados. `npm run format:check:all`, `npm run lint` y `npm run test:bdd` terminaron con salida 0 (140/140 escenarios, 1919/1919 pasos).
- En Chromium con Playwright y respuestas HTTP/SSE controladas, el panel cargó la lista inicial `a.ts, b.ts`. Después de desconectar el flujo, el navegador volvió a conectarse; durante el siguiente segundo el panel mantuvo `a.ts, b.ts`, aunque la siguiente consulta habría recibido `b.ts, a.ts`. Se observaron 11 conexiones y una sola consulta de la lista inicial. Resultado: no cumple el objetivo en el caso comprobado. La prueba usa navegador real con datos sintéticos y no ejecuta el cliente OpenCode.
- Diagnóstico: `terminal-view.component.ts` carga la lista al iniciar y la reemplaza al recibir nuevas notificaciones, pero no pide el estado actual al conectar o reconectar. Corrección candidata en generación de código: resincronizar al abrir SSE, priorizar los eventos más recientes sobre respuestas HTTP tardías y repetir la comprobación en Chromium. Esfuerzo: 1–2 horas, sin gasto externo previsto, riesgo medio de coordinación entre eventos y respuestas.
- Vueltas a generación de código utilizadas: 0/3. El reintento local de formato no consumió una vuelta.

## Loop-Back Log

### Loop-back 1 — 2026-12-16

- Diagnóstico: Chromium reconecta el flujo sin recuperar las actualizaciones perdidas; la lista queda desactualizada.
- Etapa de origen: code-generation.
- Corrección prevista: obtener una lista actualizada al conectar y reconectar, sin sobrescribir eventos más recientes, y verificar en Chromium.
- Impacto estimado: 1–2 horas, sin coste externo previsto, riesgo técnico medio.
- Corrección aplicada: nueva consulta al abrir el flujo, protección frente a respuestas antiguas y actualización explícita del renderizado. Pendiente repetir la validación completa de esta etapa tras la revisión de código.

## Verificación después de volver a compilación y pruebas

- `npm run build:server` y `npm run build -- --progress=false`: salida 0. BDD: 140/140 escenarios. Servidor: 101/101, 88,71 % de líneas. Angular en Chrome Headless: 469/469; `npm run verify:coverage` confirmó 90,59 % (2185/2412 líneas).
- Prettier global y ESLint: salida 0. ESLint se repitió fuera de la ejecución en paralelo tras un ENOENT causado por el directorio temporal de una prueba del servidor.
- La comprobación con respuestas controladas anterior mostró 17 ms desde la liberación del flujo hasta el nuevo orden visible. La comprobación posterior en Chromium recibió HTTP 200 y `retry: 3000` desde `/api/events` del servidor local, confirmando que la espera normal ya excede el presupuesto de 1000 ms cuando se pierde una actualización. No se atribuye a este ensayo una medición de latencia completa con OpenCode real.
- Corrección candidata: ajustar el intervalo del flujo de la terminal, versionar listas en el servidor para descartar datos obsoletos y comprobar en Chromium con una desconexión deliberada. Impacto estimado: 1–2 horas, sin gasto externo, riesgo medio por cambios de coordinación entre navegador y servidor. Vueltas a generación utilizadas: 1/3.

## Decisión sobre el resultado

Se aceptó avanzar a la aprobación final con el objetivo de reconexión de un segundo incumplido. El resultado de LIVE sigue siendo `Not Met`.
