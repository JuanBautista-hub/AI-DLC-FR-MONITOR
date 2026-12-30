# Refined Mockups — Preguntas de diseño

## Q1. [Diseño] ¿Qué nivel de fidelidad y formato deben tener los mockups refinados?

Los bocetos previos son ASCII de baja fidelidad y el visor es una app Angular con Tailwind + Font Awesome. Necesitamos decidir cómo se documentan los mockups refinados de `/app/terminal`.

- A. Mockups de alta fidelidad en Markdown: por cada pantalla y estado, layout ASCII anotado con medidas/espaciado/tokens existentes de Tailwind, jerarquía visual, interacciones y notas de accesibilidad; sin archivos de imagen.
- B. Mockups de fidelidad media: layouts ASCII y notas breves por estado, sin medidas detalladas.
- C. Mockups en HTML/CSS dedicados en el repositorio, además de la especificación Markdown.
- D. No definido; que lo decida la etapa de diseño.
- X. Other (please specify)

[Answer]: A (Mockups de alta fidelidad en Markdown: layout ASCII anotado con medidas/espaciado/tokens existentes de Tailwind, jerarquía visual, interacciones y notas de accesibilidad por pantalla y estado, sin archivos de imagen).

## Q2. [Diseño] ¿Cómo organizamos el header refinado en filas?

Las respuestas previas fijan la jerarquía del header (título y chip CPU/RAM a la izquierda; chips de Gate y contexto AI-DLC al centro; controles de ventana y `[Revisar artefacto]` a la derecha) y el wireframe lo reparte en varias filas. Falta concretar la disposición refinada.

- A. Mantener el esquema de filas del wireframe: fila superior con `[> Iniciar]`, título, chip CPU/RAM y controles `[-][#][PiP][x][⋮]`; debajo el contexto AI-DLC; y chips de Gate con `[Revisar artefacto]`, con envoltura al redimensionar.
- B. Compactar en dos filas: fila 1 con `[> Iniciar]`, título, CPU/RAM y controles de ventana; fila 2 con contexto AI-DLC, chips de Gate y `[Revisar artefacto]`.
- C. Una sola fila con chips de Gate y contexto truncados en un menú «más».
- D. No definido; que lo decida la etapa de diseño.
- X. Other (please specify)

[Answer]: B (Compactar en dos filas: fila 1 con [> Iniciar], título, CPU/RAM y controles de ventana [-][#][PiP][x][⋮]; fila 2 con contexto AI-DLC, chips de Gate y [Revisar artefacto]. Mantiene la jerarquía visual sin robarle demasiada altura útil al área de xterm).

## Q3. [Diseño] ¿Qué patrones de feedback, errores y confirmaciones usamos?

Hay errores de API/allowlist, avisos de espera, confirmaciones breves (copiar, exportar, limpiar) y acciones destructivas (detener sesión, cerrar con sesión activa). Necesitamos un patrón consistente para cada caso.

- A. Errores inline en la propia ventana con icono + texto claro + `Reintentar`; confirmaciones breves (copiar/exportar/limpiar) en región `aria-live`/toast no intrusivo; diálogo modal reutilizando `ConfirmationDialogComponent` para detener sesión y cerrar con sesión activa; menús con `role="menu"`, `Escape` y retorno de foco.
- B. Todos los avisos y errores con toasts globales; diálogo modal solo para cerrar/detener sesión.
- C. Errores inline; confirmaciones breves con toast global; acciones destructivas sin confirmación adicional.
- D. No definido; que lo decida la etapa de diseño.
- X. Other (please specify)

[Answer]: A (Errores inline con icono + texto claro + Reintentar; confirmaciones breves en región aria-live/toast no intrusivo; diálogo modal reutilizando ConfirmationDialogComponent para detener sesión y cerrar con sesión activa; menús con role="menu", Escape y retorno de foco).

## Q4. [Diseño] ¿Dónde se fijan los textos exactos de la interfaz?

`requirements.md` deja los textos exactos de los mensajes de error de allowlist y de los avisos de UI a criterio del diseño, siempre en español, con RFC 9457 y accesibilidad.

- A. Fijar en `interaction-spec.md` todos los textos exactos en español de etiquetas, tooltips, `aria-label`, errores y avisos, coherentes con RFC 9457 y accesibilidad.
- B. Fijar solo etiquetas, tooltips y `aria-label`; dejar los textos de error y avisos a functional-design.
- C. Dejar todos los textos a functional-design; en esta etapa solo la estructura.
- D. No definido; que lo decida la etapa de diseño.
- X. Other (please specify)

[Answer]: A (Fijar en interaction-spec.md todos los textos exactos en español de etiquetas, tooltips, aria-label, errores y avisos, coherentes con RFC 9457 y accesibilidad).

## Q5. [Diseño] ¿Qué alcance de estados y adaptación al redimensionar documentamos?

El producto es solo para escritorio Windows con Chrome/Edge, con ventana flotante redimensionable y minimizable; NFR4 exige estados vacío, cargando, éxito, error y parcial.

- A. Documentar los 5 estados en `mockups.md` e `interaction-spec.md` para la ventana y para cada componente reutilizable (header, chips, barra de aviso, barra de comandos, búsqueda, menús y diálogo), y definir la adaptación al redimensionar la ventana flotante con ancho mínimo de 640 px y envoltura/scroll, sin diseño móvil.
- B. Documentar los 5 estados solo a nivel de ventana completa, con notas puntuales en componentes y sin adaptación al redimensionado más allá del ajuste de xterm.
- C. Incluir también breakpoints móvil/tablet aunque el producto solo use escritorio Windows.
- D. No definido; que lo decida la etapa de diseño.
- X. Other (please specify)

[Answer]: A (Documentar los 5 estados —vacío, cargando, éxito, error y parcial— en mockups.md e interaction-spec.md tanto para la ventana como para cada componente reutilizable, y definir la adaptación al redimensionar con ancho mínimo de 640 px y envoltura/scroll, sin diseño móvil).

## Q6. [Diseño] ¿Qué nivel de mapeo a componentes Angular y sistema de diseño quieres?

El visor usa Angular 20 standalone con signals, Tailwind + Font Awesome, `AgentTerminalComponent` (~882 líneas), `ConfirmationDialogComponent` y tokens en `web/tailwind.css`. `design-system-mapping.md` e `interaction-spec.md` deben orientar la construcción posterior.

- A. Mapear cada componente de UI a componentes standalone o partes de `AgentTerminalComponent` (existentes o nuevos con nombre propuesto), clases/tokens Tailwind y controles reutilizados (`ConfirmationDialogComponent`), sin crear archivos de código en esta etapa.
- B. Mapear solo tokens, clases y patrones visuales del sistema; la estructura de componentes queda para Domain Design.
- C. Proponer una librería de componentes UI nueva separada del shell Angular actual.
- D. No definido; que lo decida la etapa de diseño.
- X. Other (please specify)

[Answer]: A (Mapear cada componente de UI a componentes standalone o partes de AgentTerminalComponent, clases/tokens Tailwind y controles reutilizados como ConfirmationDialogComponent, sin crear archivos de código en esta etapa).

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
