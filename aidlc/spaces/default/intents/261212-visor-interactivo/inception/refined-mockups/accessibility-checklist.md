# Accessibility Checklist (básica) — Visor `.md`

> Fuente: `requirements.md` (NFR3, Q3 básica), `wireframes.md`, `mockups.md`. Objetivo: básico (teclado, contraste, landmarks, aria-live), no WCAG 2.1 AA completo.

## Perceptible
- [x] Texto principal con contraste ≥ 4.5:1 (clases `text-ink`/`text-dim` sobre `bg-panel`).
- [x] Iconos decorativos con `aria-hidden="true"`; iconos con significado con etiqueta.
- [x] El estado no se comunica solo por color (iconos/texto en parcial, error, marcadores).

## Operable
- [x] Todo el flujo por teclado: toolbar → pestañas → esquema → contenido → panel.
- [x] Foco visible en enlaces/botones/controles; Escape cierra pantalla completa.
- [x] Pestañas con flechas; `tablist`/`tabpanel` correctos.
- [x] Se mantienen los controles existentes `Buscar` y `Pantalla completa` [Existente].
- [x] Objetivos táctiles mínimos en escritorio (no se diseña móvil).

## Comprensible
- [x] `lang="es"` en el documento.
- [x] Etiquetas visibles en el editor (`<label for>`), no solo placeholders.
- [x] Mensajes de error específicos (causa + `Reintentar`), no códigos crudos.

## Robusto
- [x] HTML semántico; encabezados en orden (h1 = nombre del artefacto; secciones h2+).
- [x] Landmarks: `header`, `nav`, `main`, `complementary`.
- [x] `aria-live="polite"` para estados vacío/carga; `role="alert"` para error.

## Estados transitorios
- [x] Vacío: aviso anunciado; sin robar foco.
- [x] Carga: "Cargando documento…" anunciado.
- [x] Error: `role="alert"`; foco al mensaje o a `Reintentar`; al reintentar, foco al contenido.
- [x] Guardado: estado "Guardando/Guardado/Conflicto" anunciado con `aria-live`.

## Pruebas
- [ ] Navegación completa solo con teclado.
- [ ] Contraste medido en tema claro/oscuro.
- [ ] Lectura con un lector de pantalla en las rutas de esquema, diffs y guardado.
