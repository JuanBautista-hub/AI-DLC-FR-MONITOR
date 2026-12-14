# Design System Mapping — Visor `.md`

> Fuente: `team-practices.md` (Angular + Tailwind, `btn`/`tag`), `wireframes.md`, `requirements.md`. Se reutiliza el sistema existente; sin tokens nuevos salvo los mínimos.

## Colores y superficies (existentes)

| Uso | Clase/símbolo existente | Notas |
|-----|-------------------------|-------|
| Fondo panel | `bg-panel` | igual que el visor actual |
| Borde | `border-border` | igual |
| Texto principal | `text-ink` | contraste 4.5:1 |
| Texto secundario | `text-dim` | ≥ 4.5:1 (p. ej. `slate-600` sobre fondo claro) |
| Acento primario | `btn primary` | acción principal |
| Etiqueta | `tag` | tipo de documento |
| Aviso | `text-yellow` / `bg-yellow-soft` | estado parcial |
| Error | `text-red` | |
| Éxito/marca | `document-bookmarked` | |

## Componentes reutilizados

| Elemento | Implementación | Notas |
|----------|----------------|-------|
| Botón | clase `btn` (`btn primary`) | acción principal única por sección |
| Botón de icono | `btn` + `<i class="fa-solid ...">` | FontAwesome ya presente |
| Pestañas | control con `tablist`/`tabpanel` | estados Previa/Raw/Diff |
| Editor | `textarea`/editor existente + `font-mono` | guardado `mtime`/token |
| Toast | `ToastService` existente | feedback de guardado/IA |
| Panel de IA | asistente flotante existente | no se rediseña |

## Espaciado y tipografía

- Escala de 4/8/16/24 px (Tailwind).
- Tamaños existentes: `text-[12px]`, `text-[13px]`, `text-[12.5px]`, `font-mono`.
- Ancho mínimo de workspace ~1024px (desktop-first).

## Componentes Angular (nombres propuestos)

- `OutlinePanelComponent`, `ContentTabsComponent`, `BlockActionsComponent`, `DiffPanelComponent`, `LinkageCardComponent`, `EditorDualComponent`.
- Servicios de estado con `signals` (como `ViewerStateService`); datos vía `ViewerDataService`.

## Notas

- No se introducen tokens nuevos salvo utilidades Tailwind estándar.
- La UI vanilla de `public/` es legado y no se usa como patrón.
