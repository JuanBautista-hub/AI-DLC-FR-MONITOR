# Accessibility Checklist — Observabilidad del visor

Alcance elegido (Q5 = B): **lo esencial — teclado y contraste**. Se toma WCAG 2.1 AA como referencia, aplicando como mínimo los dos ejes elegidos en cada vista y componente nuevos.

## Teclado

- [ ] Toda la navegación de pestañas funciona con teclado (flechas para cambiar de pestaña, Tab para entrar).
- [ ] El foco es visible en todos los elementos interactivos (outline ≥2px, contraste ≥3:1).
- [ ] El orden de tabulación sigue el orden visual (izquierda→derecha, arriba→abajo).
- [ ] Las listas (intents, artefactos, aprobaciones, actividad) se recorren con flechas y Enter abre el detalle.
- [ ] Los toasts se descartan con Escape y no roban el foco.
- [ ] No hay trampas de teclado en paneles ni overlays.

## Contraste

- [ ] Texto normal ≥4.5:1 contra su fondo; texto grande ≥3:1.
- [ ] Bordes/foco y elementos de UI ≥3:1.
- [ ] Los estados de etapa no se distinguen solo por color: llevan icono o texto.
- [ ] Los niveles de toast llevan icono y texto además del color.
- [ ] El tema oscuro cumple los mismos ratios que el claro.

## Por vista

| Vista | Teclado | Contraste | Notas |
|---|---|---|---|
| Intents | Sí | Sí | item activo con foco visible |
| Pipeline | Sí | Sí | marcas de estado con icono/texto |
| Aprobaciones | Sí | Sí | "Ver documento" alcanzable con Tab |
| Actividad | Solo lectura | Sí | `aria-live="polite"` para actualizaciones |
| Toasts | Escape para cerrar | Sí | icono + texto por nivel |

## Fuera de alcance de este primer cambio

- Auditoría WCAG AA completa (roles exhaustivos, lectores de pantalla avanzados, zoom 200/400%).
- Navegación móvil/táctil (desktop-first; móvil fuera de alcance).
