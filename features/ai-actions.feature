# language: es
Característica: Protocolo y disponibilidad de acciones IA por bloque

  Escenario: Consulta rápida precargada sin envío y rechazo visible durante actividad
    Dado un asistente disponible para acciones rápidas
    Cuando precargo la consulta "Explica los riesgos"
    Entonces la consulta queda pendiente sin transmitir
    Cuando comienza una petición del asistente e intento otra acción
    Entonces la segunda acción se rechaza con aviso visible

  Escenario: Preguntar y resumir en el asistente Angular con recuperación y navegación
    Dado un bloque inmutable y documentos e historial previos no vacíos
    Cuando recorro Preguntar, Resumir, cancelación y reintento en Chrome
    Entonces C4 aísla el bloque, muestra fragmentos y conserva la instantánea al reintentar
    Y puedo saltar al encabezado durante el stream a 1024 píxeles

  Escenario: Resumir espera la configuración y el token
    Dado una intención de resumen pendiente
    Cuando la configuración ya cargó pero el token sigue pendiente
    Entonces la acción de resumen no se puede enviar todavía

  Escenario: El stream acepta los eventos terminales definidos
    Dado que comenzó un stream válido
    Cuando recibo los eventos done, error y aborted
    Entonces cada evento terminal pertenece al protocolo C4

  Escenario: Un stream rechaza secuencia inválida y eventos desconocidos
    Dado que todavía no comenzó un stream
    Cuando recibo un delta antes de start o un tipo desconocido
    Entonces el evento se rechaza como inválido
