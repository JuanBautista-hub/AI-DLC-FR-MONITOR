# language: es
@design-view
Característica: Vista de Diseño (Pre-Construction)
  Como desarrollador/operador de AI-DLC
  Quiero revisar los artefactos de diseño y los recordatorios opcionales en la vista Diseño
  Para validar la base de datos y los mockups antes de Construction

  Antecedentes:
    Dado la vista de Diseño con el servicio de recordatorios configurado

  Escenario: Base de datos renderiza un erDiagram como SVG con zoom y pan (FR4.1 · NFR2)
    Dado el artefacto "database-schema.md" con un bloque mermaid "erDiagram" válido
    Y el vendor Mermaid renderiza un SVG
    Cuando la vista renderiza la sección de base de datos
    Entonces el renderer queda en estado "svg"
    Y el SVG contiene "<svg"
    Y el renderer permite acercar, alejar y restablecer con límites
    Y el renderer permite desplazar el diagrama con teclado

  Escenario: Un bloque mermaid que no es erDiagram muestra el código fuente como fallback (FR4.1)
    Dado el artefacto "database-schema.md" con un bloque mermaid "graph TD"
    Cuando la vista extrae y renderiza los bloques mermaid
    Entonces el renderer queda en estado "fallback"
    Y el renderer muestra el código fuente original

  Escenario: Un bloque erDiagram inválido muestra el código fuente sin romper la vista (FR4.1 · NFR1)
    Dado el artefacto "database-schema.md" con un bloque mermaid "erDiagram" inválido
    Y el vendor Mermaid falla al renderizar
    Cuando la vista extrae y renderiza los bloques mermaid
    Entonces el renderer queda en estado "fallback"
    Y la sección "Base de datos" sigue disponible

  Escenario: Mockups muestra el contenido y un enlace externo válido con noopener noreferrer (FR4.2 · NFR3)
    Dado el artefacto "ui-mockups.md" con contenido "Pantallas principales"
    Y la configuración con externalUrl "https://ejemplo.test/mockups"
    Cuando la vista calcula la sección de mockups
    Entonces la sección "Mockups" muestra el contenido "Pantallas principales"
    Y el enlace externo apunta a "https://ejemplo.test/mockups"
    Y el enlace externo se abre en "_blank" con rel "noopener noreferrer"

  Esquema del escenario: Un externalUrl no permitido no se renderiza como enlace (FR4.2 · NFR3)
    Dado el artefacto "ui-mockups.md" con contenido "Pantallas principales"
    Y la configuración con externalUrl "<url>"
    Cuando la vista calcula la sección de mockups
    Entonces no hay enlace externo
    Y el contenido de mockups sigue visible

    Ejemplos:
      | url                  |
      |                      |
      | javascript:alert(1)  |
      | texto inválido       |

  Escenario: Estados vacíos por sección (FR4.3)
    Dado el servicio sin artefactos de diseño
    Cuando la vista calcula las secciones
    Entonces la sección "Base de datos" está "empty"
    Y la sección "Mockups" está "empty"
    Y no hay enlace externo configurado

  Escenario: Etiqueta «No aplica» según la aplicabilidad del intent (FR4.5)
    Dado el artefacto "database-schema.md" con contenido y aplicabilidad "not-applicable" para "database"
    Y el artefacto "ui-mockups.md" con contenido y aplicabilidad "applies" para "uiMockups"
    Cuando la vista calcula las secciones
    Entonces la sección "Base de datos" está "not-applicable"
    Y la etiqueta "No aplica" está disponible para "database"
    Y la sección "Mockups" está "ready"

  Escenario: Marcar como aprobado pasa drafted a approved (FR4.4)
    Dado el artefacto "database-schema.md" con contenido y status "drafted"
    Cuando pulso "Marcar como aprobado" en "database"
    Entonces se llamó a approveReminder con "database"
    Y el recordatorio "database" queda en estado "approved"

  Escenario: Aprobar en pending o skipped devuelve 409 sin cambiar el estado (FR4.4 · NFR4)
    Dado el artefacto "database-schema.md" con contenido y status "skipped"
    Y approveReminder falla con un problema RFC 9457 "409"
    Cuando pulso "Marcar como aprobado" en "database"
    Entonces la vista expone el error no intrusivo con status 409
    Y el recordatorio "database" conserva estado "skipped"

  Escenario: Cambiar de intent actualiza la vista sin modificar el estado persistido (FR4.4 · FR4.5 · NFR3)
    Dado el artefacto "database-schema.md" con contenido para el intent "261217-demo"
    Cuando el servicio cambia al intent "261217-otro" con otro contenido de base de datos
    Entonces la sección "Base de datos" muestra los bloques del intent "261217-otro"
    Y no se llamó a approveReminder
    Y la configuración persistida conserva su estado

  Escenario: El fallo de una sección no rompe la otra (FR4.3 · NFR1)
    Dado el artefacto "database-schema.md" con un bloque mermaid "erDiagram" inválido
    Y el artefacto "ui-mockups.md" con contenido "Pantallas principales"
    Y el vendor Mermaid falla al renderizar
    Cuando la vista extrae y renderiza los bloques mermaid
    Entonces la sección "Base de datos" sigue "ready" con fallback de código fuente
    Y la sección "Mockups" está "ready" y muestra "Pantallas principales"
