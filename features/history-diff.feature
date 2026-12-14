# language: es
Característica: Historial Git y comparación de artefactos

  Antecedentes:
    Dado un repositorio U4 con dos artefactos versionados y un borrador local

  Escenario: Historial disponible por ruta exacta
    Cuando consulto el historial U4 de la base
    Entonces recibo las dos versiones de la base de más reciente a más antigua

  Escenario: Historial vacío de un artefacto local
    Cuando consulto el historial U4 del borrador
    Entonces recibo un historial U4 vacío

  Esquema del escenario: Entradas que no cumplen el contrato
    Cuando consulto U4 con <entrada> inválida
    Entonces recibo un problema U4 de estado 400

    Ejemplos:
      | entrada  |
      | ruta     |
      | revisión |

  Escenario: Comparar las revisiones de dos rutas explícitas
    Cuando comparo U4 la revisión inicial de la base y la del objetivo
    Entonces el diff U4 elimina "base" y añade "objetivo"

  Escenario: Resultado truncado sin alterar el conteo
    Cuando calculo un diff U4 con 1001 líneas añadidas
    Entonces se muestran exactamente 1000 líneas U4 de 1001

  Escenario: Dos contenidos iguales no tienen diferencias
    Cuando comparo U4 el mismo contenido
    Entonces el diff U4 no contiene diferencias
