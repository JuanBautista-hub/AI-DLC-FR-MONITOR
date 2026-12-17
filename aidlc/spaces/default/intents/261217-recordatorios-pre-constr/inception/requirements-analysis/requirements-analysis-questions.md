# Preguntas de análisis de requisitos

## Q1. [Producto] ¿Qué debe pasar en el primer uso cuando aún no hay configuración guardada?

Si el proyecto no tiene todavía `optionalPreConstructionReminders` persistido, ¿qué comportamiento debe tener el visor?

- A. Aplicar valores por defecto: `database` y `uiMockups` con `enabled: true`, `mode: "optional"`, `status: "pending"`, `artifact` `database-schema.md` / `ui-mockups.md`, `format: "mermaid-er"`, `tool: "penpot"` y `externalUrl: ""`.
- B. No mostrar recordatorios hasta que el usuario guarde una configuración explícita.
- C. Tratarlo como error de configuración visible en la interfaz.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q2. [Producto] ¿Cómo se detecta la transición de Inception a Construction en el visor?

¿En qué momento debe mostrarse el banner de recordatorios opcionales?

- A. Cuando el usuario intenta avanzar de Inception a Construction desde una acción del visor.
- B. Al abrir o refrescar el visor cuando el estado del intent ya está en Construction con Inception completada.
- C. En ambos momentos: al intentar avanzar y también al detectar el estado ya en Construction.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: en el archivo de aidlc va marcando los avances actualmente ya se anuncia cuando se cambia

## Q3. [Producto] ¿Qué debe hacer «Copiar prompt para la IA» con el estado del recordatorio?

Al pulsar «Copiar prompt para la IA», ¿qué debe ocurrir con el portapapeles y con el `status` del recordatorio?

- A. Copia el prompt al portapapeles, muestra una confirmación y el recordatorio sigue en `pending` hasta que se genere el artefacto o el usuario decida otra acción.
- B. Copia el prompt y marca el recordatorio como `drafted`.
- C. Copia el prompt y marca el recordatorio como `approved`.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q4. [Producto] ¿Cómo se comporta el banner cuando ambos recordatorios están activos y pendientes?

Si `database` y `uiMockups` están a la vez con `enabled: true` y `status: pending`, ¿qué debe mostrarse?

- A. Un banner que agrupa ambos recordatorios, con sus acciones individuales de copiar prompt y una acción común «Continuar a Construction» que marca `skipped` los dos pendientes.
- B. Un banner separado por cada recordatorio.
- C. Solo el primer recordatorio y luego el siguiente.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q5. [Producto] ¿Qué debe mostrar la vista de Diseño si faltan artefactos o `externalUrl`?

En la vista/pestaña de Diseño (Pre-Construction), ¿cómo debe comportarse cuando no existe `database-schema.md`, no existe `ui-mockups.md` o `externalUrl` está vacío?

- A. Mostrar estados vacíos claros por sección (sin datos / pendiente), mostrar el enlace externo solo si `externalUrl` no está vacío y mantener el resto de secciones funcionando si un archivo no se puede leer.
- B. Ocultar las secciones sin artefacto.
- C. Mostrar un único mensaje genérico para toda la vista.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q6. [Producto] ¿Qué debe hacer la vista de Diseño con bloques Mermaid inválidos o que no son erDiagram?

¿Cómo debe reaccionar la vista ante un bloque `mermaid` que no sea `erDiagram` o cuya sintaxis sea inválida?

- A. Renderizar los bloques `mermaid` como SVG con zoom/pan; si un bloque es inválido o no es `erDiagram`, mostrar su código fuente como fallback sin romper la vista.
- B. Renderizar solo bloques `erDiagram` e ignorar cualquier otro lenguaje Mermaid.
- C. Mostrar un error bloqueante para toda la vista.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q7. [Producto] ¿Cómo se pasa de `pending` a `drafted` y `approved`?

Con la configuración a nivel de proyecto, ¿qué debe provocar cada cambio de estado del recordatorio?

- A. Al detectarse `database-schema.md` o `ui-mockups.md` el recordatorio pasa a `drafted`; en la vista de Diseño el usuario puede pulsar para marcarlo como `approved`; si el artefacto desaparece vuelve a `pending`.
- B. `drafted` solo se marca si el archivo contiene una marca de borrador y `approved` es automático cuando el archivo está completo.
- C. `drafted` y `approved` solo se cambian editando la configuración, no desde la vista de Diseño.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q8. [Producto] ¿Qué prompt debe generar `uiMockups` cuando `tool` es `excalidraw`?

Los valores permitidos de `tool` incluyen `excalidraw`, pero solo se definieron prompts para Penpot/Figma y para `html-prototype`. ¿Qué debe hacer el botón «Copiar prompt» cuando la herramienta es Excalidraw?

- A. Usar el prompt de Penpot/Figma sustituyendo `[tool]` por Excalidraw: «(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en Excalidraw.»
- B. Usar un prompt de boceto para Excalidraw: «(Opcional) Antes de implementar componentes en Construction, genera en ui-mockups.md el boceto de las pantallas principales y sus estados listo para dibujar en Excalidraw.»
- C. No generar prompt para Excalidraw: deshabilitar la acción de copiar prompt cuando `tool` es `excalidraw`.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A
