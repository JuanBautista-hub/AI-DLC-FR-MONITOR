# Evaluación de calidad

## Pruebas

- Backend tiene pruebas node:test junto a funcionalidades: `aidlc.test.js`, `activity.test.js`, `ai.test.js`, `approvals.test.js`, `approval-history.test.js`, `project.test.js`, `routes.test.js`, `routes-intents.test.js`, `files-save.test.js`, `store-sync.test.js`.
- Angular cuenta con Jasmine/Karma specs por componentes, servicios y modelos; Cucumber ofrece escenarios funcionales en `features/`.
- Scripts `test`, subconjuntos `test:intents`, `test:pipeline-document`, `test:approvals`, `test:bdd` y BDD segmentado.
- CI `.github/workflows/ci.yml` cubre BDD, Angular tests, cobertura Angular solicitada y builds Angular/CSS; no se aprecia una ejecución explícita del suite backend, ESLint o Prettier en CI. `angular.json` marca cobertura false por defecto, el job CI solicita cobertura en el comando correspondiente. No se ejecutaron pruebas ni se calculó cobertura en este análisis estático.

## Calidad rápida

| Dimensión | Evaluación | Evidencia |
|---|---|---|
| Nombres | Buena | Módulos por dominio y nombres descriptivos, convenciones JS coherentes |
| Tamaño/responsabilidad | Regular | `routes.js` 441 líneas y `ai.js` 729 mezclan varios concerns; otros módulos tienen límites más claros |
| Errores | Regular | Helpers de error y problem details; todavía hay catch silenciosos/comportamiento tolerante y envelopes heredados |
| Tests | Buena/regular | Cobertura amplia visible en inventario; CI no integra claramente backend/lint/format |
| Duplicación | Regular | Parsing JSON/body/auth/error se repite en rutas; algunos patterns provider stream comparten estructura |
| Código muerto | Sin confirmar | No se ejecutó detector estático ni revisión exhaustiva de referencias |

## Mantenibilidad y riesgos relevantes

- El server es JavaScript sin typecheck; `.d.ts` cubren solo ciertos módulos. Datos externos y JSON parseados son `any` implícito/no validados de modo uniforme.
- `routes.js` combina selección de rutas, parsing de cuerpos, auth, respuestas y streaming; aumenta riesgo al dividir por responsabilidades.
- `ai.js` concentra secretos, migraciones, normalización, proveedor/model discovery, retry y parsing de tres variantes SSE; requiere tests contractuales al extraer.
- Error responses mixtas son una superficie de compatibilidad; existe política de proyecto de RFC 9457 para API.
- `agent.js` contiene procesos, callbacks/timers y normalización de paths; testear condiciones de carrera y cleanup en refactor.
- `approval-history.js` cachea por firma mtime/tamaño; revisar validez ante modificaciones con misma firma.

## Herramientas y documentación

ESLint configurado por `eslint.config.js` para servidor y runner; Prettier tiene lista de archivos en `format:check` y variante amplia. README/doc fuente existen; esta inspección no mide calidad de comentarios/documentación. CI Github Actions en `.github/workflows/ci.yml`, Node 22.

## Indicadores de deuda

Concentración de responsabilidades en router y proveedor AI; tipado incompleto de backend; duplicación de parseos/error boundary; CI no verifica de manera visible todos los tests backend y validaciones de lint/format; dependencias de servicios compartidos vía imports directos en lugar de contratos inyectados. No se ejecutaron tests, build, lint, formato ni audit de seguridad en reverse engineering.

`server/lib/http.d.ts:30` declara `readBody` como `Promise<Buffer>`, mientras que `server/lib/http.js:71` devuelve texto UTF-8. La migración debe reconciliar las declaraciones existentes con el comportamiento real.

La lectura de las pruebas Node, specs Angular y seis escenarios con sus steps confirma aserciones sobre autorización, guardado con conflicto y copia, historial, parsing, SSE y configuración de IA; no demuestra ejecución satisfactoria ni cobertura cuantificada. Varios steps de `features/steps/workspace-tools.steps.ts:42-55` solo asignan y verifican estado local: no demuestran interacción UI-servidor. Las pruebas de terminal ejercitan la serialización FIFO y la parada tras drenar entrada; las del visor cubren borradores y conflictos de versión.
