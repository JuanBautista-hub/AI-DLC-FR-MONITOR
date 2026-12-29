# Requisitos: retorno a Terminal

## Objetivo

Corregir que los datos de `/app/terminal` dejen de cargar después de visitar `/app/intents` y regresar, sin recargar la página. El síntoma ocurre en Chrome o Edge con la aplicación local [Q1], y afecta a los datos de la vista sin necesidad de abrir la consola del agente [Q2].

## Sources

- [desc] Initial description: Corregir bloqueo de terminal al regresar desde intents; los datos no cargan. Agregar prueba de regresion.
- [Q1] `requirements-analysis-questions.md`, respuesta A: Chrome o Edge, aplicación local.
- [Q2] `requirements-analysis-questions.md`, respuesta A: archivos, árbol o actividad de la vista, sin abrir consola del agente.
- [scope] Workflow-selected scope: bugfix, profundidad Minimal y pruebas Minimal.
- [RE] `../reverse-engineering/developer-scan.md`: H1/H2, conexiones SSE, limpieza local y brechas de pruebas.
- [KB] `aidlc/spaces/default/codekb/aidlc-viewer/business-overview.md`, `architecture.md` y `code-structure.md`: contexto local, persistencia de servicios root, recreación de vistas y estructura.
- [memory:M1] `aidlc/spaces/default/memory/team.md`, Testing Posture y Code Style: BDD antes de implementar, pruebas unitarias antes del código, cobertura de líneas del 80 % en Angular y servidor, ESLint y Prettier.
- [memory:M2] `aidlc/spaces/default/memory/project.md`, Mandated: Angular, errores API RFC 9457 y gates de calidad.

## Functional Requirements

### FR1 — Recargar los datos al regresar

Prioridad: Must. Origen: [desc], [Q1], [Q2].

La vista Terminal debe cargar los datos correspondientes al proyecto/space actual después del recorrido `/app/terminal → /app/intents → /app/terminal`, sin recarga completa de la página ni apertura de la consola del agente.

- Dado un proyecto local con datos conocidos, cuando se completa el recorrido y las solicitudes de datos reciben respuestas correctas, entonces la vista deja de mostrar carga y presenta los archivos, árbol y actividad aplicables.
- Dado el mismo proyecto, cuando se repite el recorrido tres veces en una misma sesión SPA, entonces cada regreso vuelve a cargar los datos sin quedar solicitudes pendientes por acumulación de conexiones de eventos.
- Dado un proyecto sin archivos o actividad, cuando las respuestas son vacías, entonces se muestra el estado vacío correspondiente, no carga indefinida.

### FR2 — Mantener las actualizaciones en vivo y su ciclo de vida

Prioridad: Must. Origen: [desc], [RE], [KB]. Restricción de compatibilidad de la corrección.

La corrección debe evitar que la navegación acumule conexiones de eventos que impidan cargar los datos, conservando las actualizaciones de Terminal y de los consumidores existentes.

- Dadas suscripciones concurrentes de Intents, aprobaciones, actividad y Terminal, cuando llega un evento aplicable, entonces sus consumidores activos siguen actualizándose.
- Dado que se abandona una vista, cuando se liberan sus recursos, entonces los demás consumidores activos siguen recibiendo eventos.
- Dada una interrupción recuperable del transporte, cuando se restablece la conexión mediante el mecanismo existente, entonces las actualizaciones vuelven a recibirse sin recargar toda la aplicación.
- Dado un cambio de space, cuando se cargan sus datos, entonces la vista no incorpora datos del space anterior como si pertenecieran al nuevo.

### FR3 — Evidencia de regresión y de causa

Prioridad: Must. Origen: [desc], [Q1], [Q2], [RE], [memory:M1].

Se debe añadir una prueba de regresión del recorrido reportado, conservando el inyector root y los consumidores persistentes relevantes; no basta con recrear Terminal aislada con todos los eventos sustituidos por `EMPTY`.

- Dada la versión previa, cuando se ejecuta la comprobación elegida, entonces se documenta un fallo observable relacionado con el síntoma o el defecto de transporte; si no se reproduce el bloqueo real, se declara expresamente esa limitación.
- Dada la corrección, cuando se ejecuta la regresión, entonces se verifica carga de datos al regresar y comportamiento ante navegación repetida y resultado vacío.
- La hipótesis de saturación HTTP/1.1 solo se denomina causa confirmada si la evidencia obtenida lo demuestra; el análisis estático por sí solo no confirma una cola del navegador.

## Non-functional Requirements

### NFR1 — Verificación de calidad

Prioridad: Must. Origen: [memory:M1], [memory:M2].

Antes de integrar a `main`, deben pasar las suites existentes y las nuevas pruebas, ESLint y Prettier, y verificarse el mínimo del 80 % de cobertura de líneas por separado para Angular y servidor en CI. Documentar fallos preexistentes sin reducir los umbrales. La estrategia Minimal no rebaja estas prácticas.

### NFR2 — Compatibilidad y seguridad

Prioridad: Must. Origen: [RE], [KB], [memory:M2].

No cambiar contratos públicos de API salvo necesidad justificada de la corrección. Mantener controles de origen/token, protección de archivos y errores RFC 9457. Navegar entre vistas no debe detener ni reiniciar una sesión PTY backend existente; la consola PTY no es el síntoma principal confirmado [Q2].

## Constraints

- Frontend Angular con componentes; ejecución local Chrome o Edge según [Q1].
- BDD antes de implementar y TDD unitario según [memory:M1].
- Intervenir solo en el problema de retorno/carga y en los consumidores afectados por su corrección. No rediseñar la UI.
- Las pruebas de HTTP simuladas no demuestran por sí solas saturación del pool de conexiones del navegador.
- No se establece un SLA de producción ni un límite temporal arbitrario: en la regresión se debe fijar y documentar un timeout de prueba finito, con respuestas controladas y condiciones reproducibles.

## Alcance excluido

- Rediseño de Terminal, nuevas funciones o migración de infraestructura a HTTP/2.
- Correcciones generales de la UI heredada o de otros módulos sin relación con el bloqueo.
- Reinicio automático del PTY como solución al fallo de carga de datos.

## Assumptions & Open Questions

- Causa técnica pendiente de validación: H1 (fan-out SSE y posible saturación HTTP/1.1) es una hipótesis de ingeniería, no una respuesta del usuario ni una condición necesaria para aceptar una solución alternativa demostrada.
- No quedan preguntas de producto sin contestar. El diseño concreto, el timeout de la regresión y las herramientas de reproducción se definirán en el plan de implementación.

## Trazabilidad

| ID | Origen | Verificación prevista |
|---|---|---|
| FR1 | [desc], [Q1], [Q2] | Recorrido SPA, tres repeticiones y respuesta vacía |
| FR2 | [RE], [KB] | Consumidores concurrentes, limpieza, reconexión y space |
| FR3 | [desc], [RE], [memory:M1] | Evidencia antes/después y límite de reproducción explícito |
| NFR1 | [memory:M1], [memory:M2] | Suites, lint, formato y cobertura |
| NFR2 | [RE], [KB], [memory:M2] | Compatibilidad de API, aislamiento y continuidad PTY |
