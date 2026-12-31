# Requisitos de fiabilidad — NFR Requirements (u1-terminal-skeleton)

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/functional-spec.md` (flujos F1–F7 y máquinas de estado)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/functional-design/rules.md` (BR2.3, BR2.4, BR2.7, BR2.8, BR3.4, BR3.5, BR4.2, BR5.4, BR6.1–BR6.4, BR7.1–BR7.5)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md` (NFR3, NFR4)
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/contract-design/contract-summary.md` (C1–C3; timeouts y degradación)
- `aidlc/spaces/default/codekb/aidlc-viewer/technology-stack.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/construction/u1-terminal-skeleton/nfr-requirements/nfr-requirements-questions.md` (Q5 = A)

## Contexto

No hay SLA/SLO formal ni requisitos de alta disponibilidad: la herramienta corre en local y su degradación esperada es "la ventana sigue operativa y explica el problema". La fiabilidad de U1 es, sobre todo, usabilidad y estados (NFR4) y accesibilidad (NFR3) en todos los caminos de éxito, error y degradación.

## Requisitos — Usabilidad y estados (NFR4)

| ID | Requisito | Criterio verificable | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR4.1 | La ventana define y muestra los estados vacío, carga, éxito, error y parcial con el copy exacto de `interaction-spec.md`: vacío (`No hay sesión activa. Pulsa Iniciar y elige un lanzador permitido.` / `La sesión se abrirá en esta terminal.`), carga (`Conectando...` y `Cargando estado de la terminal...`), éxito (xterm activo), error (franja inline `role="alert"` + acción) y parcial (degradaciones no bloqueantes); `sessionState` solo usa `idle`, `loading`, `active`, `error` y `sessionActive` es independiente. | Pruebas de componente/BDD para cada estado y transición de la máquina de estados de la ventana y de `TerminalXtermArea`. | NFR4 | BR6.3, BR6.4, BR7.2, BR7.3; F1–F7 |
| NFR4.2 | Degradación clara sin romper la ventana: PTY no disponible (`available=false`, `501`, mensaje `La terminal no está disponible en este entorno. La ventana sigue abierta para reintentar.`), fallo de `os` (`CPU n/d` o `CPU/RAM: No disponible`), `aidlc-state.md` ilegible (`Gate: error` / `Contexto no disponible`), `localStorage` no disponible o corrupto (menú operativo, historial `Sin comandos recientes`, sin borrar el último lanzador válido) y `aidlc-state.md` sin Gate claro (`Gate no detectado`, modo manual). | Pruebas de servidor/UI de cada degradación; ninguna rompe la sesión ni la ventana. | NFR4 | BR2.4, BR3.4, BR3.5, BR4.2, BR5.8 |
| NFR4.3 | Reintento manual por tipo de error base (allowlist → `Elegir lanzador` sin reenviar la petición rechazada; connection/session-start → `Reintentar` con el último lanzador permitido válido), sin bucles automáticos; un error nunca rompe ni cierra una sesión activa previa; la sesión PTY sobrevive al desmontaje de la UI y solo se detiene por acción explícita; el aviso de espera aparece a los 5 s con reintento manual. | Pruebas de que un fallo con sesión previa conserva `sessionActive=true` y la sesión; 0 reintentos automáticos; `stop` solo bajo petición. | NFR4 | BR2.3, BR5.4, BR6.2, BR6.3, BR6.4 |
| NFR4.4 | Sin pérdida de datos aceptados: la sesión PTY y su buffer viven en el backend; un fallo de refresco muestra alerta de carga y la siguiente acción del operador o un evento SSE posterior disparan una re-consulta deduplicada; la salida nunca se persiste en disco ni en `localStorage`; el fin del proceso PTY deja la sesión en estado vacío con `exitCode` visible en `info`. | Pruebas de sesión tras fallo de refresco; `localStorage` sin salida ni archivos; estado `running=false` y `exitCode` tras `onExit`. | NFR4, FR6.3 | BR2.5, BR2.8, BR6.5, BR5.7 |

## Requisitos — Accesibilidad (NFR3, WCAG 2.1 AA)

| ID | Requisito | Criterio verificable | Origen | Reglas relacionadas |
|---|---|---|---|---|
| NFR3.1 | Navegación completa por teclado y foco visible: foco inicial en `[> Iniciar]` al abrir la ventana, orden lógico de tabulación, `Tab` no cambia la selección de chips (U2), menú Iniciar operable con flechas/`Enter`/`Espacio`/`Escape` con retorno de foco a `[> Iniciar]`, y todo control tiene foco visible. | Pruebas de teclado/aceptación del foco; ningún control inalcanzable por teclado. | NFR3 | BR5.5, BR7.1, BR7.5 |
| NFR3.2 | Contraste y estados no solo por color: texto con contraste mínimo 4.5:1 y componentes/iconos 3:1; cualquier estado (último lanzador, selección, error, deshabilitado) se comunica con icono + texto + borde/marca además del color. | Revisión de tokens de Tailwind y checklist de accesibilidad (`accessibility-checklist.md`); estados con icono/texto. | NFR3 | BR5.1, BR6.3, BR7.1 |
| NFR3.3 | Roles y etiquetas ARIA correctos: `role="dialog"` con `aria-modal="false"` y `aria-labelledby` al `h2` `Terminal del agente`, landmarks `header` y `main` (`aria-label="Salida de la terminal"`), `role="menu"`/`menuitem` con `aria-haspopup`/`aria-expanded`, `aria-label` en controles de icono (`Iniciar sesión de terminal`), `aria-disabled` sin `disabled` nativo en controles deshabilitados, `role="alert"` en errores y `role="status"` en carga. | Pruebas de plantilla/aceptación de atributos ARIA y nombres accesibles. | NFR3 | BR5.2, BR5.5, BR6.3, BR7.1, BR7.4, BR7.5 |
| NFR3.4 | Anuncios accesibles: los errores se anuncian con `role="alert"`, la carga con `role="status"`, las confirmaciones breves y los avisos con `aria-live="polite"`; el texto de los avisos no se mezcla con los botones; cuando exista diálogo modal (extensión U3) se usa `role="dialog"`/`aria-modal="true"` y se cierra con `Escape`. | Pruebas de regiones vivas y copy accesible; el aviso y los botones son nodos separados. | NFR3 | BR6.3, BR7.1, BR7.3 |

## Política de disponibilidad y recuperación

- **Sin SLA/SLO formal**: U1 es una herramienta local; no hay objetivos de disponibilidad medidos ni alertas.
- **Recuperación**: tras un fallo de carga o de inicio el operador reintenta manualmente; al reiniciar el servidor local la sesión PTY arranca de cero (no hay persistencia de sesión) y la ventana refleja el estado real (`idle`).
- **Respaldo**: U1 no persiste datos propios; las únicas preferencias (último lanzador, historial) son recreables y su pérdida no bloquea el uso. El árbol `aidlc/` es la fuente de verdad y no lo modifica U1.
