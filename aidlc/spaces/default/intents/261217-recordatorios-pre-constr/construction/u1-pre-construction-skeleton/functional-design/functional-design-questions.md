# Preguntas de diseño funcional — u1-pre-construction-skeleton

## Q1. [Producto] ¿Qué debe demostrar exactamente el slice mínimo (walking skeleton) de U1?

El slice conecta UI → ruta HTTP → dominio → disco. ¿Qué acciones debe tener ya operativas el banner mínimo?

- A. Banner mínimo con etiqueta «Opcional / Sugerido» y las tres acciones operativas de extremo a extremo: «Copiar prompt para la IA», «Continuar a Construction» (marca `skipped`) y «No volver a recordar en este intent» (`enabled: false` con confirmación), persistiendo el resultado en disco.
- B. Banner mínimo solo informativo con la etiqueta y un botón para continuar; copiar prompt y no volver a recordar quedan para U2.
- C. Solo backend con endpoints y sin banner visible en U1.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q2. [Arquitecto] ¿Qué debe hacer el dominio si la configuración guardada está corrupta o incompleta?

Si en el almacén local falta una clave de `optionalPreConstructionReminders` o contiene un valor no permitido, ¿cómo debe cargarse?

- A. Fusionar con los valores por defecto campo a campo y descartar los valores inválidos sin romper la UI; la siguiente escritura sana la configuración.
- B. Tratarlo como error 500 y no mostrar recordatorios hasta que se corrija manualmente.
- C. Resetear toda la configuración a los valores por defecto.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q3. [Arquitecto] ¿Qué status deben afectar «Continuar a Construction» y «No volver a recordar»?

¿Sobre qué estados actúan las acciones del banner mínimo?

- A. «Continuar a Construction» marca `skipped` los recordatorios aplicables con status `pending` o `drafted`; «No volver a recordar» pone `enabled: false` independientemente del status sin modificar `status`.
- B. «Continuar a Construction» marca `skipped` solo los `pending` (deja `drafted` como está); «No volver a recordar» solo se permite en `pending`/`drafted`.
- C. Ambas acciones solo actúan si el status es `pending`.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q4. [Arquitecto] ¿Cómo debe reaccionar la UI mínima si la API falla o tarda más de 5 s?

¿Qué comportamiento espera el usuario cuando la lectura o una acción del banner no responde?

- A. Mostrar un error no intrusivo con opción de reintentar/recargar; el banner no bloquea la navegación ni la transición a Construction y se conserva el último estado válido si existía.
- B. Mostrar el banner vacío sin mensaje de error.
- C. Bloquear la vista hasta que responda la API.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q5. [Arquitecto] ¿Qué eventos debe emitir ya el stream SSE nuevo mínimo de U1?

El contrato C2 define los eventos `reminders` y `artifacts` con `intent` en la suscripción. ¿Qué cubre U1 en el slice mínimo?

- A. Enviar snapshot inicial al conectar y, al cambiar configuración/estado o detectar cambios de artefactos, los eventos `reminders` y `artifacts` del contrato C2, con `intent` en la suscripción, sin replay y con `Last-Event-ID` ignorado.
- B. Solo emitir el evento `reminders`; `artifacts` queda para U3.
- C. No emitir SSE en U1; el banner mínimo refresca por polling.
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A

## Q6. [Arquitecto] ¿Cuándo debe el banner mínimo considerar que un recordatorio «no aplica» al intent seleccionado?

¿Qué condición debe ocultar un recordatorio del banner mínimo?

- A. No aplica si `enabled: false`, si `status` es `skipped`, o si `status` es `approved` y el intent seleccionado no tiene el artefacto; en esos casos no aparece en el banner. Un recordatorio `pending` sin artefacto sí aplica y debe avisar.
- B. No aplica solo si `enabled: false` o `status` es `skipped`; `approved` siempre se considera aplicable.
- C. No aplica si falta el artefacto, sea cual sea el status (un `pending` sin artefacto nunca avisaría).
- D. Todavía no está definido.
- X. Other (please specify)

[Answer]: A
