# Requirements — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `intent-statement.md`, `scope-document.md`, CodeKB `business-overview.md`/`architecture.md`/`code-structure.md`, `team-practices.md`. Respuestas: `requirements-analysis-questions.md`.

## Intent analysis

Convertir el visor de solo lectura en un espacio de trabajo interactivo que permita entender y operar artefactos `.md` largos sin salir del visor: esquema/filtros, modos de vista y edición, acciones contextuales y panel AI-DLC, entregados de forma incremental y sin tocar el motor `aidlc` (fuente: `intent-statement.md`, `scope-document.md`).

## Functional requirements

### FR1 — Esquema y filtros (panel izquierdo)
- **FR1.1** El visor muestra un índice por encabezados H1–H6 del documento, y permite saltar a cada sección.
- **FR1.2** El visor cuenta las invariantes marcadas con `<!-- INVARIANT: ... -->` y muestra el total.
- **FR1.3** El visor ofrece filtros rápidos: tareas pendientes (`- [ ]`) y presencia de invariantes.
- **FR1.4** El esquema, el contador y los filtros se calculan del contenido del archivo `.md` cargado (Q1).

### FR2 — Modos de vista y edición
- **FR2.1** El documento se muestra en pestañas `Vista Previa` y `Código Fuente (Raw)`.
- **FR2.2** Una pestaña `Comparar Cambios (Diff)` compara el documento con versiones previas de la misma etapa (historial de git) y permite comparar entre etapas distintas (p. ej. Construcción vs Operación) (Q3).
- **FR2.3** El visor ofrece edición dual (editar y previsualizar) solo para artefactos editables: todos los `.md` del intent excepto los gestionados por el motor (`memory.md`, `aidlc-state.md` y archivos bajo `audit/`). Para los no editables abre en modo solo lectura: oculta o deshabilita con tooltip el botón `Editar (Modo dual)` y la acción `Editar`, y mantiene activas las acciones de consulta.
- **FR2.4** El guardado usa `mtime` y token; un conflicto de versión responde 409 y conserva el borrador. El borrador vive en memoria (servicio Angular de la sesión): sobrevive a cambiar entre artefactos o a minimizar/cerrar la vista del visor dentro de la misma sesión de la aplicación, pero no persiste tras recargar (`F5`) ni cerrar la pestaña del navegador. No hay autosave al servidor (Q6). En artefactos no editables no hay edición ni guardado (solo lectura).

### FR3 — Acciones contextuales sobre el Markdown
- **FR3.1** Cada bloque/sección ofrece las acciones `Editar`, `Preguntar IA`, `Resumir` y `Verificar Invariantes`; en artefactos no editables (p. ej. `memory.md`) la acción `Editar` se oculta o deshabilita con tooltip y las acciones de consulta siguen activas.
- **FR3.2** `Preguntar IA` y `Resumir` toman el texto del bloque como contexto y reutilizan el Asistente IA existente.
- **FR3.3** `Verificar Invariantes` es una comprobación local (parseo de `<!-- INVARIANT -->`), con IA opcional (Q2).
- **FR3.4** El visor permite insertar plantillas de sección `Interpretations`, `Deviations`, `Tradeoffs` y `Open questions` exclusivamente dentro del flujo de la acción `Editar` (sin una quinta acción por bloque), y solo cuando el artefacto abierto es editable (origen: descripción inicial del intent, `intent-statement.md`).

### FR4 — Panel lateral de Herramientas AI-DLC (derecho)
- **FR4.1** El panel muestra historial y diff entre etapas (usa FR2.2).
- **FR4.2** El panel muestra una tarjeta de vinculación con el intent/ejecución actual: identificador del intent, rama de Git (fuente: endpoint de historial/metadatos de FR5.1; `null` si no hay repositorio), etapa y unidad/etapa activa.
- **FR4.3** El panel ofrece acciones rápidas hacia el Asistente IA (reutiliza el asistente flotante existente).
- **FR4.4** El panel ofrece acciones observables por sección: saltar al encabezado de la sección seleccionada, aplicar los filtros rápidos (tareas/invariantes) y abrir cualquiera de las 4 acciones del bloque (`Editar`, `Preguntar IA`, `Resumir`, `Verificar Invariantes`).

