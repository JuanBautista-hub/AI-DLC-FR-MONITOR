# Intent Capture — Preguntas de Clarificación

## Sources

- [desc] Initial description: "Quiero evolucionar nuestro componente visor de archivos `.md` (ej. `memory.md`) para convertirlo en un espacio de trabajo interactivo con herramientas contextuales de AI-DLC:\n1. **Esquema y filtros (Panel Izquierdo):** Índice automático por encabezados (`Interpretations`, `Deviations`, `Tradeoffs`, `Open questions`), contador de invariantes (`<!-- INVARIANT: ... -->`) y filtros rápidos (tareas pendientes, notas de IA).\n2. **Modos de vista y edición:** Pestañas para `Vista Previa`, `Código Fuente (Raw)` y `Comparar Cambios (Diff)` contra versiones previas de la etapa, más modo edición dual.\n3. **Acciones contextuales sobre el Markdown:** Acciones por bloque/sección (`Editar`, `Preguntar IA`, `Resumir`, `Verificar Invariantes`) e inserción rápida de plantillas de sección.\n4. **Panel lateral de Herramientas AI-DLC (Derecha):** Historial/Diff entre etapas (ej. comparar Construcción vs Operación), vinculación con el intent/ejecución actual y acciones rápidas hacia el Asistente IA.\n\n**Tu tarea en este turno (SOLO ANÁLISIS, NO MODIFIQUES CÓDIGO):**\n1. **Auditoría de Viabilidad:** Inspecciona el componente visor de Markdown actual, los servicios que cargan los artefactos, el manejo de estado y las dependencias instaladas en `package.json` (parsers de `.md`, librerías de diff, Tailwind). Evalúa qué es viable de inmediato, qué requiere librerías ligeras nuevas y qué depende de endpoints o comandos del motor `aidlc` que aún no existen.\n2. **Diseño de Componentes:** Propón la estructura modular en Angular (componentes contenedores vs presentacionales, signals/servicios de estado, y manejo de eventos hacia el Asistente IA flotante).\n3. **Plan de Implementación por Fases:** Divide el trabajo en 3 iteraciones incrementales (MVP de lectura/esquema -> Acciones y Diff -> Integración con IA y edición), detallando los archivos a crear o modificar en cada fase."
- [scope] Workflow-selected scope: `feature`.

## Q1. [Producto] ¿Qué problema no resuelve el visor de solo lectura actual?

El visor hoy muestra el `.md` sin estructura ni acciones. ¿Cuál es el problema central que esta evolución resuelve?

A. Navegar y entender artefactos largos (p. ej. `memory.md` con `Interpretations`/`Deviations`/`Tradeoffs`/`Open questions`) es lento sin índice, contadores ni filtros.
B. Revisar cambios entre versiones/etapas obliga a abrir archivos previos a mano porque no hay diff.
C. Actuar sobre el contenido (resumir, preguntar a la IA, editar una sección) obliga a salir del visor.
D. Los tres problemas anteriores son el centro de esta iniciativa.
E. Not yet defined
X. Other (please specify)

[Answer]:A

## Q2. [Producto] ¿Quién es el usuario principal de este espacio de trabajo?

A. El desarrollador individual que corre AI-DLC en su máquina (un solo usuario, local).
B. Un equipo interno pequeño que comparte intents/records.
C. Stakeholders externos/no técnicos que revisan artefactos.
D. Not identified
X. Other (please specify)

[Answer]:A

## Q3. [Producto] ¿Cómo se medirá el éxito de forma concreta?

A. Navegación más rápida: abrir cualquier artefacto y llegar a una sección/filtro en segundos, con menos aperturas manuales de archivo.
B. Cero pérdida de trabajo: ediciones y diffs reflejan siempre los bytes exactos del archivo.
C. Las acciones de IA quedan a un clic del bloque/sección relevante.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Q4. [Producto] ¿Por qué ahora? ¿Qué dispara esta iniciativa?

A. Los artefactos de AI-DLC crecieron lo suficiente (`memory.md`, records, diffs entre etapas) y leerlos en el visor actual se volvió un cuello de botella.
B. Un pedido del equipo/cliente para incorporar herramientas de IA al visor.
C. Oportunidad técnica: Angular/Tailwind ya están en el proyecto.
D. Not applicable
X. Other (please specify)

[Answer]:A

## Q5. [Producto] ¿Qué stakeholders importan y qué le importa a cada uno?

