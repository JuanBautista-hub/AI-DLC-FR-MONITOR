# language: es
Característica: Contratos de la migración TypeScript

  Escenario: Guardar un archivo válido conserva copia de seguridad
    Dado un espacio de trabajo temporal con el archivo "espacio/nota.md" y contenido "original"
    Cuando guardo "espacio/nota.md" con contenido "nuevo" y la versión vigente
    Entonces la respuesta es 200 y el archivo contiene "nuevo"
    Y existe una copia de seguridad con el contenido "original"

  Escenario: Guardar con versión obsoleta no sobrescribe el archivo
    Dado un espacio de trabajo temporal con el archivo "espacio/nota.md" y contenido "original"
    Cuando guardo "espacio/nota.md" con contenido "otro" y una versión obsoleta
    Entonces la respuesta es 409 y el archivo contiene "original"

  Escenario: MCP rechaza un host ajeno como problema del visor
    Cuando MCP recibe una petición desde el host "ejemplo.invalido"
    Entonces la respuesta es 403 con tipo "application/problem+json"

  Escenario: MCP responde JSON-RPC ante un cuerpo inválido
    Cuando MCP recibe una petición con cuerpo inválido
    Entonces la respuesta es 400 con tipo "application/json" y código JSON-RPC -32700

  Escenario: Un análisis con validación fallida no responde como éxito SSE
    Cuando la ruta de IA analiza una solicitud que falla la validación
    Entonces la respuesta es 400 con tipo "application/problem+json"