### FR5 — Integración técnica
- **FR5.1** Se reutilizan los endpoints existentes (`/api/file`, `/api/stage`, `/api/intent`, `/api/events`, `/api/ai/analyze`) y se añade un endpoint de historial/metadatos del artefacto en el backend propio, sin modificar el motor `aidlc`. Ese endpoint devuelve también la rama activa de Git (`branch`, del repositorio del workspace, o `null` sin repositorio) y es la fuente oficial de la rama en FR4.2. La editabilidad respeta la política de `PUT /api/file`: son editables todos los `.md` del intent salvo `memory.md`, `aidlc-state.md` y `audit/` (403 para esos), sin alterar la protección del backend.
- **FR5.2** El render Markdown adopta una librería con AST y sanitiza el HTML resultante (no ejecuta HTML del documento).
- **FR5.3** El diff usa una librería de diff con licencia permisiva.

### FR6 — Calidad de integración (CI)
- **FR6.1** El CI verifica la cobertura de 80 % de líneas en Angular y en el servidor, y ejecuta lint/formato (ESLint + Prettier) antes de integrar (fuente: `team-practices.md`).

## Non-functional requirements

- **NFR1 (Rendimiento)**: localizar y desplazarse a cualquier sección desde el índice lateral en menos de 3 segundos (criterio fijado en `intent-statement.md`). La línea base de tiempo de carga y de renderizado de diff se medirá al cierre de la Fase 1 con un artefacto estándar (`memory.md` de ~500 líneas) para comprometer el umbral de la Fase 2; para carga/diff la persona decidió no fijar ahora un umbral numérico (Q4=B).
- **NFR2 (Seguridad)**: el HTML del documento se sanitiza antes de renderizar; las rutas se confinan a la raíz `aidlc/`; los errores de API usan RFC 9457 (`application/problem+json`).
- **NFR3 (Accesibilidad)**: navegación por teclado, foco visible, contraste de texto 4.5:1 y regiones landmark (nivel básico, Q5=A).
- **NFR4 (Mantenibilidad)**: ver FR6.1 — cobertura de 80 % y ESLint + Prettier en CI como fuente autoritativa; NFR4 solo remite.
- **NFR5 (Compatibilidad)**: Angular 20 + Tailwind 4; solo local en `127.0.0.1:5600`; desktop-first con ancho mínimo ~1024px.
- **NFR6 (Observabilidad)**: herramienta local; se registran errores en el servidor y se muestran mensajes de estado (vacío/carga/error/parcial) en la UI.

## Constraints

- No se modifica el motor `aidlc`; el historial/diff se resuelve en el backend propio (git/lectura de archivos).
- UI nueva con Angular + componentes (UI vanilla de `public/` es legado).
- Errores de API con RFC 9457.
- Sin colaboración multiusuario ni tiempo real; sin persistencia en servidor más allá de escribir el archivo.

## Assumptions

- El git del proyecto conserva historial útil de los archivos bajo `aidlc/`.
- Los servicios IA existentes bastan para Preguntar IA y Resumir.
- Los umbrales de rendimiento se validan tras la Fase 1.

## Out of scope

- Multiusuario/tiempo real; persistencia en servidor de borradores intermedios o historial propio de versiones más allá de la escritura directa del archivo `.md`; cambios al motor `aidlc`.
- Exportación a PDF/Word, compartición externa y anotaciones/comentarios.

## Open questions

- ¿Cuál es la línea base de tiempo de carga y de renderizado de diff de un `memory.md` de ~500 líneas, medida al cierre de la Fase 1, para comprometer el umbral de la Fase 2? (el <3 s para localizar secciones ya es requisito en NFR1, según `intent-statement.md`)
- ¿El historial de git cubre todos los archivos de `aidlc/` que el diff necesita? Si no, ¿se degrada con aviso?
- ¿Qué render de Mermaid hace falta en la UI Angular (hoy solo lo procesa la UI legada)?
