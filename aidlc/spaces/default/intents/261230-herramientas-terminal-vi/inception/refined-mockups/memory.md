# Refined Mockups — Memory

## Interpretations

- 2026-12-30T15:41:43Z — Se reutilizan las decisiones previas de rough-mockups y user-stories sin volver a preguntarlas: ventana flotante en `/app/terminal`, jerarquía del header, Tailwind + Font Awesome locales con tema claro/oscuro, solo escritorio Windows/Chrome-Edge con ventana redimensionable/minimizable, WCAG 2.1 AA como línea base y ubicación de búsqueda/rutas/exportar/historial. Las preguntas nuevas se centran en fidelidad de mockups, filas del header, feedback/confirmaciones, ubicación del copy, alcance de estados/redimensionado y mapeo a componentes Angular.
- 2026-12-30T15:48:13Z — Respuestas Q1 = A (mockups de alta fidelidad en Markdown con medidas/tokens/notas de accesibilidad), Q2 = B (header en dos filas), Q3 = A (errores inline, confirmaciones breves `aria-live`, diálogo reutilizado para acciones destructivas, menús accesibles), Q4 = A (copy exacto en `interaction-spec.md`), Q5 = A (5 estados en ventana y componentes, ancho mínimo 640 px, sin móvil), Q6 = A (mapeo a componentes Angular/Tailwind/Font Awesome sin crear código). Resumen confirmado con `Looks correct`.

## Deviations

## Tradeoffs

- 2026-12-30T15:48:13Z — Se optó por un header de dos filas (Q2 = B) frente al esquema de cuatro filas del wireframe, para conservar jerarquía visual sin restar altura útil a xterm; los chips de Gate/contexto envuelven o hacen scroll horizontal accesible a partir de 640 px.

## Open questions

- Ninguna pendiente de diseño; los textos exactos y estados quedaron fijados en `interaction-spec.md` y `mockups.md`; quedan para construcción las verificaciones de la checklist de accesibilidad y las pruebas definidas en `team-practices.md`.

## Tradeoffs (revisión)

- 2026-12-30T16:01:20Z — Revisión tras Request Changes: se resolvieron R-01–R-08 en `interaction-spec.md` y `mockups.md` (Request Changes inserta prefijo en xterm, estados minimizada/maximizada, `[> Iniciar]` e historial accionable con sesión activa, glifo `[⋮]`, copy CPU/RAM unificado, copy de estados vacío/carga, recálculo de Revisar artefacto por chip y `[...]` deshabilitado sin sesión); la nueva revisión salió READY con 6 puntos menores abiertos para el gate.
