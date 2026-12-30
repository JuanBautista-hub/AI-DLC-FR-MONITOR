# Requirements Analysis — Questions

## Q1. [Producto] ¿Qué lanzadores debe permitir la allowlist de `/api/agent/start`?

Hoy el endpoint acepta cualquier `command` libre; el catálogo de la UI muestra `opencode`, `claude`, `kiro-cli` y `Otro (solo terminal)` (comando vacío).

- A. Permitir solo los launchers del catálogo del visor: `opencode`, `claude`, `kiro-cli` y comando vacío (solo shell); cualquier otro valor se rechaza.
- B. Permitir esos tres más cualquier runner del catálogo `/aidlc` de `command-catalog.ts`.
- C. Permitir solo `opencode`, `claude` y `kiro-cli` (rechazar también el comando vacío).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Permitir solo los launchers del catálogo del visor: opencode, claude, kiro-cli y comando vacío para solo shell; cualquier otro valor se rechaza).

## Q2. [Producto] ¿Con qué código de estado debe rechazarse un lanzador no permitido?

El rechazo debe ser un error RFC 9457 (`application/problem+json`) con `type/title/status/detail/instance`.

- A. `400 Bad Request`.
- B. `403 Forbidden`.
- C. `422 Unprocessable Entity`.
- D. No definido; que lo fije el diseño.
- X. Other (please specify)

[Answer]: A (400 Bad Request con formato RFC 9457 application/problem+json).

## Q3. [Arquitectura] ¿De dónde salen las métricas CPU/RAM del chip de estado y con qué cadencia se actualizan?

El intent pide un chip de estado enriquecido con CPU/RAM del sistema usando el módulo `os` de Node.

- A. Nuevo endpoint local de estado del sistema que devuelve CPU/RAM con el módulo `os`; el chip lo consulta al abrir la ventana y lo refresca cada 5 segundos (con degradación si falla).
- B. Añadir CPU/RAM a la respuesta existente de `GET /api/agent` (info) y refrescarlo en el mismo ciclo de estado de la sesión.
- C. Solo una lectura puntual al iniciar la ventana, sin refresco periódico.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: B (Añadir CPU/RAM a la respuesta existente o canal de estado/SSE de GET /api/agent y refrescarlo en el mismo ciclo de estado, para no abrir un endpoint ni un polling separado).

## Q4. [Producto] ¿Qué debe hacer exactamente cada herramienta de xterm (búsqueda, enlaces de rutas y exportar buffer)?

Wireframes fija su ubicación (búsqueda en barra superior, rutas clicables en la salida, exportar buffer en el menú de ventana), pero no el comportamiento detallado.

- A. Búsqueda con siguiente/anterior y resaltado; rutas de archivo del proyecto clicables que abren el archivo en el visor; exportar buffer como descarga de texto plano (p. ej. `.txt`).
- B. Búsqueda con siguiente/anterior; enlaces de rutas solo para rutas relativas al proyecto; exportar buffer copiándolo al portapapeles (sin descarga).
- C. Solo búsqueda en esta versión; enlaces de rutas y exportación quedan para más adelante.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Búsqueda con siguiente/anterior y resaltado; rutas de archivo del proyecto clicables que abren el archivo en el visor; exportar buffer como descarga de texto plano .txt).

## Q5. [Producto] ¿Qué debe persistir en `localStorage` para historial y último launcher?

El alcance pide el último launcher en la primera versión y el historial completo de comandos como deseable.

- A. Guardar el último launcher usado y un historial de comandos recientes enviados con límite (p. ej. últimos 20, más reciente primero); no persistir salida de terminal ni archivos.
- B. Guardar solo el último launcher; sin historial de comandos en esta versión.
- C. Guardar historial ilimitado de todos los comandos enviados.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Guardar el último launcher usado y un historial de comandos recientes con límite —ej. últimos 10–20, más reciente primero—; no persistir salida de terminal ni archivos).

## Q6. [Calidad] ¿Qué debe cubrir la base de pruebas E2E con Playwright?

La postura del equipo añadió Playwright como cuarto nivel permanente; `@playwright/test` aún no está en `package.json` y CI no ejecuta Playwright.

- A. Base E2E que cubra el flujo crítico de extremo a extremo: abrir `/app/terminal` → iniciar con launcher permitido → sesión visible en la terminal → aviso de espera/Gate → responder o revisar artefacto; ejecutable en local.
- B. Solo un smoke test de que `/app/terminal` carga y la ventana de terminal se muestra; sin interactuar con el PTY.
- C. Cubrir todos los flujos del visor (intents, aprobaciones, actividad, archivos) además de terminal.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Base E2E con Playwright que cubra el flujo crítico de extremo a extremo en local: abrir /app/terminal → iniciar con launcher permitido → sesión visible → aviso de espera/Gate → responder o revisar artefacto).

## Q7. [Calidad] ¿Qué requisitos no funcionales de rendimiento u observabilidad deben cumplir las mejoras?

No hay SLA formal definido; el visor es local.

- A. Sin SLA numéricos formales; solo una UI fluida en local (sin bloqueo perceptible) y degradación clara si falla el endpoint, os o localStorage.
- B. Fijar umbrales concretos (p. ej. refresco de estado ≤ 5 s, respuesta de `/api/agent/start` ≤ 1 s, UI interactiva en < 100 ms).
- C. Añadir métricas/logs de observabilidad específicos de estas mejoras.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Sin SLA numéricos formales; solo una UI fluida en local y degradación clara si falla el endpoint, os o localStorage).

## Q8. [Producto] ¿El aviso de "esperando tu respuesta" y los chips de Gate deben mostrarse también sin sesión de terminal activa?

Wireframes muestra la ventana sin sesión con `[Gate: sin gates]` y los controles de respuesta deshabilitados; no define si un Gate pendiente existente debe verse antes de arrancar la terminal.

- A. Solo con sesión activa: sin sesión, `[Gate: sin gates]` y sin aviso; los chips y el aviso aparecen al abrir sesión y detectar Gates pendientes.
- B. También sin sesión: si hay Gates pendientes en el intent activo se muestran los chips y el aviso, aunque los botones de respuesta sigan deshabilitados hasta abrir sesión.
- C. No está definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Solo con sesión activa: sin sesión se muestra [Gate: sin gates] y sin aviso; los chips y el aviso aparecen al abrir sesión y detectar Gates pendientes).

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
