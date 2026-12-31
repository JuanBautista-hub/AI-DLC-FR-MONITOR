# language: es
@terminal-launcher-allowlist
Característica: Allowlist de lanzadores permitidos
  Para evitar que se inyecten comandos no autorizados en la sesión PTY
  Como operador local
  Quiero que el backend solo acepte los lanzadores permitidos

  Esquema del escenario: Lanzador permitido aceptado
    Dado que evalúo el comando "<comando>"
    Cuando consulto la decisión de la allowlist
    Entonces la decisión es permitida con el comando "<comando>"

    Ejemplos:
      | comando  |
      | opencode |
      | claude   |
      | kiro-cli |

  Escenario: Comando vacío abre solo el shell y es permitido
    Dado que evalúo el comando vacío
    Cuando consulto la decisión de la allowlist
    Entonces la decisión es permitida con el comando ""

  Escenario: Lanzador ausente se normaliza a comando vacío
    Dado que evalúo un comando ausente
    Cuando consulto la decisión de la allowlist
    Entonces la decisión es permitida con el comando ""

  Esquema del escenario: Lanzador rechazado por mayúsculas o caracteres adicionales
    Dado que evalúo el comando "<comando>"
    Cuando consulto la decisión de la allowlist
    Entonces la decisión es rechazada

    Ejemplos:
      | comando         |
      | OpenCode        |
      | Claude          |
      | claude; algo    |
      | opencode --help |

  Escenario: Lanzador con espacios exteriores es rechazado
    Dado que evalúo el comando " opencode "
    Cuando consulto la decisión de la allowlist
    Entonces la decisión es rechazada

  Escenario: Lanzador de solo espacios es rechazado
    Dado que evalúo el comando "   "
    Cuando consulto la decisión de la allowlist
    Entonces la decisión es rechazada

  Escenario: Valor que no es cadena es rechazado
    Dado que evalúo un comando que no es cadena
    Cuando consulto la decisión de la allowlist
    Entonces la decisión es rechazada
