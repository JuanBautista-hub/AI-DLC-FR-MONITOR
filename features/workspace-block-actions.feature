# language: es
Característica: Acciones locales por bloque en Previa

  Escenario: Una subsección repetida conserva su propio rango y sus saltos CRLF
    Dado el Markdown U5 con títulos repetidos
    Cuando selecciono la línea 6 del Markdown U5
    Entonces el bloque U5 abarca las líneas 5 a 8

  Escenario: Un documento protegido conserva solo las consultas
    Dado el Markdown U5 con títulos repetidos
    Cuando selecciono la línea 6 del Markdown U5
    Entonces el bloque protegido U5 no permite editar

  Escenario: La validación local separa marcas válidas e inválidas del bloque
    Dado el Markdown U5 con títulos repetidos
    Cuando selecciono la línea 6 del Markdown U5
    Entonces U5 informa una marca válida y una inválida con su motivo, sin entregar texto

  Escenario: Solo la petición explícita entrega la instantánea a IA
    Dado el Markdown U5 con títulos repetidos
    Cuando selecciono la línea 6 del Markdown U5
    Entonces U5 entrega únicamente la segunda subsección al pedir un resumen

  Escenario: La revisión anterior no autoriza una entrega de texto
    Dado el Markdown U5 con títulos repetidos
    Cuando selecciono la línea 6 del Markdown U5
    Entonces U5 rechaza la selección de la revisión anterior

  Escenario: Un borrador divergente no permite inferir el destino por título
    Dado el Markdown U5 con títulos repetidos
    Cuando selecciono la línea 6 del Markdown U5
    Entonces U5 solo calcula un salto para un borrador idéntico

  Esquema del escenario: Una plantilla conserva el texto a ambos lados del cursor
    Dado el Markdown U5 con títulos repetidos
    Cuando inserto la plantilla U5 "<plantilla>"
    Entonces solo se inserta el encabezado U5 "<plantilla>" entre ambos extremos

    Ejemplos:
      | plantilla       |
      | Interpretations |
      | Deviations      |
      | Tradeoffs       |
      | Open questions  |
