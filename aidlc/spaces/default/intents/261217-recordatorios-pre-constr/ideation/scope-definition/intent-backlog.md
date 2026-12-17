# Intent Backlog (proto-Units) — Recordatorios opcionales de Pre-Construction

> Fuentes: `intent-statement.md` y las respuestas de `scope-definition-questions.md`.

## Criterios de priorización

- **MoSCoW** para la prioridad: las tres capacidades son Must-have confirmadas. [Q2=A]
- **Dependencia técnica** para el orden: configuración y persistencia → banner de transición → vista/pestaña de Diseño. [Q4=A]
- No se aplica RICE/WSJF para recortar alcance porque no hay elementos Should-have ni Could-have en esta iteración. [Q2=A]

## Proto-Units

| ID | Capacidad | Prioridad | Fase | Depende de | Valor | Notas |
|----|-----------|-----------|------|------------|-------|-------|
| PU1 | Configuración y persistencia de `optionalPreConstructionReminders` a nivel de proyecto | Must | 1 | — | Define qué recordatorios están activos y su estado (`pending`, `drafted`, `approved`, `skipped`). | Campos `database` y `uiMockups`; `tool` limitado a `penpot`, `figma`, `html-prototype`, `excalidraw`; sin tocar archivos de solo lectura [intent-statement] [Q3=B] |
| PU2 | Banner no bloqueante en la transición Inception → Construction con prompts autogenerados | Must | 2 | PU1 | Recuerda sin bloquear y permite copiar el prompt, continuar a Construction (`skipped`) o no volver a recordar (`enabled: false`). | Etiqueta Opcional / Sugerido; sin avisos cuando `enabled: false` o `status` es `approved`/`skipped` [Q2=A] |
| PU3 | Vista/pestaña opcional Diseño (Pre-Construction) con ERD Mermaid y mockups | Must | 3 | PU1 | Muestra el ERD como SVG con zoom/pan y `ui-mockups.md` con enlace externo; permite reflejar `drafted`/`approved`. | Render de bloques `mermaid` (`erDiagram`) como SVG con zoom/pan; enlace externo si existe `externalUrl` [Q1=A] [Q6=A] [Q4=A] |

## Prioridad MoSCoW (resumen)

- **Must-have:** PU1, PU2, PU3. [Q2=A]
- **Should-have:** ninguno en esta iteración. [Q2=A]
- **Could-have:** ninguno en esta iteración. [Q2=A]
- **Won't-have (esta iniciativa):** edición de configuración desde la interfaz, autenticación, multiusuario, edición de archivos de solo lectura del intent, generación automática del ERD o de los mockups y herramientas de mockups adicionales. [intent-statement]

## Secuencia de entrega (3 fases)

1. **Fase 1 — Configuración y persistencia:** PU1. [Q4=A]
2. **Fase 2 — Banner de transición:** PU2. [Q4=A]
3. **Fase 3 — Vista/pestaña Diseño (Pre-Construction):** PU3. [Q4=A]

## Notas y supuestos

- Cada proto-Unit se refinará a unidades de trabajo implementables en Units Generation, con su DAG de dependencias.
- Se asume que la configuración a nivel de proyecto se aplica a todos los intents sin override por intent en esta iteración. [Q3=B] [assumption]
- El detalle de archivos a crear o modificar se concretará en el diseño y en Code Generation, no en este backlog.
