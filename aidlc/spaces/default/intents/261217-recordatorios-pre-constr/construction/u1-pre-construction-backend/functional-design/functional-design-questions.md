# Preguntas de diseño funcional — `u1-pre-construction-backend`

## Resultado

No se requieren preguntas nuevas para este diseño. Los límites de la unidad, el modelo de estados, persistencia, API, seguridad, errores y eventos ya están especificados en los artefactos de Requirements Analysis, Domain Design, Units Generation y Contract Design.

El riesgo contractual R-01 de `PUT /reminders` se conserva como fue aceptado en la aprobación de Contract Design; la especificación funcional propone refrescar el estado mediante GET con el intent seleccionado después de mutaciones de configuración.
