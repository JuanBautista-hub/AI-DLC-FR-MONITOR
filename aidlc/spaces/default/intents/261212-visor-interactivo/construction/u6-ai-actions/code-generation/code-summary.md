# Resumen de generación de código — U6: acciones de IA

## Alcance de esta corrección

Correcciones R-01–R-06 de `reviews/review-01.md`, sin editar la revisión, cambiar C4, añadir endpoints, instalar dependencias ni modificar controles de U7. El manifiesto conserva los archivos de la entrega inicial y añade todos los archivos de esta corrección.

En esta vuelta se corrigió la vinculación de trazabilidad de AC4.3.1 y de NFR1.1, NFR2.1, NFR3.1 y NFR6.1: cada destino `OK` contiene únicamente una ruta de archivo existente del workspace, sin explicación añadida al valor `target`, para que pase la validación de existencia.

En la reparación de loop-back se verificó que esos cinco destinos `OK` apuntan a archivos existentes del workspace. Las explicaciones detalladas permanecen en este resumen, fuera de los valores estructurados `target`.

## Archivos modificados

| Archivo | Cambio |
|---|---|
| `src/app/ai/ai-action.models.ts` | Modelo público C5 `AiAction`, identificador, instantánea y estados `idle/streaming/done/error`. |
| `src/app/ai/ai-actions.service.ts` | Instantánea congelada, identificadores nuevos, actividad compartida también para conversación general, aviso de rechazo, entrada `requestQuickQuery` sin envío y limpieza por identificador. |
| `src/app/ai/ai-actions.service.spec.ts` | Ocho pruebas del servicio/protocolo/búfer, incluidas concurrencia y consulta rápida. |
| `src/app/ai/ai-view/ai-view.component.ts` | Recuperación contextual, Reintentar, acumulador nuevo, cancelación inmediata, descarte tardío, consumo único por id, foco y notificación incremental a Angular. `done` no espera el cierre HTTP. |
| `src/app/ai/ai-view/ai-view.component.spec.ts` | Se conserva la prueba anterior de configuración/documentos y se añaden doce pruebas integradas C4/SSE/DOM. |
| `src/app/app-shell/app-shell.component.ts` | Aviso visible incluso con flotante cerrado, activador contextual, foco diferido y alternativa estable al cerrar. Cambiar solo el estado de la acción no vuelve a abrir el flotante. |
| `src/app/app-shell/app-shell.component.spec.ts` | Recorrido de foco, Escape, restauración, alternativa y conservación de consulta en la instancia diferida existente. |
| `src/app/ai/ai-actions-route.spec.ts` | Ruta real Angular con shell, workspace, controles de bloque, índice y render; medición de salto durante SSE simulado. |
| `scripts/karma.ai-actions.conf.cjs` | Perfil local Chrome; hereda configuración y umbral global sin modificarlos. |
| `features/ai-actions.feature`, `features/steps/ai-actions.steps.ts` | Cinco escenarios; el escenario integrado ejecuta los specs reales de navegador mediante el CLI existente, sin duplicar el asistente en un doble. |
| `server/services/ai.ts`, `server/tests/ai-privacy.test.js` | Registro genérico del fallo del proveedor y regresión con marcadores ficticios de contenido/credenciales. |
| Artefactos de `code-generation/` | Manifiesto, trazabilidad, instrucciones y este resumen actualizados; al plan solo se añaden marcas de finalización. |

La integración existente en `workspace-view.component.ts` se conserva sin cambios adicionales: el servicio rechaza la entrada y el shell presenta el aviso compartido. Los builds regeneraron `dist/` y las pruebas actualizaron caché/cobertura; no se restauraron ni descartaron cambios ajenos.

## Decisiones y correcciones

- **R-01:** el error conserva mensaje e instantánea; Reintentar crea un id y acumulador nuevos y vuelve a enviar `paths: []`, `history: []`, token existente y exactamente el mismo contexto. Incluye error HTTP, cancelación y cierre prematuro.
- **R-02:** la actividad compartida comienza antes del `fetch`, incluso en chat general. Una segunda acción se rechaza con `role=alert`; la respuesta vieja no limpia ni completa el reintento activo.
- **R-03:** `AiAction` pertenece a U6. `requestQuickQuery(prompt, trigger?)` abre/precarga y espera envío explícito; U7 sigue siendo dueño de sus controles.
- **R-04:** se conserva el activador original también al reintentar. Preguntar/consulta rápida enfoca la consulta; Resumir, el encabezado. Cerrar restaura activador conectado o lanzador estable, sin cancelar.
- **R-05:** selección e historial previos no vacíos permiten comprobar aislamiento real del cuerpo C4. Se ejercitan órdenes de carga de configuración/token, terminales, cancelación, reintento, respuesta HTTP tardía, salida textual segura y render antes de `done`.
- **R-06:** se reemplaza exclusivamente el mensaje crudo del registro interno del proveedor. Es la excepción al límite “no modificar el servidor” solicitada expresamente en el despacho y diseño de seguridad; el contrato de red permanece igual.

