# Requirements Analysis — Questions

## Q1. Diseño · Identificación de intents
En `/app/intents`, ¿qué presentación facilitaría reconocer y distinguir cada intent?

- A. Tarjetas con nombre, descripción corta, estado y fechas
- B. Tabla compacta con columnas configurables y búsqueda
- C. Lista agrupada por estado con resumen y actividad reciente
- D. Mantener lista, pero mejorar jerarquía visual y añadir búsqueda/filtros
- X. Other (please specify)

[Answer]:A

## Q2. Diseño · Secciones y página de entrada
La aplicación Angular ya tiene vistas de Actividad y Aprobaciones, pero su navegación las deshabilita; la página `/` es una interfaz estática separada. ¿Qué comportamiento esperas?

- A. Habilitar Actividad y Aprobaciones en la navegación de Angular, y hacer que `/` abra Angular
- B. Mantener `/` como página independiente, pero habilitar las secciones dentro de `/app`
- C. Mostrar actividad y aprobaciones dentro del detalle de cada intent, además de las pestañas existentes
- D. Otra organización de secciones (describe cuál)
- X. Other (please specify)

[Answer]:A

## Q3. Funcional · Eventos y actividad en tiempo real
La actividad se carga desde el registro de auditoría y SSE comunica cambios del servidor; son flujos separados. ¿Qué debe ocurrir cuando se genera un evento mientras `/app/intents` está abierto?

- A. Actualizar lista/detalle del intent y mostrar un indicador de actividad reciente
- B. Actualizar también un feed de actividad visible en la misma página, en tiempo real
- C. Mostrar una notificación/toast y actualizar el feed de Actividad al navegar a esa sección
- D. Actualizar la página completa de Actividad, sin mostrar actividad dentro de Intents
- X. Other (please specify)

[Answer]:C

## Q4. Diseño · Fechas de identificación
Elegiste tarjetas con fechas, pero los datos actuales del intent no exponen fechas. ¿Qué fechas deben incluirse para distinguir intents y qué hacer cuando no estén registradas?

- A. Fecha de creación; omitirla si no existe
- B. Fecha de última actividad; omitirla si no existe
- C. Ambas fechas; mostrar “No disponible” cuando falte una
- D. Ambas fechas solo cuando estén disponibles; no mostrar campos faltantes
- X. Other (please specify)

[Answer]:D
