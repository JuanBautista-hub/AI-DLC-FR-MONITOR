# Evaluación estática de calidad

| Aspecto | Valoración | Evidencia |
|---|---|---|
| Nombres y modularidad | Buena | Rutas y servicios por dominio, fábricas con puertos para IA, archivos, PTY y estado. |
| Separación de responsabilidades | Regular | `AiViewComponent` (556 líneas) mezcla configuración, navegación, formato de solicitudes, consumo SSE y conversación. `TerminalViewComponent` coordina consola, edición y vistas previas. |
| Tratamiento de errores | Regular | RFC 9457 centralizado, pero algunos clientes todavía leen `{error}`; `send()` ya publica `detail` (`ai-view.component.ts:317-322,440-443,552-555`, `server/lib/http.ts:29-46`). |
| Presencia de pruebas | Buena en la muestra | `ai.test.js` cubre historial y separación de secretos; `ai-stream.test.js` tiene dobles de transporte; `ai-privacy.test.js` comprueba que un fallo no refleja texto ni clave; Gherkin para C4 y pruebas Angular junto a la UI. |
| Duplicación / código muerto | Regular / no determinado | Dos listas de extensiones documentales en cliente y servidor y coexistencia de SPA con legado; no se ejecutó detección de código muerto. |

**CI observado.** `.github/workflows/ci.yml` ejecuta lint, `format:check:all`, Cucumber, Angular/Karma, verificación LCOV (80 %), cobertura Node (80 %) y builds Angular/CSS. `scripts/check-coverage.mjs` toma el primer `lcov.info` encontrado: conviene que el reporte en CI sea inequívoco. No se ejecutaron pruebas, builds ni cobertura; no se infiere un resultado verde.

**Riesgos prioritarios para este intent.** El servidor puede emitir `usage` o `notice` y el validador del cliente los rechaza. Debe acordarse el contrato antes de introducir un evento de fuentes. El servidor incorpora contenido al prompt, pero no diferencia citas verificadas de texto generado; la interfaz no muestra `start.files` por respuesta. La lectura es síncrona y el recorte por caracteres sucede después de la lectura del archivo: una búsqueda automática necesita un presupuesto de lectura independiente. Minimizar el contenido externo enviado y no tratarlo como instrucciones.

**Documentación.** El README refleja parte del diseño, pero cita `server.js` como entrada de fuente y presenta el visor legado como UI principal. Contrastar con `package.json`, `server.ts` y la redirección a `/app/intents`. El lanzamiento Windows se observó estáticamente; 204 no acredita que se haya renderizado una ventana.
