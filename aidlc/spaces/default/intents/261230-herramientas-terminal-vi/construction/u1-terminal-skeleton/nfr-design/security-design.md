# Diseño de seguridad — NFR Design (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/security-requirements.md` (NFR2.1–NFR2.6)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/tech-stack-decisions.md` (NFR6.3, RFC 9457)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/performance-requirements.md` y `scalability-requirements.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (F2, F3, F7)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR1.1–BR1.7, BR2.1, BR3.3, BR3.6, BR5.7, BR5.8, BR6.1)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-design/nfr-design-questions.md` (Q2 = A)

## Modelo de defensa en profundidad

```text
Petición HTTP → comprobación de Host/Origin (lib/http.ts) → autorización de ruta (sameOrigin / trustedLocal+token)
              → validación de cuerpo y parámetros (límites, JSON, cols/rows, cwd) → allowlist (TerminalLauncherPolicy)
              → TerminalSession.start() revalida allowlist → apertura/inyección en PTY
```

Cada capa rechaza por sí sola y sin tocar la sesión PTY. No hay rate limiting adicional (Q2 = A): origen/token + allowlist exacta + revalidación en `TerminalSession` se consideran suficientes para una herramienta local.

## Decisiones de diseño

| Decisión | Diseño elegido | Alternativas descartadas |
|---|---|---|
| Política de allowlist | `TerminalLauncherPolicy` es un módulo puro con una única fuente de verdad: `ALLOWED_LAUNCHERS = ['', 'opencode', 'claude', 'kiro-cli']` (mapeo de `terminal-launchers.ts`: `opencode`, `claude`, `kiro-cli`, `Otro (solo terminal)` → `''`). `validate(input)`: si `typeof input !== 'string'` → rechazo; si el valor no está en el conjunto exacto (sin `trim`, sensible a mayúsculas) → rechazo; si está → permitido con su `command`. | Lista duplicada en la UI y en el servidor sin fuente común; comparación insensible a mayúsculas; recorte de espacios (descartados por Q1 = A de functional-design). |
| Aplicación en dos puntos | `TerminalHttpApi.start` valida con la política antes de abrir/modificar nada y responde `400` RFC 9457; `TerminalSession.start` revalida antes de abrir el PTY o inyectar el comando (defensa en profundidad). Con `command === ''` no se inyecta nada en el shell. | Validar solo en la ruta HTTP (un fallo de cableado posterior podría llegar al PTY). |
| Autorización de rutas | Lecturas `/api/agent*`: `sameOrigin(req)` (host permitido `localhost:<port>`/`127.0.0.1:<port>` y `Origin` coincide si existe). Escrituras `POST /api/agent/start|input|resize|stop`: `canWrite = trustedLocal(req) || (sameOrigin(req) && req.headers['x-viewer-token'] === config.token)`. Rechazo `403` RFC 9457 sin tocar el PTY. | Añadir token en query/URL (se filtra a logs), CORS abierto, rate limit (Q2 = A). |
| Validación de entrada | Límites de cuerpo propios por ruta (`readBody`: 64 KB `start`, 256 KB `input`, 4 KB `resize`); JSON inválido/excesivo → `400` RFC 9457 (`invalidRequest`); `cols` acotado 2–500 y `rows` 1–300; `cwd` por defecto `projectRoot` y confinado a la raíz del proyecto (una ruta resuelta fuera de `projectRoot` se rechaza con `400`); `input.data` debe ser cadena; `command` solo por allowlist. | Confiar en el cliente para los límites; aceptar `cwd` arbitrario fuera del proyecto. |
| Modelo de errores | Todas las respuestas de error usan `application/problem+json` (`type`, `title`, `status`, `detail`, `instance = url.pathname`) mediante `sendProblem`/`send`; cuerpo legado `{error}` normalizado en `lib/http.ts`; los `5xx` usan `sendFailure` (detalle genérico al cliente, causa solo en consola). La UI muestra `detail`/`title` seguro o el copy genérico; nunca JSON crudo, stack traces, tokens ni secretos. | Devolver el mensaje interno de excepciones al cliente; mostrar el cuerpo crudo en la UI. |
| Protección de datos en preferencias | `TerminalPreferencesStore` es el único acceso a `localStorage`, clave `aidlc-viewer:terminal:<space>:<projectKey>`; valor JSON con `lastLauncher` (validado contra la allowlist) e historial de hasta 20 comandos (cadenas no vacías). Lectura tolerante (`JSON.parse` en try/catch + validación de forma; entradas inválidas se descartan); escritura con try/catch (cuota); nunca guarda salida, archivos, tokens ni secretos. | Guardar el buffer o el estado de la sesión en `localStorage`; guardar historial sin validar. |
| Confinamiento de artefactos de Gate | `TerminalContextProvider` resuelve el intent activo (`aidlc/active-space` + cursor `active-intent`), la fase de cada etapa desde `## Stage Progress` y la carpeta del artefacto (`<record>/<phase>/<stage>/` o `<record>/construction/*/<stage>/` en fase Construction). Solo considera archivos `.md` regulares; resuelve la ruta real y la descarta si sale de la raíz del proyecto o es un symlink que escapa; elige el `.md` más reciente (mtime, desempate por ruta) y devuelve `artifactPath` relativo + `artifactExists`; si no hay, `artifactPath=null`. El proveedor es solo lectura: nunca escribe ni modifica archivos del intent. | Aceptar rutas del cliente para abrir artefactos; leer/escribir en el árbol del intent; usar el nombre de etapa como ruta sin validar. |
| Archivos mencionados | Reutilizar el escáner existente de `TerminalSession` (`scanForFiles`): regex sobre la salida sin ANSI, resolución dentro de `config.root`, exclusión de segmentos ocultos, comprobación `isFile()` y límites de tamaño (`maxFile`/`maxRaw`), máximo 10 y más reciente primero; `GET /api/agent/files` solo con `sameOrigin`. | Detectar archivos en el cliente (sin confinamiento de servidor). |
| Salida en la UI | Angular escapa por defecto la interpolación de texto (no se usa `innerHTML` con mensajes de error ni con salida del PTY: la salida va a xterm); los `aria-label`/`title` se construyen con literales fijos + etapa/estado. | Insertar HTML crudo desde datos del servidor. |
| Secretos y tokens | El token del proceso solo se devuelve en `GET /api/overview` a peticiones `sameOrigin` y no se registra en logs ni en URLs; los mensajes de error no incluyen cabeceras ni cuerpos de petición; `sendFailure` registra solo la causa interna en consola. | Registrar cabeceras/cuerpos completos; incluir el token en query strings. |