## Evidencia Red → Green

Esta corrección no atribuye una cadencia test-first a la implementación anterior.

1. Línea base intacta: seis pruebas auxiliares Angular y tres escenarios BDD pasaban.
2. Antes de implementar las correcciones, el escenario nuevo falló por ausencia de `requestQuickQuery`; los specs del servicio y del asistente no compilaban por ausencia de `AiAction.id/status`, actividad y entrada rápida. La regresión del servidor falló porque los marcadores aparecían en el registro.
3. La prueba de foco contextual falló antes del cambio de foco/restauración; posteriormente los 21 casos iniciales integrados pasaron.
4. La primera medición de ruta falló: contexto Karma de 1006 px y comprobación antes de terminar el desplazamiento suave. Se corrigió el montaje del contexto a 1024×768 y se midió visibilidad real, manteniendo la producción de fragmentos independiente del salto. No se suplantó `scrollIntoView`.
5. La prueba adicional `done` sin cierre falló con `busy/active=true`; se corrigió la finalización al recibir el terminal. La prueba de preservación del activador durante reintento también falló antes de conservarlo.

## Resultados ejecutados

| Comando | Resultado observado |
|---|---|
| `npx ng test --watch=false --include='src/app/ai/ai-actions.service.spec.ts'` | 8/8 correctas. |
| Integración con perfil Chrome1024 de `unit-test-instructions.md` | Primera ejecución verde: 25/25; la suite completa posterior incluye los casos adicionales. |
| `npx ng test --watch=false --code-coverage --reporters=dots --progress=false` | 408/408 correctas; 91,50 % de líneas (1906/2083). |
| `npm run verify:coverage` | Piso Angular de 80 % superado; `coverage/aidlc-viewer-app/lcov.info`. |
| `npm run test:server:coverage` | 89/89 correctas; 88,69 % de líneas; piso 80 % superado. |
| `npm run build:server` y `node --test server/tests/ai-privacy.test.js server/tests/ai.test.js` | Compilación y 5/5 pruebas correctas, incluida privacidad. |
| `npx cucumber-js features/ai-actions.feature` | 5/5 escenarios, 63/63 pasos correctos, incluido Chrome integrado. |
| `npx cucumber-js` | 110/110 escenarios, 1509/1509 pasos correctos. |
| `npm run build:app` | Correcto; advertencias existentes CommonJS de xterm. |
| `npm run lint` | Correcto. La invocación adicional de ESLint sobre el step BDD avisa que su configuración no cubre `features/`; no se presenta como lint efectivo de ese archivo. |
| Prettier explícito sobre los doce archivos de código/configuración de esta corrección | Correcto. |
| `npm run format:check:all` | Falló: 129 archivos ajenos a esta corrección no cumplen el formato global. No se reformatean ni se modifica el gate para ocultarlo. |

**Rendimiento integrado observado:** Chrome Headless 159/Windows, contexto de navegador 1024×768, documento determinista de 500 líneas e índice listo, 50 fragmentos de 256 caracteres cada 100 ms durante 5 segundos. En la última ejecución ensamblada: encabezado visible en **698,6 ms**, duración **5038,1 ms**, con respuesta parcial visible antes de `done`. El recorrido activa Resumir desde el control real del bloque, minimiza sin cancelar, restaura foco y usa el índice real. Es integración de navegador con HTTP/proveedor simulados, **no** un E2E contra servidor/proveedor real ni una medición del proveedor externo.

## Límites y pendientes de integración

- El piso de cobertura no se rebaja ni se excluyen archivos. Las verificaciones locales pasan; no se afirma una ejecución remota de CI.
- El formato global sigue impidiendo afirmar que todos los gates del repositorio están verdes. Su corrección transversal queda fuera de R-01–R-06.
- No se ejecutó un proveedor real, auditoría manual de lector de pantalla ni un E2E de servidor completo; las pruebas verifican foco/roles y salida textual en Chrome.
- U7 debe conectar sus controles a la entrada pública; no se implementan esos controles aquí.
