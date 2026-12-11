# Análisis de requisitos — preguntas

## Q1. Producto. Qué significa la duración

La auditoría permite medir el tiempo transcurrido entre eventos de inicio y cierre, pero incluye las esperas por aprobación. ¿Qué duración debe mostrar el pipeline?

- A. Tiempo transcurrido, incluyendo esperas
- B. Tiempo activo de trabajo, solo si puede medirse de forma fiable
- C. Mostrar ambos cuando los datos lo permitan, distinguiéndolos claramente
- X. Other (please specify)

[Answer]:B

## Q2. Producto. Archivo en curso

Los registros actuales permiten mostrar el último archivo mencionado por una actividad, pero no prueban que aún se esté trabajando en él. ¿Cómo debe presentarlo el visor?

- A. Mostrarlo como «último archivo registrado», con la hora del evento
- B. Mostrar «archivo en curso» solo cuando exista una señal explícita de inicio/fin de operación
- C. Mostrar el último archivo registrado y, cuando exista señal explícita, identificarlo como archivo en curso
- X. Other (please specify)

[Answer]:C

## Q3. Producto. Actualización de la vista

El visor ya recibe notificaciones SSE cuando cambia la actividad. ¿Cómo deben actualizarse los tiempos mientras una etapa sigue abierta?

- A. Actualizar el contador localmente cada segundo; solicitar datos nuevos cuando llegue un evento
- B. Actualizar el contador solo cuando llegue una notificación nueva
- C. Otra frecuencia o comportamiento (especificar)
- X. Other (please specify)

[Answer]:X. VERIFICA SI AIDLC YA GUARDA LOS TIEMPOS SI NO , USAR LA A
