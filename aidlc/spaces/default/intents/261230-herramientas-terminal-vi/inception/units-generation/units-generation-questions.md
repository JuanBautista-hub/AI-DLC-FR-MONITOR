# Units Generation — Preguntas de descomposición

## Q1. [Unidades] ¿Qué estrategia usamos para agrupar los 21 componentes en unidades de trabajo?

El proyecto es una app local Angular 20 + Node/Express en un solo repositorio, con un único desarrollador full-stack. El diseño tiene componentes backend (allowlist, sesión PTY, API HTTP, contexto AI-DLC y métricas), componentes frontend (contenedor, header, barra de comandos, aviso, búsqueda, menús, feedback, xterm, diálogo y adaptadores) y un entregable de pruebas no-runtime (Playwright). Además, el equipo trabaja con walking skeleton: el primer slice debe conectar UI → ruta HTTP → dominio → disco y ejecutarse de verdad.

- A. Por slices verticales por capacidad, empezando por un walking skeleton de extremo a extremo (backend + UI mínima), y luego capacidades de header/contexto/feedback, herramientas de xterm/ventana/menús y base E2E. (Recomendada)
- B. Por capas técnicas: backend completo, luego servicios/adaptadores frontend, luego toda la UI y finalmente la base E2E.
- C. Una sola unidad monolítica para todo el runtime y una unidad separada para la base E2E.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Por slices verticales por capacidad, empezando por un walking skeleton de extremo a extremo y luego header/contexto/feedback, herramientas de xterm/ventana/menús y base E2E).

## Q2. [Unidades] ¿Qué granularidad prefieres para las unidades?

La descomposición debe permitir construir y probar cada unidad por separado, pero sin fragmentar en exceso un cambio de un solo desarrollador.

- A. Coarse-medium: 4 unidades — U1 walking skeleton (backend de sesión/allowlist/estado + UI mínima), U2 header/contexto AI-DLC/feedback, U3 herramientas de xterm/ventana/menús y U4 base E2E Playwright. (Recomendada)
- B. Fine-grained: una unidad por capacidad funcional FR1–FR8 (8 unidades).
- C. Dos unidades: runtime completo y base E2E.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Coarse-medium: 4 unidades — U1 walking skeleton, U2 header/contexto AI-DLC/feedback, U3 herramientas de xterm/ventana/menús y U4 base E2E Playwright).

## Q3. [Dependencias] ¿Cómo tratamos el orden y el paralelismo entre unidades?

La etapa produce la topología de dependencias (DAG), no la secuencia económica de entrega (eso corresponde a Delivery Planning).

- A. DAG estricto: cada unidad depende solo de las que su código y pruebas necesitan; se permite paralelismo únicamente entre unidades sin dependencia entre sí. (Recomendada)
- B. Cadena lineal forzada: cada unidad depende de la anterior aunque no la necesite.
- C. Sin dependencias declaradas: todas las unidades se consideran independientes.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (DAG estricto: cada unidad depende solo de las que su código y pruebas necesitan; paralelismo únicamente entre unidades sin dependencia entre sí).

## Q4. [Contratos] ¿Qué puntos de integración usamos entre unidades?

- A. Contrato HTTP/SSE interno (`GET/POST /api/agent*` y eventos SSE `agent`/`change`), contrato Angular contenedor-hijos con inputs/outputs, adaptador `TerminalPreferencesStore` para `localStorage` y E2E contra el servidor local y la UI reales. (Recomendada)
- B. Modelos TypeScript compartidos en un paquete separado que todas las unidades importan directamente.
- C. Integración por archivos/JSON en disco entre todas las unidades.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Contrato HTTP/SSE interno, contrato Angular contenedor-hijos con inputs/outputs, adaptador `TerminalPreferencesStore` para `localStorage` y E2E contra el servidor local y la UI reales).

## Q5. [Despliegue] ¿Cómo se despliegan y ejecutan las unidades runtime?

- A. Aplicación local monolítica: un único servidor Node/Express sirve la app Angular construida; todas las unidades runtime se despliegan juntas y la base E2E se ejecuta solo en local y no se despliega. (Recomendada)
- B. Unidades independientes desplegables por separado (por ejemplo frontend y backend en procesos/paquetes distintos).
- C. Modelo híbrido: backend y frontend separados en desarrollo, pero empaquetados juntos en local.
- D. No definido; que lo decida el diseño.
- X. Other (please specify)

[Answer]: A (Aplicación local monolítica: un único servidor Node/Express sirve la app Angular construida; todas las unidades runtime se despliegan juntas y la base E2E se ejecuta solo en local y no se despliega).

## Consolidated Summary Confirmation

- Q1: estrategia por slices verticales por capacidad, empezando por un walking skeleton de extremo a extremo (backend + UI mínima), y luego header/contexto/feedback, herramientas de xterm/ventana/menús y base E2E.
- Q2: granularidad coarse-medium de 4 unidades — U1 walking skeleton, U2 header/contexto AI-DLC/feedback, U3 herramientas de xterm/ventana/menús y U4 base E2E Playwright.
- Q3: DAG estricto; cada unidad depende solo de lo que su código y pruebas necesitan, con paralelismo únicamente entre unidades sin dependencia entre sí.
- Q4: integración mediante contrato HTTP/SSE interno (`GET/POST /api/agent*`, SSE `agent`/`change`), contrato Angular contenedor-hijos con inputs/outputs, adaptador `TerminalPreferencesStore` para `localStorage` y E2E contra el servidor local y la UI reales.
- Q5: aplicación local monolítica servida por un único Node/Express; todas las unidades runtime se despliegan juntas y la base E2E se ejecuta solo en local y no se despliega.

- Looks correct
- Request changes

[Answer]: Looks correct