## Controles por capa

| Capa | Control | Requisito |
|---|---|---|
| Borde HTTP | `hostAllowed`, `sameOrigin`, `trustedLocal`, `readBody` con límite | NFR2.2, NFR2.6 |
| Ruta terminal | `canWrite`, `403` RFC 9457 sin tocar el PTY | NFR2.2 |
| Política de dominio | `TerminalLauncherPolicy.validate` exacta + revalidación en `TerminalSession` | NFR2.1, NFR2.6 |
| Respuestas de error | `Problem` RFC 9457, `sendFailure` genérico en 5xx, sin secretos | NFR2.3 |
| Cliente | `TerminalApiClient` normaliza errores; `TerminalPreferencesStore` namespaced; sin `innerHTML` | NFR2.3, NFR2.4 |
| Lecturas de disco | Confinamiento de rutas en `TerminalContextProvider` y en el escáner de archivos | NFR2.5 |

## Trazabilidad de requisitos

| Requisito | Solución de diseño |
|---|---|
| NFR2.1 | `TerminalLauncherPolicy` con allowlist exacta y aplicación en `TerminalHttpApi.start` + revalidación en `TerminalSession.start`; `''` = solo shell. |
| NFR2.2 | Autorización `sameOrigin` en lecturas y `trustedLocal`/`sameOrigin` + `x-viewer-token` en escrituras; `403` RFC 9457. |
| NFR2.3 | Modelo `Problem` RFC 9457, `sendFailure` con detalle genérico en 5xx, sin secretos/cuerpos crudos; normalización en `TerminalApiClient`. |
| NFR2.4 | `TerminalPreferencesStore` namespaced, validado y tolerante a fallos; solo último lanzador e historial. |
| NFR2.5 | Confinamiento de rutas en `TerminalContextProvider` (artefacto de Gate) y delimitación de archivos mencionados; lectura sin mutación. |
| NFR2.6 | Límites de cuerpo, JSON válido, acotado de `cols`/`rows`, `cwd` confinado, `input.data` cadena, `command` por allowlist. |

## Cumplimiento

Sin requisitos regulatorios en el alcance (`scope-document.md`); sin datos personales ni servicios externos. No se añaden controles de cumplimiento adicionales.
