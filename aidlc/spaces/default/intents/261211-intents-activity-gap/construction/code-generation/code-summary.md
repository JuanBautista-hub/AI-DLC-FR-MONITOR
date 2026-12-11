# Resumen de generación — intents-activity-gap

## Archivos modificados y creados

- `server/routes.js`: `/` y `/index.html` redirigen a `/app/intents`; se conservaron los cambios existentes en las respuestas RFC 9457 de `/api/file`.
- `src/app/intents/intent-list/intent-list.component.ts`: conserva la lista y sus datos actuales.
- `src/app/intents/intent-detail/intent-detail.component.ts` y su prueba: el componente ya no se usa al incrustar el pipeline en Intents; se corrigieron sus textos y enlace para describir la ubicación actual de las fases.
- `src/app/intents/intents-view/intents-view.component.ts`: mantiene la lista de intents y aloja el flujo de fases/etapas dentro del detalle del intent seleccionado.
- `src/app/pipeline/pipeline-view/pipeline-view.component.ts`: se usa incrustado en Intents (`embedded`), sin cargar el estado por su cuenta.
- `src/app/app-shell/app-shell.component.ts`: el menú muestra Intents, Aprobaciones y Actividad, con contador de aprobaciones pendientes.
- `src/app/approvals/models/approval-view.models.ts` y `src/app/approvals/approvals-panel/approvals-panel.component.ts`: conserva y presenta todas las opciones y documentos de cada aprobación.
- `src/app/approvals/approvals-view/approvals-view.component.ts`: coloca el documento en el panel contiguo a pendientes/historial y permite volver a Aprobaciones.
- `server/store.js`: conserva opciones del motor y omite broadcasts `sync` cuando las aprobaciones no cambiaron, evitando recargas cíclicas.
- `eslint.config.js`, `.prettierrc.json`, `.prettierignore` y `package.json`: herramientas de lint y formato del equipo (loop-back 1 de Build and Test), con scripts `npm run lint`, `npm run format:check` y `npm run format` acotados a los archivos de este cambio, y `npm run format:check:all` / `npm run format:all` para el árbol completo. `format` reutiliza la lista de `format:check` mediante `npm run format:check -- --write`.
- Pruebas: `src/app/intents/intents-view/intents-view.component.spec.ts` verifica que las fases aparecen dentro de Intents; `src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts` verifica el timeline, los artefactos y el cierre del visor al cambiar de etapa o intent.
- `src/app/intents/services/viewer-state.service.ts`: muestra toast para notificaciones SSE legibles y conserva el refresco de intents por `change`/`sync`.
- Pruebas Angular: pruebas de Intents, Pipeline, visor de documento, aprobaciones, navegación y estado SSE.
- Pruebas BDD: `features/intents.feature`, `features/intents-entry.feature`, `features/approvals.feature` y sus pasos.
- Pruebas de servidor: `server/routes-intents.test.js`, `server/store-sync.test.js` y `server/files-save.test.js`.

## Decisiones de implementación

- La raíz redirige a `/app/intents`, en vez de servir el HTML Angular bajo una URL distinta a la base `/app/`; esto preserva la resolución de assets y rutas del SPA.
- El listado de Intents conserva su formato y el pipeline se muestra en el detalle de Intents; se quitó la pestaña Pipeline del menú según la corrección de la persona.
- Las aprobaciones exponen todos los documentos/opciones que entrega el motor, y su sincronización no genera nuevos SSE sin cambios.
- El visor conserva por documento el borrador sin guardar: al cerrarlo o cambiar de etapa/intent no se pierde, y al reabrirlo se recupera con un aviso. Cancelar descarta el borrador; un guardado en curso termina aunque el visor se cierre y reactiva los botones del documento abierto. Un borrador recuperado se guarda con la versión con la que se escribió; ante un conflicto (409) el borrador se rebasa sobre la versión actual del servidor y se avisa, de modo que un nuevo guardado es una decisión explícita. El editor se bloquea mientras se guarda y el texto escrito durante el guardado se conserva como borrador en vez de descartarse. El último fallo de guardado se recuerda al reabrir el documento. Ni el guardado correcto ni la rama de conflicto (409) tocan un borrador más nuevo que otra instancia del visor haya escrito sobre el mismo documento mientras el guardado estaba en curso.
- El cliente usa el convertidor SSE/toast ya existente: notificaciones y eventos legibles conservan su nivel/mensaje; eventos de sincronización sin contenido legible no generan toast.
- El feed Actividad conserva su fuente persistente `/api/activity`; no se fusiona el canal SSE con el audit.

## Pruebas y resultados

Resultados medidos sobre el árbol actual, después de todas las correcciones:

| Comando | Resultado |
|---|---|
| `npm test` | 264 pruebas Angular aprobadas |
| `npx ng test --watch=false --code-coverage` | 264 pruebas aprobadas; cobertura de líneas 93.35 % (1039/1113) |
| `npm run test:bdd` | 64 escenarios y 630 pasos aprobados |
| `node --test server/routes-intents.test.js server/store-sync.test.js server/files-save.test.js` | 7 pruebas aprobadas |
| `npm run build:app` | Compilación de producción completada |
| `npm run lint` (`eslint server cucumber.js server.js`) | Sin hallazgos |
| `npm run format:check` (lista explícita de archivos de este cambio) | Todos con formato Prettier |

El build mostró avisos de hojas de estilo declaradas en `src/index.html` que Angular no copia (`C:\vendor\fontawesome\css\all.min.css` y `C:\tailwind.css`). El servidor las resuelve por sus rutas estáticas; esos enlaces pertenecían a cambios previos del workspace y no se modificaron en esta corrección.

La cobertura de líneas actual (93.35 %) supera el piso obligatorio de 80 % del proyecto, medida sobre el árbol entregado. `server/files-save.test.js` cubre el guardado del servidor: escritura con copia de seguridad, conflicto por versión obsoleta y rechazo sin token; no ejercita `GET /api/file`, cuya lectura está cubierta a nivel de contrato de cliente en `viewer-data.service.spec.ts`.

## Desviaciones y notas

- El código TypeScript `src/app/intents/models/intent-view.models.ts` y los módulos `server/aidlc.js` / `server/routes.js` ya contenían cambios de otros trabajos antes de esta corrección; se conservaron y se formatearon con Prettier.
- ESLint cubre el servidor CommonJS (`server/`, `cucumber.js`, `server.js`); la compilación Angular valida compilación y tipos, y `format:check` verifica Prettier solo en la lista explícita de archivos de este cambio. La persona decidió mantener ESLint en el servidor.
- `npm run format:check` y `npm run format` cubren la lista explícita del cambio; `npm run format:check:all` sobre todo el repositorio sigue señalando 42 archivos previos que este trabajo no tocó (26 en `src/app`, 14 en `server`, 2 en `features/steps`), varios de ellos de otro intent en curso. La persona decidió no reformatearlos en esta corrección. `package.json` no está excluido de Prettier y `npx prettier --check package.json` falla por sus finales CRLF; queda fuera de los scripts `format:check`/`format` por decisión de la persona.
- El workflow `.github/workflows/ci.yml` no ejecuta `lint` ni `format:check`; la persona decidió no modificarlo, de modo que T4 se verifica fuera de CI.
- Se añadieron `eslint` y `prettier` como dependencias de desarrollo (loop-back 1 de Build and Test); no se añadieron dependencias de ejecución ni migraciones.
