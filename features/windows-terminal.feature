# language: es
Característica: Lanzar Windows Terminal desde el monitor local

  Escenario: Abrir dos ventanas independientes con la raíz activa en cada solicitud
    Dado un monitor en Windows con el proyecto activo "C:\\Proyectos\\Uno con espacios"
    Cuando solicito Windows Terminal en modo "window"
    Entonces el lanzador recibe el destino "new" y la raíz activa como un solo argumento
    Dado que cambio el proyecto activo a "D:\\Trabajo\\Dos con espacios"
    Cuando solicito Windows Terminal en modo "window"
    Entonces el lanzador recibe el destino "new" y la raíz activa como un solo argumento
    Y el monitor ha solicitado dos lanzamientos independientes

  Escenario: Delegar la selección de la ventana para abrir una pestaña
    Dado un monitor en Windows con el proyecto activo "C:\\Proyectos\\Uno con espacios"
    Cuando solicito Windows Terminal en modo "tab"
    Entonces el lanzador recibe el destino "0" y la raíz activa como un solo argumento

  Esquema del escenario: Informar por qué no se pudo lanzar Windows Terminal
    Dado un monitor en Windows con el proyecto activo "C:\\Proyectos\\Uno con espacios"
    Y el entorno de Windows Terminal presenta "<fallo>"
    Cuando solicito Windows Terminal en modo "tab"
    Entonces obtengo el problema de Windows Terminal "<problema>" con estado <estado>

    Ejemplos:
      | fallo                | problema                    | estado |
      | otro sistema         | windows-terminal-platform   | 409    |
      | instalación ausente  | windows-terminal-missing    | 404    |
      | fallo de inicio      | windows-terminal-launch     | 500    |

  Esquema del escenario: No lanzar si la solicitud no está autorizada o altera el contrato
    Dado un monitor en Windows con el proyecto activo "C:\\Proyectos\\Uno con espacios"
    Cuando solicito Windows Terminal con "<entrada>"
    Entonces obtengo el problema de Windows Terminal "<problema>" con estado <estado>
    Y no se ha invocado el lanzador de Windows Terminal

    Ejemplos:
      | entrada              | problema                    | estado |
      | sin token            | windows-terminal-forbidden  | 403    |
      | otro origen          | windows-terminal-forbidden  | 403    |
      | directorio adicional | windows-terminal-request    | 400    |
      | comando adicional    | windows-terminal-request    | 400    |
