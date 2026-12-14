# Wireframes — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `intent-statement.md` (problema y usuario), `scope-document.md` (alcance y fases), `intent-backlog.md` (proto-Units PU1–PU7).
> Fidelidad baja. Reutiliza el estilo existente (Tailwind, clases `btn`/`tag`, FontAwesome) [Q3].
> Marcas de fase: `[F2]` = Fase 2, `[F3]` = Fase 3, `[Existente]` = ya presente en el visor (no es trabajo nuevo). Sin marca = Fase 1 (base).

## Pantalla principal — Workspace del visor (3 columnas + toolbar)

```text
+--------------------------------------------------------------------------------------------------------------+
| [file] spaces / intents / <intent> / memory.md   [Herramientas IA][F3] [Buscar][Existente] [Historial][F2] [Full][Existente] [Editar][F3] |
+--------------------------------------------------------------------------------------------------------------+
| [ Vista Previa ] [ Codigo Fuente (Raw) ] [ Comparar Cambios (Diff) ][F2]            384 palabras - 12 invariantes |
+----------------------+--------------------------------------------------+-------------------------------------+
| ESQUEMA DEL DOCUMENTO| CONTENIDO                                        | HERRAMIENTAS AI-DLC                 |
|                      |                                                  |                                     |
| (o) Invariantes (1)  | <!-- INVARIANT: ... -->   [ Validado por IA ][F2] | Asistente IA: [F3]                  |
| (") Interpretations  |                                                  |   [ Preguntar a la IA ]             |
| (!) Deviations       | Interpretations                                  |   [ Generar Resumen ]               |
| (<>) Tradeoffs       |  - item ... [Editar][Preguntar IA][Resumir][Verificar] [F2] |  [ Verificar Invariantes ] |
| (?) Open Questions   |                                                  |                                     |
|                      | Deviations                                       | Historial & Diff de Etapas [F3]     |
| Filtros rapidos:     |  - item ...                                      |   [ Construccion v ] [ Idea... v ]  |
|  [ ] Tareas pend.    |                                                  |                                     |
|  [ ] Invariantes    | Tradeoffs                                        | Vinculacion de Artefactos [F3]      |
|                      |  - item ...                                      |   Intent / rama / ejecucion actual  |
|                      |                                                  |                                     |
|                      | Open questions                                   |                                     |
|                      |  [ ] tarea ...    [Por resolver]                 |                                     |
|                      |  [ ] tarea ...    [Discutido]                    |                                     |
+----------------------+--------------------------------------------------+-------------------------------------+
```

### Toolbar superior
- Ruta del artefacto (breadcrumb) e indicador del documento.
- Acciones: `Herramientas IA` [F3], `Buscar` [Existente], `Historial de Versiones` [F2], `Pantalla completa` [Existente], `Editar (Modo dual)` [F3].
- Contadores: palabras e invariantes.

### Panel izquierdo — Esquema y filtros (Fase 1)
- Índice por encabezados (`Interpretations`, `Deviations`, `Tradeoffs`, `Open questions`) con salto a la sección.
- Contador de invariantes (`<!-- INVARIANT: ... -->`).
- Filtros rápidos: tareas pendientes (checkboxes sin marcar) e invariantes (regex `<!-- INVARIANT: ... -->`), ambos derivados del propio archivo `.md`. Las anotaciones/comentarios quedan fuera de alcance y no se muestran.

### Centro — Pestañas y contenido
- `Vista Previa` y `Código Fuente (Raw)` (Fase 1); `Comparar Cambios (Diff)` [F2].
- Acciones por bloque/sección (Fase 2): `Editar`, `Preguntar IA`, `Resumir`, `Verificar Invariantes` — exactamente cuatro, alineadas con `user-flow.md`.
- Inserción de contenido por sección: se realiza con la acción `Editar` (no hay generador de secciones separado).

### Panel derecho — Herramientas AI-DLC
- Asistente IA (reutiliza el flotante existente [Q6]) [F3]: Preguntar, Generar Resumen, Verificar Invariantes.
- Historial & Diff entre etapas [F3] (Construcción vs Operación; se apoya en PU4 de la Fase 2).
- Vinculación con el intent/ejecución actual [F3].

## Estados de la pantalla (cinco)

- **Vacío:** el selector de artefactos vive en la pantalla previa (`Vista del intent`, paso 1 de `user-flow.md`). El workspace muestra este estado cuando se accede directamente sin artefacto seleccionado en la URL o cuando el intent activo aún no contiene archivos `.md`; el centro dice "Selecciona un artefacto del intent"; el esquema y el panel derecho muestran sus secciones deshabilitadas.
- **Carga:** skeletons en el esquema y el centro; los contadores muestran un spinner inline.
- **Éxito (poblado):** documento cargado con esquema, contadores y pestañas activas.
- **Error:** mensaje inline con causa y botón `Reintentar`; el resto de la vista sigue usable.
- **Parcial:** contenido incompleto/truncado con aviso "El contenido está incompleto; se muestra lo disponible".

## Accesibilidad (básica [Q5])

- **Título (h1):** el nombre del artefacto en la toolbar.
- **Landmarks:** `header` (toolbar), `nav` (panel de esquema), `main` (contenido), `complementary` (panel AI-DLC).
- **Entrada por teclado:** Tab entra por toolbar → pestañas → esquema → contenido → panel derecho; foco visible; Escape cierra pantalla completa.
- **Contraste:** 4.5:1 para texto principal (se respeta el tema existente).
- **Estados transitorios (foco y anuncios):** el contenedor de estado usa `aria-live="polite"`; en `error` se usa `role="alert"` y el foco se mueve al mensaje de error (o al botón `Reintentar` tras activarlo); en `carga` se anuncian "Cargando documento…" sin robar el foco; en `vacío` la indicación "Selecciona un artefacto" se anuncia y el foco permanece en el selector de la `Vista del intent`; al reintentar, el foco vuelve al contenedor de contenido.

## Responsive

- **Desktop-first, ancho mínimo ~1024px** [Q4]; tres columnas fijas. No se diseña móvil en esta iniciativa.

## Cobertura por fase (trazabilidad a proto-Units)

- **Fase 1:** panel izquierdo — esquema, contador de invariantes y filtros (**PU2**), habilitado por el parser Markdown con AST (**PU1**); pestañas Previa/Raw (**PU3**); edición existente; el bloque de invariantes muestra solo su texto y conteo, sin sello de validación hasta **PU5**.
- **Fase 2:** pestaña Diff (**PU4**, apoyada en el endpoint de historial de git) y acciones por bloque — Editar, Preguntar IA, Resumir, Verificar Invariantes (**PU5**).
- **Fase 3:** modo edición dual (**PU6**) y panel AI-DLC — historial/diff entre etapas (**PU7**, usa PU4), vinculación al intent y acciones IA (**PU7**).
- **[Existente]:** `Buscar` y `Pantalla completa` ya están en el visor actual; no son trabajo nuevo de PU1–PU7 ni cambios de Fase 1.
- Sin proto-Unit: exportación, compartición externa y anotaciones/comentarios quedan fuera de alcance (no se muestran).