A. El desarrollador que corre AI-DLC: velocidad y corrección.
B. Un revisor/líder que audita decisiones: diffs e historial por etapa.
C. El cliente final no participa (es una herramienta interna).
D. Not identified
X. Other (please specify)

[Answer]:A,B

## Q6. [Producto] ¿Quién decide el alcance y la prioridad?

A. El/los mismos desarrolladores que lo usan (autodirigido).
B. Un líder de equipo / dueño de producto.
C. Not identified
X. Other (please specify)

[Answer]:A,B

## Q7. [Producto] ¿Hay requisitos de comunicación o cadencia de reporte?

A. Ninguno: herramienta interna, sin reporte formal.
B. Sí: una demo/revisión al final de cada fase.
C. Not applicable
X. Other (please specify)

[Answer]:B

## Q8. [Producto] ¿Qué NO debe hacer esta primera versión? (el alcance del workflow ya es `feature`)

A. Sin colaboración multiusuario ni tiempo real; sin persistir ediciones en un servidor más allá de escribir el archivo.
B. Sin generación autónoma de IA dentro del visor: solo invoca al Asistente IA existente.
C. Sin cambios al motor `aidlc` ni endpoints de backend nuevos más allá de lo existente (empezar por análisis; sin tocar el motor).
D. None — las cuatro piezas (esquema/filtros, vistas/diff, acciones contextuales, panel AI-DLC) entran en la primera versión.
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Q1: el problema central es navegar/entender artefactos largos sin índice, contadores ni filtros.
- Q2: usuario principal = desarrollador individual, un solo usuario local.
- Q3: éxito = navegación más rápida (sección/filtro en segundos, menos aperturas manuales).
- Q4: disparador = los artefactos crecieron y leerlos se volvió un cuello de botella.
- Q5: stakeholders = desarrollador (velocidad/corrección) y revisor/líder que audita (diffs/historial).
- Q6: deciden alcance/prioridad = los desarrolladores y un líder de equipo/dueño de producto.
- Q7: comunicación = demo/revisión al final de cada fase.
- Q8: no multiusuario/tiempo real; sin persistencia de ediciones en servidor más allá de escribir el archivo.
- Q9: la primera versión entrega las cuatro piezas (esquema/filtros, vistas/diff, acciones contextuales, panel AI-DLC).
- Q10: se permiten endpoints de backend nuevos; sin cambios al motor `aidlc`.
- Q11: el revisor/líder que audita y el líder de equipo/dueño de producto son la misma persona/rol.
- Q12: el cliente final queda fuera de esta primera versión.

- Looks correct
- Request changes

[Answer]: Looks correct

## Assumption Confirmation

Assumptions to confirm:

- Las métricas de velocidad base (tiempo para localizar una sección y número de aperturas o cambios de ventana) se validarán contra el flujo actual tras implementar la Fase 1; todavía no existe una línea base medida [assumption].

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: A. Accept assumptions

## Q9. [Producto] ¿La primera versión entrega las cuatro piezas o prioriza navegación/filtros?

A. Entrega las cuatro piezas: esquema/filtros, vistas/diff, acciones contextuales y panel AI-DLC.
B. Prioriza esquema/filtros y navegación; diff, acciones IA y panel van en fases posteriores.
C. Solo esquema/filtros en la primera versión.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Q10. [Producto] ¿Qué está permitido técnicamente en la primera versión (IA, backend, motor `aidlc`)?

A. Solo el Asistente IA existente; sin endpoints nuevos ni cambios al motor `aidlc`.
B. Se permiten endpoints de backend nuevos (p. ej. para diff/historial), pero no cambios al motor `aidlc`.
C. Se permiten cambios al motor `aidlc` (comandos o endpoints nuevos).
D. Not yet defined
X. Other (please specify)

[Answer]:B

## Q11. [Producto] ¿El revisor/líder que audita y el líder de equipo/dueño de producto son el mismo rol?

A. Son la misma persona o rol.
B. Son personas/roles distintos; ambos deben considerarse.
C. Not identified
X. Other (please specify)

[Answer]:A

## Q12. [Producto] ¿El cliente final cuenta como stakeholder de esta primera versión?

A. El cliente final queda fuera de esta primera versión.
B. El cliente final es un stakeholder a considerar, aunque no use la herramienta directamente.
C. Not applicable
X. Other (please specify)

[Answer]:A
