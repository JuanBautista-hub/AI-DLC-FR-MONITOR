# language: es
@pre-construction
Característica: Recordatorios opcionales de Pre-Construction
  Como desarrollador/operador de AI-DLC
  Quiero que el visor recuerde los recordatorios opcionales antes de Construction sin bloquear el avance
  Para decidir si genero el diseño lógico de la base de datos y los mockups refinados

  Antecedentes:
    Dado el dominio de recordatorios de Pre-Construction

  Escenario: Valores por defecto y fusión de campo a campo de configuración inválida (FR1.3 · BR1.1)
    Cuando normalizo una configuración ausente
    Entonces la configuración tiene scope "project"
    Y database está habilitado con estado "pending", artefacto "database-schema.md" y formato "mermaid-er"
    Y uiMockups está habilitado con estado "pending", artefacto "ui-mockups.md", herramienta "penpot" y externalUrl vacío
    Cuando normalizo una configuración con el campo database.format inválido y uiMockups.tool "excalidraw"
    Entonces database conserva su formato por defecto "mermaid-er" y su enabled "false" válido
    Y uiMockups conserva la herramienta válida "excalidraw"

  Escenario: Banner «Opcional / Sugerido» con las tres acciones (FR2.2 · FR2.3 · BR3.5)
    Dado un intent en estado "construction"
    Y una configuración por defecto sin artefactos
    Cuando evalúo la transición a Construction
    Entonces el banner está visible con la etiqueta "Opcional / Sugerido"
    Y el banner ofrece las acciones "Copiar prompt para la IA", "Continuar a Construction" y "No volver a recordar en este intent"
    Y el banner agrupa los recordatorios "database" y "uiMockups"

  Escenario: Copiar prompt mantiene pending (FR3.1 · BR3.2)
    Dado una configuración por defecto sin artefactos
    Cuando copio el prompt del recordatorio "database"
    Entonces el prompt copiado es el prompt exacto de database
    Y el recordatorio "database" conserva status "pending"

  Escenario: Continuar a Construction marca skipped sin bloquear (FR2.4 · FR3.2 · BR2.3 · BR3.3)
    Dado una configuración por defecto sin artefactos
    Y los recordatorios aplicables al intent "261217-demo"
    Cuando pulso "Continuar a Construction"
    Entonces el recordatorio "database" queda con status "skipped"
    Y el recordatorio "uiMockups" queda con status "skipped"
    Y el banner deja de estar visible

  Escenario: No volver a recordar pide confirmación y pone enabled false (FR3.3 · BR2.4 · BR3.4)
    Dado una configuración por defecto sin artefactos
    Cuando pulso "No volver a recordar en este intent" para "database" y confirmo
    Entonces la confirmación indica que desactiva los recordatorios para todo el proyecto
    Y el recordatorio "database" queda con enabled false y conserva status "pending"
    Y el recordatorio "uiMockups" sigue aplicable en el banner

  Escenario: pending → drafted → approved y no vuelve atrás si desaparece el artefacto (FR4.4 · BR2.1 · BR2.2 · BR2.5)
    Dado una configuración por defecto sin artefactos
    Cuando aparece el artefacto "database-schema.md" del intent seleccionado
    Entonces el recordatorio "database" pasa a status "drafted"
    Cuando apruebo el recordatorio "database"
    Entonces el recordatorio "database" pasa a status "approved"
    Cuando desaparece el artefacto "database-schema.md" del intent seleccionado
    Entonces el recordatorio "database" permanece en status "approved"

  Escenario: Drafted vuelve a pending solo si desaparece el artefacto (FR4.4 · BR2.2)
    Dado una configuración por defecto con artefacto "ui-mockups.md" presente
    Cuando evalúo la transición de artefactos del intent seleccionado
    Entonces el recordatorio "uiMockups" pasa a status "drafted"
    Cuando desaparece el artefacto "ui-mockups.md" del intent seleccionado
    Entonces el recordatorio "uiMockups" vuelve a status "pending"

  Escenario: «No aplica» para approved sin artefacto o enabled false/skipped (FR4.5 · BR2.6)
    Dado una configuración con database "approved" sin artefacto y uiMockups "skipped"
    Cuando calculo la aplicabilidad para el intent "261217-demo"
    Entonces database no aplica y uiMockups no aplica
    Cuando habilito un recordatorio "pending" sin artefacto
    Entonces el recordatorio "database" sin artefacto sí aplica

  Escenario: Timeline del banner por cambio de estado del intent (FR2.1 · FR2.5 · BR2.7 · BR3.5)
    Dado una configuración por defecto sin artefactos
    Cuando el intent está en estado "inception"
    Entonces el banner no está visible
    Cuando el intent cambia a estado "construction"
    Entonces el banner está visible
    Cuando todos los recordatorios quedan "skipped"
    Entonces el banner no está visible

  Escenario: Servicio y banner reales muestran un único banner «Opcional / Sugerido» con ambos recordatorios (FR2.1 · FR2.2 · FR2.3 · BR3.5)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con la configuración por defecto
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Entonces el servicio mantiene el banner visible con la etiqueta "Opcional / Sugerido"
    Y el banner real agrupa los recordatorios "database" y "uiMockups"
    Y el banner real ofrece las acciones "Copiar prompt para la IA", "Continuar a Construction" y "No volver a recordar en este intent"

  Escenario: El servicio real detecta la transición a Construction con el SSE existente del visor (FR2.1 · FR2.2)
    Dado el flujo real del banner para el intent "261217-demo" en estado "inception" con la configuración por defecto
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Entonces el servicio mantiene el banner oculto
    Cuando el estado del visor anuncia un cambio y el intent pasa a estado "construction"
    Entonces el servicio mantiene el banner visible

  Escenario: Copiar prompt desde el banner real copia por herramienta (incluido Excalidraw) y mantiene pending (FR3.1 · FR3.4 · BR3.2)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con la herramienta de mockups "excalidraw"
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Y pulso en el banner real "Copiar prompt para la IA" para "database"
    Y pulso en el banner real "Copiar prompt para la IA" para "uiMockups"
    Entonces el portapapeles contiene el prompt exacto de "database"
    Y el portapapeles contiene el prompt exacto de uiMockups con la herramienta "excalidraw"
    Y el servicio mantiene el recordatorio "database" con status "pending"
    Y el servicio mantiene el recordatorio "uiMockups" con status "pending"
    Y el banner real muestra la confirmación de copiado de "uiMockups"

  Esquema del escenario: Prompts exactos por herramienta en el servicio real (FR3.4)
    Dado el flujo real del banner para el intent "261217-demo" en estado "inception" con la herramienta de mockups "<herramienta>"
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Entonces el prompt de uiMockups del servicio es exactamente "<prompt>"

    Ejemplos:
      | herramienta    | prompt                                                                                                                                                                                      |
      | penpot         | (Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en penpot. |
      | figma          | (Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en figma.  |
      | html-prototype | (Opcional) Antes de pasar al código definitivo, genera un prototipo navegable (HTML/CSS) con las pantallas principales y sus estados.                                                        |
      | excalidraw     | (Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en Excalidraw. |

  Escenario: «Continuar a Construction» desde el banner real marca skipped sin bloquear (FR2.4 · FR3.2 · BR3.3)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con la configuración por defecto
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Y pulso en el banner real "Continuar a Construction"
    Entonces la acción "continuar" se envió a la API con el intent "261217-demo"
    Y el servicio deja el recordatorio "database" con status "skipped"
    Y el servicio deja el recordatorio "uiMockups" con status "skipped"
    Y el servicio mantiene el banner oculto

  Escenario: «No volver a recordar en este intent» pide confirmación de proyecto y desactiva al confirmar (FR3.3 · BR2.4 · BR3.4)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con la configuración por defecto
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Y pulso en el banner real "No volver a recordar en este intent" para "database"
    Entonces el banner real pide confirmación para "database" sin llamar a la API
    Y la confirmación del banner indica que desactiva los recordatorios para todo el proyecto
    Cuando confirmo la desactivación en el banner real
    Entonces la acción "disable" se envió a la API para "database" con el intent "261217-demo"
    Y el servicio mantiene el recordatorio "database" con enabled false y status "pending"
    Y el servicio mantiene el banner visible

  Escenario: Cancelar la desactivación en el banner real no llama a la API ni cambia el estado (FR3.3 · BR3.4)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con la configuración por defecto
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Y pulso en el banner real "No volver a recordar en este intent" para "uiMockups"
    Y cancelo la desactivación en el banner real
    Entonces no se envió ninguna acción de escritura a la API
    Y el servicio mantiene el recordatorio "uiMockups" con enabled true y status "pending"

  Escenario: Transición limpia sin avisos cuando no hay recordatorios aplicables pending (FR2.5 · BR2.7)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con todos los recordatorios "skipped"
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Entonces el servicio mantiene el banner oculto
    Y el banner real no agrupa ningún recordatorio

  Escenario: Cambiar de intent recalcula la aplicabilidad sin modificar el estado persistido (FR4.4 · FR4.5 · BR2.6)
    Dado el flujo real del banner con database "approved" y uiMockups "skipped", artefacto de database presente en "261217-demo" y ausente en "261217-otro", ambos intents en estado "construction"
    Cuando cargo el intent seleccionado "261217-demo" en el servicio de recordatorios
    Entonces la aplicabilidad del servicio para "database" es "applies"
    Cuando cargo el intent seleccionado "261217-otro" en el servicio de recordatorios
    Entonces el servicio mantiene el intent seleccionado "261217-otro"
    Y la aplicabilidad del servicio para "database" es "not-applicable"
    Y la configuración persistida conserva database "approved" y uiMockups "skipped"
    Y no se envió ninguna acción de escritura a la API

  Escenario: Error de la API no intrusivo con reintentar conserva el último estado válido (W8 · NFR1 · NFR4)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con la configuración por defecto
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Y la siguiente lectura de recordatorios falla con un problema RFC 9457 "500"
    Y recargo el intent seleccionado en el servicio de recordatorios
    Entonces el servicio expone el error RFC 9457 con status 500 y detalle "Fallo simulado del almacén."
    Y el servicio conserva el recordatorio "database" con status "pending"
    Y el banner real tiene el error no intrusivo visible
    Cuando pulso "Reintentar" en el banner real
    Entonces el servicio limpia el error y mantiene el banner visible

  Escenario: El stream C2 usa fetch autenticado y actualiza el estado del banner (C2 · NFR3)
    Dado el flujo real del banner para el intent "261217-demo" en estado "construction" con la configuración por defecto
    Cuando cargo el intent seleccionado en el servicio de recordatorios
    Entonces C2 usa fetch con el token del visor para el intent "261217-demo"
    Cuando C2 recibe un snapshot con ambos recordatorios "skipped"
    Entonces el servicio mantiene el banner oculto
