# Preguntas de alcance

## Q1. [Producto] ¿Cuál es el alcance mínimo que entrega valor en la primera versión?

¿Qué conjunto de capacidades debe entregar esta primera iteración para considerarse valiosa?

- A. Los tres bloques completos: configuración de `optionalPreConstructionReminders`, banner no bloqueante en la transición Inception → Construction con las tres acciones, y la vista/pestaña Diseño (Pre-Construction) con ERD Mermaid (zoom/pan) y `ui-mockups.md` con `externalUrl`.
- B. Solo el banner no bloqueante y la persistencia de estado, sin la vista de Diseño.
- C. Solo la vista de Diseño, sin el banner ni la persistencia de estado.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q2. [Producto] ¿Qué capacidades son imprescindibles y cuáles deseables en esta iteración?

¿Qué debe entrar como imprescindible (must-have) y qué puede quedar como deseable (nice-to-have)?

- A. Must-have: las tres acciones del banner (copiar prompt, continuar a Construction con `skipped`, no volver a recordar con `enabled: false`), el modelo de configuración JSON/YAML y la vista de Diseño con ERD y mockups. Nice-to-have: nada más en esta iteración.
- B. Must-have: el banner y la configuración. Nice-to-have: la vista de Diseño con renderizado Mermaid y zoom/pan.
- C. Must-have: la configuración y la vista de Diseño. Nice-to-have: el banner de transición.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q3. [Producto] ¿Dónde debe vivir la configuración de optionalPreConstructionReminders?

El modelo propuesto habla de JSON/YAML "por intent o proyecto"; ¿qué alcance debe tener en esta primera versión?

- A. Por intent, tomando los valores del proyecto como base o defecto si el intent no los define.
- B. Solo por proyecto.
- C. Solo por intent.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: B

## Q4. [Producto] ¿Qué orden prefieres para construir y verificar las capacidades?

¿En qué secuencia prefieres abordar el trabajo?

- A. Primero la configuración y persistencia, después el banner de transición y por último la vista de Diseño (ERD + mockups).
- B. Primero la vista de Diseño, después el banner y por último la configuración.
- C. Primero el banner, después la configuración y por último la vista de Diseño.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q5. [Producto] ¿Hay alguna fecha límite obligatoria?

¿Hay alguna fecha o plazo que condicione el alcance de esta iteración?

- A. No hay una fecha límite definida.
- B. Sí, indicar la fecha y qué debe estar listo.
- C. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q6. [Producto] ¿Cómo debe pasar un recordatorio de pending a drafted o approved?

El modelo de estado permite `pending`, `drafted`, `approved` y `skipped`, pero solo las acciones del banner definen `skipped` y `enabled: false`. ¿Cómo se deben alcanzar `drafted` y `approved`?

- A. El visor detecta el artefacto (`database-schema.md` o `ui-mockups.md`) y permite marcarlo como aprobado; `drafted` se marca al detectar un borrador.
- B. Solo el usuario cambia el estado manualmente desde la vista de Diseño.
- C. Dejar `drafted` y `approved` fuera de esta iteración; solo se usan `pending` y `skipped`.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A
