# User Stories — Plan de historias y preguntas

## Plan de historias

- **Personas**: una persona principal, el operador-desarrollador local que usa el visor en su máquina (único dueño/desarrollador full-stack confirmado en alcance, viabilidad y mapa de interesados); sus responsabilidades de operación, mantenimiento y calidad se describen en la misma persona. Se creará `personas.md` con nombre, rol, objetivos, dolores, contexto técnico y frecuencia de uso.
- **Formato de historia**: `Como [persona], quiero [objetivo], para [beneficio]`, con ID estable `US{grupo}.{secuencia}` (por ejemplo `US1.1`), prioridad MoSCoW, dependencias y notas de cumplimiento INVEST.
- **Priorización**: se aplica la prioridad del alcance aprobado (Must Have: allowlist, walking skeleton, chip CPU/RAM, contexto AI-DLC en header con chips de Gate y botón "Revisar artefacto", aviso de espera; Should Have: herramientas de xterm, historial de comandos y Playwright E2E). La frontera MVP se decidirá formalmente en Delivery Planning.
- **Enfoque de desglose y granularidad**: a confirmar con las respuestas a Q1 y Q2.
- **Walking skeleton**: a confirmar con la respuesta a Q3.
- **Criterios de aceptación**: formato y detalle a confirmar con la respuesta a Q4; los escenarios serán dados/cuando/entonces (BDD) en español con IDs `AC{historia}.{criterio}`.
- **NFR y preguntas abiertas**: tratamiento a confirmar con la respuesta a Q5.

## Q1. [Producto] ¿Cómo agrupar las historias de usuario?

Los requisitos están agrupados en 8 capacidades (FR1–FR8): allowlist, walking skeleton, estado CPU/RAM y contexto AI-DLC, aviso de espera, herramientas de xterm, historial/último launcher, ventana y menús consistentes, y base E2E con Playwright. Necesitamos decidir el eje de agrupación de `stories.md`.

- A. Por capacidad funcional (FR1–FR8 / SC-01–SC-08), una sección de historias por capacidad.
- B. Por etapa del recorrido de valor del operador: abrir la terminal con seguridad, iniciar sesión, operar y responder Gates, trabajar con herramientas de terminal, validar con E2E.
- C. Por subrequisito `FRx.y` (una historia por cada subrequisito, alrededor de 30 historias).
- D. Por prioridad MoSCoW (bloques Must Have, Should Have, Could Have).
- X. Other (please specify)

[Answer]:A

## Q2. [Producto] ¿Qué granularidad deben tener las historias?

Para cumplir INVEST, cada historia debe ser independiente, valiosa, estimable, pequeña (1–3 días de trabajo) y comprobable. Algunas capacidades agrupan resultados heterogéneos (por ejemplo, las herramientas de xterm incluyen búsqueda, enlaces de rutas y exportar buffer; la ventana incluye menús y controles distintos).

- A. Una historia por capacidad cuando pueda completarse en 1–3 días, dividiendo en historias independientes solo las capacidades con resultados heterogéneos (búsqueda, enlaces de rutas y exportar buffer como historias separadas, por ejemplo).
- B. Exactamente una historia por cada FR1–FR8, sin dividir ninguna capacidad aunque alguna supere 3 días de trabajo.
- C. Una historia por cada subrequisito `FRx.y` (alrededor de 30 historias muy pequeñas).
- D. Una historia por cada capacidad y otra historia transversal por cada NFR, además de las funcionales.
- X. Other (please specify)

[Answer]:A

## Q3. [Producto] ¿Cómo se representa el walking skeleton en las historias?

Las prácticas del equipo exigen construir primero un walking skeleton de extremo a extremo (UI → ruta HTTP → módulo de dominio → disco), y el alcance indica que primero se cierra la allowlist y sobre ella el slice mínimo: launcher permitido → `/api/agent/start` valida → PTY → terminal muestra la sesión → último launcher en `localStorage`.

- A. Una historia independiente de walking skeleton que cubre el slice mínimo de extremo a extremo, después de la historia de allowlist (que es su prerrequisito de seguridad).
- B. Integrar el walking skeleton dentro de la historia de allowlist, como criterios de aceptación de extremo a extremo.
- C. Dividir el walking skeleton en dos historias: backend de allowlist/start y UI de inicio/sesión con último launcher.
- D. No crear una historia específica de walking skeleton; tratar FR1 y FR2 como el resto de capacidades.
- X. Other (please specify)

[Answer]:A

## Q4. [Calidad] ¿Qué detalle deben tener los criterios de aceptación?

La postura del equipo pide escenarios BDD (dados/cuando/entonces) antes de implementar, prueba unitaria TDD por unidad y cuatro niveles de prueba (BDD, unitarias Angular, unitarias de servidor y Playwright E2E). Cada criterio tendrá un ID `AC{historia}.{criterio}`.

- A. Dados/cuando/entonces en español con al menos un escenario feliz y uno de error o borde por historia, y referencia al FR/NFR que cubre; sin prescribir el nivel de prueba de cada criterio.
- B. Igual que A, pero además etiquetar cada criterio con el nivel de prueba previsto (BDD, unitaria Angular, unitaria de servidor o Playwright E2E).
- C. Igual que A, pero con al menos dos escenarios de error o borde en las historias que tocan API, `localStorage` o accesibilidad.
- D. Dados/cuando/entonces muy breves (una línea por criterio) sin referencia explícita al FR/NFR.
- X. Other (please specify)

[Answer]:A

## Q5. [Producto] ¿Cómo se reflejan los NFR y las preguntas abiertas de los requisitos?

`requirements.md` incluye NFR1–NFR6 (cobertura y CI, seguridad, accesibilidad WCAG 2.1 AA, estados/degradación, rendimiento local, compatibilidad) y deja abiertos los textos exactos de error y la configuración de Playwright.

- A. Aplicar los NFR como criterios transversales en las historias afectadas (accesibilidad en las de UI, seguridad en allowlist/rutas, pruebas y cobertura en las de calidad) y dejar textos exactos y configuración de Playwright como notas/supuestos para las etapas de diseño, sin crear historias separadas.
- B. Crear historias separadas dedicadas a NFR: accesibilidad WCAG 2.1 AA, seguridad de allowlist/rutas y calidad/CI (cobertura 80 %, lint/formato), además de las historias funcionales.
- C. No incluir NFR en las historias; solo historias funcionales y NFR quedan únicamente en `requirements.md`.
- D. Convertir cada NFR (NFR1–NFR6) en una historia de usuario independiente.
- X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
