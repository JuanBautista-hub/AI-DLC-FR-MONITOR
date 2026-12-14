# Diseño de rendimiento — U5

Derivado de `performance-requirements.md` y `functional-spec.md`.

**NFR1.1.** Reusar los encabezados e invariantes del análisis existente por revisión de contenido. Resolver el rango al activar un bloque o recibir una sección del panel; no volver a analizar todo el documento desde cada fila ni en cada detección de cambios. Filtrar los resultados por el rango inclusivo al pulsar Verificar Invariantes. La selección y el análisis no hacen peticiones HTTP.

Verificar con la muestra local de unas 500 líneas, Chrome a 1024 px y el índice ya disponible. Medir desde que se indica el título hasta que el encabezado seleccionado es visible; el límite es menos de 3 s. En pruebas de componente, verificar que seleccionar y validar no invocan HTTP ni al consumidor de IA.
