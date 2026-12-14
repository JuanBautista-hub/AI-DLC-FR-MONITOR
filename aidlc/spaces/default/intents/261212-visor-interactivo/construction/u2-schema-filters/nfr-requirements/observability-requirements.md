# Observability Requirements — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: NFR6 en `requirements.md`, `functional-spec.md`, `rules.md` y US3.3.

## Requisitos detallados

| ID | Requisito | Medición / aceptación |
|----|-----------|-----------------------|
| NFR6.3 | La validación comunica para cada invariante inválida su línea inicial y motivo; el filtro sin coincidencias presenta estado vacío explícito. | Prueba de validación comprueba texto/motivo y número de línea; prueba de filtro comprueba mensaje vacío con contenido intacto. |
| NFR6.4 | Los controles de filtro exponen su estado activo/inactivo y el contador de invariantes tiene un nombre accesible. | DOM accesible: botones con nombre y `aria-pressed`; contador anunciado y mensaje vacío expuesto como estado. |

## Accesibilidad

| ID | Requisito | Medición / aceptación |
|----|-----------|-----------------------|
| NFR3.1 | Los filtros y estados de U2 son operables por teclado, muestran foco visible, usan el landmark `nav`/`main` existente y mantienen contraste de texto de al menos 4.5:1. | El texto de controles, contador, mensaje vacío y resaltado usa `--color-ink` sobre `--color-panel`, `--color-bg` o el fondo suave del estado correspondiente; en tema claro se verifican `#101828` sobre `#ffffff`/`#f5f7fa`, y en oscuro `#e6edf3` sobre `#131920`/`#0b0f15`. Verificar cada par con WCAG contrast ratio >=4.5:1. El foco usa `--color-brand` en el tema y permanece visible; teclado recorre filtros/índice, y el mensaje vacío usa `role=status`/`aria-live`. |

U2 no introduce logging, métricas, alertas ni trazas de servidor: es análisis local de presentación.
