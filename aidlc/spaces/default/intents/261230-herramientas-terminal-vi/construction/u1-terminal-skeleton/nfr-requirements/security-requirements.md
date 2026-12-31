# Requisitos de seguridad — NFR Requirements (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (flujos F1–F6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR1.1–BR1.7, BR2.1, BR2.4, BR3.6, BR5.7, BR5.8, BR6.1)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR2, FR1)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/nfr-requirements-questions.md` (Q2 = A, Q3 = A)

## Requisitos

| ID | Requisito | Criterio verificable | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR2.1 | Allowlist de lanzadores aplicada en backend: `POST /api/agent/start` acepta solo `""` (solo shell), `opencode`, `claude` y `kiro-cli` por coincidencia exacta, sin recortar espacios ni ignorar mayúsculas; un lanzador no permitido devuelve `400` RFC 9457 (`application/problem+json` con `type`, `title`, `status`, `detail`, `instance`) y no abre ni modifica la sesión PTY. `TerminalSession` revalida la política antes de inyectar el comando. | Pruebas de servidor para los 4 valores permitidos y para rechazos representativos (`"OpenCode"`, `"claude; algo"`, `" opencode "`, `"   "`, no cadena); ninguna sesión PTY creada o alterada en rechazo. | NFR2, FR1.1–FR1.4 | BR1.1–BR1.5 |
| NFR2.2 | Autorización de origen y token en todas las rutas `/api/agent*`: lecturas (`GET /api/agent`, `GET /api/agent/files`) exigen `sameOrigin`; escrituras (`start`, `input`, `resize`, `stop`) exigen `trustedLocal` o `sameOrigin` + cabecera `x-viewer-token` igual al token del proceso; una petición no autorizada responde `403` RFC 9457 sin tocar el PTY. | Pruebas de servidor de 403 por origen/token ausente o incorrecto; la sesión PTY no cambia. | NFR2, FR1.3 | BR1.6, BR2.9; C1 |
| NFR2.3 | Sin exposición de secretos: ni tokens, ni secretos, ni cuerpos crudos, ni stack traces, ni detalles internos en logs, URLs, respuestas de error o mensajes visibles; los `5xx` usan detalle genérico (`sendFailure`) y registran la causa solo en consola; los mensajes de error al operador son claros en español. | Revisión de plantillas de error y pruebas de que un 5xx no filtra el mensaje interno; la UI nunca muestra JSON crudo ni tokens. | NFR2 | BR1.7, BR6.1, BR6.3 |
| NFR2.4 | `localStorage` solo guarda el último lanzador y el historial (máximo 20 comandos), aislados por `space` y `projectKey` bajo `aidlc-viewer:terminal:<space>:<projectKey>`; nunca se persiste salida de terminal, archivos, tokens ni secretos; un `localStorage` no disponible, corrupto o con cuota agotada degrada sin bloquear el inicio ni borrar un último lanzador válido. | Pruebas de `TerminalPreferencesStore` con almacenamiento sano, corrupto, no disponible y cuota agotada; inspección de claves: solo último lanzador e historial. | NFR2, FR6.3, FR6.4 | BR5.6–BR5.8; C3 |
| NFR2.5 | Confinamiento de rutas y lectura sin mutación: el `artifactPath` de un Gate se resuelve solo dentro de la carpeta de la etapa dentro de la raíz del proyecto (`.md` más reciente; en Construction entre `<record>/construction/<unit>/<stage>/` de las unidades), rechazando escapes, symlinks fuera de la raíz y ocultos; `TerminalContextProvider` nunca modifica archivos del intent; los archivos mencionados en la salida solo se listan si son abribles y del proyecto. | Pruebas unitarias de confinamiento (ruta con `..`, symlink, archivo fuera del proyecto, carpeta vacía → `artifactExists=false`); sin escrituras en el árbol del intent. | NFR2 | BR2.5, BR3.3, BR3.6; C1 |
| NFR2.6 | Validación y saneamiento en las fronteras: cuerpos JSON con límite (64 KB `start`, 256 KB `input`, 4 KB `resize`), JSON inválido o excesivo → `400` RFC 9457; `command` validado contra la allowlist exacta (evita inyección de comandos en el shell); `cols`/`rows` acotados a 2–500 y 1–300; `cwd` por defecto `projectRoot`; la sesión PTY única escribe en el shell solo a partir de la allowlist o de la entrada de teclado del operador. | Pruebas de servidor de límites, JSON inválido y acotado de `cols`/`rows`; sin interpolar `command` fuera de la allowlist. | NFR2 | BR1.1, BR2.1, BR2.6; C1 |

## Modelo de amenazas consideradas

| Amenaza | Mitigación en U1 |
|---|---|
| Inyección de comandos en el shell vía `POST /api/agent/start` | Allowlist exacta en `TerminalLauncherPolicy` y revalidación en `TerminalSession` (BR1.1, BR1.2); `command` vacío = solo shell (BR1.3). |
| Petición cruzada desde otra web o proceso local no confiable | `sameOrigin` en lecturas; `trustedLocal` o `sameOrigin` + `x-viewer-token` en escrituras (BR1.6). |
| Fuga de tokens/secretos por errores, logs o mensajes | Detalle genérico en 5xx, sin cuerpos crudos ni tokens (BR1.7, BR6.1). |
| Persistencia indebida de salida o datos sensibles en el navegador | Solo último lanzador e historial en `localStorage` namespaced (BR5.7, BR5.8). |
| Escape de rutas al abrir artefactos de Gate o archivos mencionados | Confinamiento a la raíz del proyecto, rechazo de symlinks/`..`/ocultos (BR3.3, BR3.6, BR2.5). |
| Cuerpos enormes o parámetros fuera de rango | Límites por ruta, acotado de `cols`/`rows`, `400` RFC 9457 (BR2.1). |

## Requisitos de cumplimiento

- No hay requisitos regulatorios ni de cumplimiento en el alcance (`scope-document.md`); solo local, sin datos personales ni servicios cloud. Ninguna obligación adicional de retención o auditoría.
