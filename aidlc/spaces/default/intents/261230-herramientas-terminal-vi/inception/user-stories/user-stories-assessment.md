# Evaluación de User Stories — Mejoras de `/app/terminal` (herramientas-terminal-vi)

## Decisión

**Execute** — las historias de usuario se ejecutan y se generan `stories.md`, `personas.md`, `user-stories-assessment.md` y `traceability.json`.

## Razonamiento

El trabajo modifica una interfaz de usuario existente (`/app/terminal`) con varios flujos visibles para una persona que opera y desarrolla el visor: iniciar sesiones con lanzadores permitidos, ver estado y contexto AI-DLC, responder Gates, usar herramientas de xterm y validar el recorrido con Playwright. Aunque hay una sola persona usuaria, la funcionalidad es rica en interacción, estados de error y accesibilidad (WCAG 2.1 AA), y las prácticas del equipo exigen escenarios BDD antes de implementar y prueba unitaria TDD por unidad (`team-practices.md`). Las historias convierten `requirements.md` (FR1–FR8, NFR1–NFR6) en incrementos verificables y trazables que alimentan el diseño y la construcción.

## Factores considerados

- **Tipo de proyecto**: brownfield sobre AI-DLC-FR-MONITOR (`aidlc-viewer`), app Angular 20 standalone + servidor Node/Express local (`business-overview.md`, `component-inventory.md`).
- **Alcance funcional**: 8 capacidades (allowlist, walking skeleton, estado CPU/RAM y contexto AI-DLC, aviso de espera, herramientas xterm, historial/último launcher, ventana/menús consistentes y base E2E Playwright).
- **Personas**: una única persona operador-desarrollador local (dueño full-stack), confirmada en alcance, viabilidad, formación de equipo y mapa de interesados; se modela en `personas.md` y todas las historias la referencian.
- **Complejidad**: estados de sesión PTY, errores RFC 9457, degradación de `os`/`localStorage`/Picture-in-Picture, accesibilidad con `aria-live`, teclado y foco, y trazabilidad de requisitos.
- **Señales de calidad**: piso de 80 % de cobertura de líneas en Angular y servidor, ESLint + Prettier, CI existente y Playwright como cuarto nivel de pruebas local (`team-practices.md`, `requirements.md`).
- **Fuera de alcance**: multi-sesión PTY, migración completa de `public/` a Angular, despliegue/CI/contenedores nuevos y requisitos regulatorios (`requirements.md`).

## Áreas donde las historias aportan más valor

- **Seguridad de lanzadores**: US1.1 y US1.2 fijan la allowlist del backend, el rechazo RFC 9457 y la respuesta visible en la ventana.
- **Walking skeleton**: US2.1 define el slice mínimo de extremo a extremo (launcher permitido → `/api/agent/start` → PTY → terminal → último launcher) como primera historia vertical después de la allowlist.
- **Visibilidad y respuesta a Gates**: US3.1–US3.3 y US4.1–US4.2 cubren CPU/RAM, contexto AI-DLC, chips de Gate, `[Revisar artefacto]`, aviso accesible y comandos rápidos.
- **Productividad de terminal**: US5.1–US5.3 dividen búsqueda, rutas clicables y exportación de buffer en historias independientes.
- **Consistencia de ventana y menús**: US6.1, US6.2 y US7.1–US7.5 cubren persistencia local, header, menús `[⋮]` y `[...]`, detención de sesión y degradación de PiP.
- **Validación de extremo a extremo**: US8.1 añade la base E2E local con Playwright sin alterar el CI actual.

## Resumen de artefactos

| Artefacto | Contenido |
|---|---|
| `personas.md` | 1 persona principal (`Alex — operador-desarrollador local`) con rol, contexto, objetivos, dolores, comodidad técnica, frecuencia, accesibilidad y relación con requisitos. |
| `stories.md` | 19 historias agrupadas por FR1–FR8, con prioridad MoSCoW, dependencias, notas INVEST y criterios de aceptación dados/cuando/entonces con IDs `ACx.y.z`. |
| `traceability.json` | Cobertura de todos los `FRx.y` y `NFR1–NFR6` de `requirements.md` hacia las historias `USx.y`. |

## Fuentes

- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/requirements-analysis/requirements.md`
- `aidlc/spaces/default/codekb/aidlc-viewer/business-overview.md`
- `aidlc/spaces/default/codekb/aidlc-viewer/component-inventory.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/practices-discovery/team-practices.md`
- `aidlc/spaces/default/intents/261230-herramientas-terminal-vi/inception/user-stories/user-stories-questions.md` (Q1–Q5 y confirmación del resumen)
