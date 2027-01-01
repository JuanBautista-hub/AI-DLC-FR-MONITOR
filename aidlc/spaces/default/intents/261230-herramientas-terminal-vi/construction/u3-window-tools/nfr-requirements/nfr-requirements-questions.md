# NFR Requirements — Preguntas (u3-window-tools)

Alcance de esta pasada: U3 `u3-window-tools` (kind `ui`, complejidad L): búsqueda en la salida de `xterm`, rutas de proyecto clicables y accesibles por teclado, exportación/copia/limpieza, menús `[⋮]`/`[...]`, detener/cerrar con confirmación, controles de ventana `[-][#][PiP][x]` y degradación de Picture-in-Picture.

## Q1. [Arquitectura] ¿Se permite añadir addons oficiales de xterm como dependencias de ejecución para búsqueda y exportación?

El `technology-stack.md` confirma que hoy solo están declarados `@xterm/xterm` y `@xterm/addon-fit`; no existe `@xterm/addon-search`, `@xterm/addon-serialize` ni `@xterm/addon-web-links`, por lo que búsqueda con resaltado/navegación y exportación del buffer no tienen soporte de dependencia actualmente. Añadir un addon implica instalar y declarar un paquete en `package.json`/`package-lock.json`; la alternativa sin dependencias usa la API de buffer de `@xterm/xterm` (más código propio para el resaltado de coincidencias).

- A. Añadir `@xterm/addon-search` y `@xterm/addon-serialize` (addons oficiales de xterm) como dependencias de ejecución; los enlaces de rutas se implementan con un proveedor propio de `@xterm/xterm` (sin `@xterm/addon-web-links`, que solo detecta URLs).
- B. Añadir solo `@xterm/addon-search` como dependencia de ejecución para la búsqueda/resaltado; la exportación del buffer y los enlaces de rutas se implementan con la API existente de `@xterm/xterm` (sin `@xterm/addon-serialize` ni `@xterm/addon-web-links`). (Recomendada)
- C. Sin dependencias nuevas: búsqueda, resaltado, exportación del buffer y enlaces de rutas se implementan solo con la API de `@xterm/xterm` ya existente.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]:A

## Q2. [Arquitectura] ¿Cómo se hace que las rutas del proyecto en la salida de `xterm` sean activables también por teclado con foco visible?

El criterio AC5.2.1 exige que las rutas del proyecto en la salida se activen con clic **o teclado**, pero `@xterm/xterm` solo ofrece activación de enlaces por puntero (sus proveedores de enlaces no crean elementos enfocables por teclado). El diseño funcional de U3 exige enlaces enfocables y activables con `Enter`/`Espacio`; hay que decidir la afordancia accesible sin inventar copy nuevo fuera de `interaction-spec.md` o, si se prefiere, añadiendo una superficie visible.

- A. Superponer controles enfocables (`button`/enlace) alineados con cada ruta detectada en la salida de `xterm` (foco visible, orden de tabulación por línea, `aria-label` con la ruta, clic/`Enter`/`Espacio` emiten `pathOpen`), sin añadir texto ni UI nuevos fuera del área de salida. (Recomendada)
- B. Añadir una lista visible de rutas detectadas (botones/enlaces con la ruta) encima o debajo del área xterm, además del clic en la salida; el teclado usa esa lista visible.
- C. Añadir un atajo de teclado en la terminal (p. ej. una tecla dedicada con foco en `xterm`) que abra un selector/lista de rutas detectadas para activarlas con `Enter`, documentando el atajo en la ayuda/aria.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]:A
