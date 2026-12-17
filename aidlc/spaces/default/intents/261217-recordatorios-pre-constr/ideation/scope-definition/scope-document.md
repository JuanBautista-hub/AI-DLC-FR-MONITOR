# Documento de Alcance — Recordatorios opcionales de Pre-Construction

> Fuentes: `intent-statement.md` y las respuestas de `scope-definition-questions.md`. No hubo `feasibility-assessment.md` ni `constraint-register.md` en este plan.

## 1. Declaración de alcance

Entregar en esta primera iteración los tres bloques completos: la configuración de `optionalPreConstructionReminders`, el banner no bloqueante en la transición Inception → Construction con sus tres acciones, y la vista o pestaña opcional de Diseño (Pre-Construction) con el ERD Mermaid y los mockups. [intent-statement] [Q1=A] [Q2=A]

## 2. Dentro del alcance

| Capacidad | Prioridad | Detalle | Fuente |
|---|---|---|---|
| Modelo de configuración `optionalPreConstructionReminders` | Must-have | Campos `database` (`enabled`, `mode`, `artifact`, `format`, `status`) y `uiMockups` (`enabled`, `mode`, `tool`, `artifact`, `externalUrl`, `status`); valores permitidos de `status` (`pending`, `drafted`, `approved`, `skipped`), `enabled` booleano y `tool` (`penpot`, `figma`, `html-prototype`, `excalidraw`). Vive a nivel de proyecto. | [intent-statement] [Q1=A] [Q3=B] |
| Transición Inception → Construction no bloqueante | Must-have | Nunca bloquea; si un recordatorio está `enabled: true` y `status: pending` muestra un banner ligero o popover con la etiqueta Opcional / Sugerido y tres acciones en un clic. Si `enabled: false` o `status` es `approved`/`skipped`, la transición ocurre limpia sin avisos. | [Q1=A] [Q2=A] |
| Prompts autogenerados | Must-have | Acción «Copiar prompt para la IA» con el texto de base de datos (mermaid `erDiagram` y diccionario de datos en `database-schema.md`) y el de mockups según la herramienta (Penpot/Figma, o prototipo navegable HTML/CSS). | [intent-statement] [Q2=A] |
| Vista/pestaña opcional Diseño (Pre-Construction) | Must-have | Renderiza los bloques `mermaid` (`erDiagram`) como SVG con zoom/pan y muestra `ui-mockups.md` junto al enlace externo cuando existe `externalUrl`. | [Q1=A] [Q2=A] |
| Estados `drafted` y `approved` | Must-have | El visor detecta el artefacto (`database-schema.md` o `ui-mockups.md`) y permite marcarlo como aprobado; `drafted` se marca al detectar un borrador. | [Q6=A] |
| Orden de construcción | — | Primero configuración y persistencia, después banner de transición y por último la vista de Diseño. | [Q4=A] |
| Plazo | — | Sin fecha límite definida. | [Q5=A] |

## 3. Fuera del alcance

- Editar la configuración desde la interfaz, autenticación y multiusuario. [intent-statement]
- Editar los archivos de solo lectura del intent (`memory.md`, `aidlc-state.md`, `audit/`). [intent-statement]
- Generar automáticamente el ERD o los mockups: solo se copia el prompt para que el usuario lo pida a la IA. [intent-statement]
- Nuevas herramientas de mockups más allá de `penpot`, `figma`, `html-prototype` y `excalidraw`. [intent-statement]
- Override por intent de la configuración: en esta primera versión solo vive a nivel de proyecto. [Q3=B]

## 4. Priorización (MoSCoW)

- **Must-have:** configuración y persistencia, banner de transición con sus tres acciones y prompts, y vista/pestaña de Diseño (Pre-Construction). [Q1=A] [Q2=A]
- **Should-have:** nada adicional en esta iteración. [Q2=A]
- **Could-have:** nada adicional en esta iteración. [Q2=A]
- **Won't-have (esta iniciativa):** edición de configuración desde la interfaz, autenticación, multiusuario, edición de archivos de solo lectura, generación automática de artefactos y herramientas de mockups adicionales. [intent-statement]

## 5. Plan por fases (secuencia de entrega)

### Fase 1 — Configuración y persistencia
- Modelo `optionalPreConstructionReminders` a nivel de proyecto y persistencia local. [Q3=B] [Q4=A]
- Criterio de aceptación: la configuración se guarda y se lee con los valores y estados permitidos.

### Fase 2 — Banner de transición
- Banner no intrusivo Opcional / Sugerido conectado a la transición Inception → Construction, con «Copiar prompt para la IA», «Continuar a Construction» (`skipped`) y «No volver a recordar en este intent» (`enabled: false`). [Q2=A] [Q4=A]
- Criterio de aceptación: la transición nunca se bloquea y las tres acciones funcionan en un clic.

### Fase 3 — Vista/pestaña Diseño (Pre-Construction)
- Renderizado de `erDiagram` como SVG con zoom/pan, visualización de `ui-mockups.md` y enlace externo si hay `externalUrl`; detección del artefacto y cambio de estado `drafted`/`approved`. [Q1=A] [Q6=A] [Q4=A]
- Criterio de aceptación: el ERD se ve en SVG con zoom/pan y los mockups se muestran con su enlace cuando existe.

## 6. Dependencias clave

- La configuración y persistencia habilita tanto el banner como los estados de la vista de Diseño. [Q3=B] [Q4=A]
- El banner consume la configuración para decidir si muestra avisos y para actualizar `status`/`enabled`. [Q2=A]
- La vista de Diseño y los estados `drafted`/`approved` dependen de los artefactos `database-schema.md` y `ui-mockups.md`. [Q6=A]

## 7. Mapa de flujo de valor

1. El usuario intenta avanzar a Construction. [intent-statement]
2. El visor evalúa si hay recordatorios `enabled: true` con `status: pending`. [Q2=A]
3. Si los hay, muestra el banner Opcional / Sugerido sin bloquear. [Q2=A]
4. El usuario elige: copiar el prompt para generar el artefacto, continuar a Construction (`skipped`) o no volver a recordar (`enabled: false`). [Q2=A]
5. Cuando existe el artefacto, la vista de Diseño muestra el ERD y los mockups y permite reflejar `drafted`/`approved`. [Q1=A] [Q6=A]

## 8. Assumptions & Open Questions

- Se asume que la configuración a nivel de proyecto se aplica a todos los intents en esta iteración, sin override por intent. [Q3=B] [assumption]
- Se asume que el visor puede leer y escribir esa configuración local sin editar los archivos de solo lectura del intent. [intent-statement] [assumption]
