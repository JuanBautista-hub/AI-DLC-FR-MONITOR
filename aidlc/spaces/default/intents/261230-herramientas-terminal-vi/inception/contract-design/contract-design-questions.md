# Contract Design — Preguntas de contratos

## Q1. [Contratos] ¿Qué fronteras y superficies fijamos como contratos formales?

El sistema es local y monolítico, pero tiene 4 unidades con aristas U1→U2, U2→U3, U1→U4 y U2→U4. La UI Angular consume la API HTTP/SSE del backend, se comunica contenedor↔hijos con inputs/outputs y la suite Playwright consume la UI real. No existe una API pública fuera de la aplicación local.

- A. Fijar contratos para: API HTTP interna `/api/agent*` (OpenAPI), eventos SSE `agent`/`change` (AsyncAPI), contrato de estado/eventos Angular contenedor-hijos y preferencias (`TerminalUiState`, `TerminalPreferencesStore`), y contrato de selectores/flujo E2E para Playwright; sin nueva API pública externa. (Recomendada)
- B. Fijar solo la API HTTP `/api/agent*`; dejar SSE, UI y E2E sin especificación formal.
- C. Fijar solo los contratos Angular internos; dejar la API HTTP fuera porque ya existe.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Fijar contratos para la API HTTP interna `/api/agent*`, eventos SSE `agent`/`change`, contrato Angular contenedor-hijos y preferencias, y contrato de selectores/flujo E2E; sin nueva API pública externa).

## Q2. [Contratos] ¿Qué mecanismo de integración usamos en cada frontera?

- A. REST/HTTP síncrono para comandos y consulta de estado; SSE asíncrono para `agent`/`change` como señal de refresco; contrato Angular de inputs/outputs y modelos TypeScript compartidos para la UI; selectores DOM/ARIA y ejecución local para E2E. (Recomendada)
- B. Todo por HTTP polling síncrono, sin SSE ni contrato de eventos.
- C. Todo por eventos SSE/AsyncAPI, incluidas las acciones de inicio/entrada/resize/stop.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (REST/HTTP síncrono para comandos y estado; SSE asíncrono para `agent`/`change` como señal de refresco; inputs/outputs Angular y modelos TypeScript para la UI; selectores DOM/ARIA y ejecución local para E2E).

## Q3. [Contratos] ¿Quién es dueño de cada contrato y cómo se gobiernan los cambios?

- A. U1 es dueña de la API HTTP/SSE, del contrato de estado base `TerminalUiState` y del esquema de `TerminalPreferencesStore`; U2 es dueña de las extensiones de header/contexto/feedback y barra de comandos; U3 es dueña de las extensiones de búsqueda/ventana/menús/PiP y xterm; U4 es dueña de la suite E2E pero consume selectores/contrato propiedad de U1/U2. Todo cambio contractual se refleja en `contract-summary.md`. (Recomendada)
- B. U1 es dueña de todos los contratos, incluidos UI y E2E; las demás unidades solo consumen.
- C. Cada unidad es dueña solo de su código y no hay dueño único de los contratos compartidos.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (U1 dueña de API HTTP/SSE, `TerminalUiState` base y `TerminalPreferencesStore`; U2 dueña de header/contexto/feedback y barra de comandos; U3 dueña de búsqueda/ventana/menús/PiP y xterm; U4 dueña de E2E y consume selectores de U1/U2; cambios reflejados en `contract-summary.md`).

## Q4. [Contratos] ¿Qué política de versionado y cambios incompatibles aplicamos?

- A. Sin versionado de URL en la aplicación local; solo cambios aditivos, campos opcionales y consumidores que ignoran campos desconocidos; cualquier cambio incompatible se coordina en el mismo PR actualizando proveedor, consumidor y `contract-summary.md`. (Recomendada)
- B. Versionado semántico estricto con prefijos `/v1`, `/v2` y soporte simultáneo de versiones antiguas.
- C. Sin política: cada unidad cambia su contrato cuando lo necesite.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Sin versionado de URL; solo cambios aditivos, campos opcionales y consumidores que ignoran campos desconocidos; cambios incompatibles coordinados en el mismo PR actualizando proveedor, consumidor y `contract-summary.md`).

## Q5. [Contratos] ¿Qué comportamiento de error, timeout y reintento fijamos?

- A. Errores HTTP con RFC 9457 `application/problem+json` y códigos 400/403/404/409/500; la UI normaliza a mensajes claros sin exponer cuerpos crudos; `retry` se resuelve por tipo de error (allowlist → `Elegir lanzador` abre `LauncherMenu` y enfoca el primer lanzador permitido; conexión/PTY → reintenta inicio con último lanzador; estado/métricas → repite `GET /api/agent`); SSE solo dispara re-consulta deduplicada; E2E falla con causa clara si faltan navegador/servidor. (Recomendada)
- B. Errores como texto plano, sin RFC 9457, y reintentos automáticos ilimitados en todas las capas.
- C. Sin timeouts ni reintentos; cualquier error cierra la ventana.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Errores RFC 9457 `application/problem+json`; UI normaliza a mensajes claros; `retry` por tipo de error; SSE solo dispara re-consulta deduplicada; E2E falla con causa clara si faltan navegador/servidor).

## Consolidated Summary Confirmation

- Q1: fijar contratos para la API HTTP interna `/api/agent*` (OpenAPI), eventos SSE `agent`/`change` (AsyncAPI), contrato Angular contenedor-hijos y `TerminalPreferencesStore` (shared-schema) y selectores/flujo E2E para Playwright; sin nueva API pública externa.
- Q2: REST/HTTP síncrono para comandos y estado; SSE asíncrono para `agent`/`change` como señal de refresco; inputs/outputs Angular y modelos TypeScript para la UI; selectores DOM/ARIA y ejecución local para E2E.
- Q3: U1 dueña de API HTTP/SSE, estado base `TerminalUiState` y esquema de `TerminalPreferencesStore`; U2 dueña de header/contexto/feedback y barra de comandos; U3 dueña de búsqueda/ventana/menús/PiP y xterm; U4 dueña de la suite E2E y consume selectores de U1/U2; todo cambio se refleja en `contract-summary.md`.
- Q4: sin versionado de URL; solo cambios aditivos, campos opcionales y consumidores que ignoran campos desconocidos; cambios incompatibles coordinados en el mismo PR actualizando proveedor, consumidor y `contract-summary.md`.
- Q5: errores RFC 9457 `application/problem+json` (400/403/404/409/500); UI normaliza a mensajes claros sin exponer cuerpos crudos; `retry` por tipo de error (allowlist, conexión/PTY, estado/métricas); SSE solo dispara re-consulta deduplicada; E2E falla con causa clara si faltan navegador/servidor.

- Looks correct
- Request changes

[Answer]: Looks correct
