# Mockups (mid-fi) — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `wireframes.md`, `user-flow.md`, `requirements.md`, `stories.md`, `team-practices.md`. Fidelidad media; reutiliza Tailwind, `btn`, `tag`, FontAwesome.
> Marcas: `[F2]`, `[F3]`, `[Existente]` (ya en el visor). Sin marca = Fase 1.

## Superficie principal — Workspace

```text
+------------------------------------------------------------------------------------------------------+
| [file] spaces/intents/<intent>/memory.md  [Herramientas IA][F3] [Buscar][Exist] [Historial][F3] [Full][Exist] [Editar][F3] |
+------------------------------------------------------------------------------------------------------+
| [ Vista Previa ] [ Codigo Fuente (Raw) ] [ Comparar Cambios (Diff) ][F2]      384 palabras · 12 inv |
+---------------------+---------------------------------------------------+---------------------------+
| ESQUEMA             | CONTENIDO (Previa)                                | HERRAMIENTAS AI-DLC       |
|  Invariantes (12)   |  ## Interpretations                               | Asistente IA [F3]         |
|  Interpretations    |   - item ... [Editar][Preguntar IA][Resumir][Verificar] | DiffPanel / Historial [F3] |
|  Deviations         |   - item ...                                      | Vinculación [F3]          |
|  Tradeoffs          |  ## Deviations                                    |                           |
|  Open questions     |  ## Tradeoffs / Open questions                    |                           |
| Filtros: [ ] Tareas |                                                   |                           |
|          [ ] Invari. |                                                   |                           |
+---------------------+---------------------------------------------------+---------------------------+
```

### Estados de la superficie principal
- **Vacío:** sin artefacto; centro "Selecciona un artefacto del intent"; esquema y panel deshabilitados.
- **Carga:** skeletons en esquema y centro; contadores con spinner inline.
- **Éxito:** esquema jerárquico H1–H6, contadores, pestañas activas.
- **Error:** mensaje inline + `Reintentar`.
- **Parcial:** aviso "El contenido está incompleto; se muestra lo disponible".

### Pestaña `Comparar Cambios (Diff)`
- **Fase 2:** la pestaña central muestra el diff contra la **versión previa** del mismo artefacto.
- **Fase 3 (DiffPanel):** el selector de **versión/etapa base** y el `DiffPanel` viven en el panel derecho; envían los parámetros a la pestaña central para comparar entre etapas.

### Edición (solo artefactos editables)
- Regla uniforme para `memory.md`, `aidlc-state.md` y `audit/`: **`Editar` por bloque se oculta** y **`Editar (Modo dual)` se deshabilita con tooltip** explicativo; las acciones de consulta siguen activas.
- Artefacto editable: `Editar` abre el editor inline (`EditorDual`); `Guardar`/`Cancelar`; conflicto 409 conserva el borrador; guardado feliz limpia "cambios sin guardar".
- Al reabrir un artefacto con borrador pendiente: banner con aviso y acciones `Restaurar borrador` / `Descartar`.
- Plantillas (`Interpretations`, `Deviations`, `Tradeoffs`, `Open questions`): se insertan **solo** desde la barra de herramientas de `EditorDual`.

### Panel derecho AI-DLC
- Tarjeta de vinculación (intent, rama Git o `null`, etapa, unidad/etapa activa).
- `DiffPanel` (Fase 3): selector base/etapa y comparación.
- Acciones al Asistente IA existente.

## Accesibilidad por pantalla (básica)

- **h1:** nombre del artefacto en la toolbar.
- **Landmarks:** `header`, `nav` (esquema), `main` (contenido), `complementary` (panel).
- **Teclado:** toolbar → pestañas → esquema → contenido → panel; foco visible; Escape cierra pantalla completa (`Pantalla completa` [Existente]).
- **Contraste:** `text-ink` y `text-dim` ≥ 4.5:1 (ver `design-system-mapping.md`).
- **aria-live:** estados vacío/carga/error anunciados; error con `role="alert"`.
