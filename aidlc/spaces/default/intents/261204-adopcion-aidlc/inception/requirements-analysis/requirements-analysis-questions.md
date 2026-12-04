# Requirements Analysis — Preguntas

El pedido es "adopción de AI-DLC" y todavía no define el objetivo. Estas preguntas fijan qué significa la adopción para este repositorio. Responde cada una en su `[Answer]:` (una o varias letras según corresponda).

## Q1. [Product] ¿Qué quieres lograr con la adopción de AI-DLC?

No está definido el resultado que buscas. ¿Cuál es el objetivo?
A. Adoptar AI-DLC como flujo de desarrollo oficial del equipo para este repositorio (funcionalidades nuevas y correcciones).
B. Hacer un piloto controlado de AI-DLC en un trabajo concreto antes de comprometerlo.
C. Usar AI-DLC solo para mejorar el propio visor (producto), sin cambiar el proceso del equipo.
D. Documentar y afianzar el proceso actual sin cambiar cómo se desarrolla.
X. Other (please specify)

[Answer]:A

## Q2. [Product] ¿Qué partes del ciclo adoptas?

AI-DLC tiene fases (ideación, inception, construcción, operación). ¿Qué alcance aplica a tu trabajo?
A. El ciclo completo (todas las fases) para todo el trabajo.
B. Solo inception + construcción para funcionalidades.
C. Solo un trabajo piloto acotado, con las etapas que hagan falta.
X. Other (please specify)

[Answer]:B

## Q3. [Product] ¿Cómo se medirá que la adopción funcionó?

Necesitamos un criterio verificable de éxito. ¿Cuál eliges?
A. Al menos una funcionalidad entregada de extremo a extremo con el flujo y sus aprobaciones registradas.
B. Las prácticas del equipo y los documentos base (team.md, requisitos, diseño) creados y usados en un cambio real.
C. Una mejora medible frente al flujo actual (tiempo, retrabajo o defectos).
X. Other (please specify)

[Answer]:C

## Q4. [Delivery] ¿Con qué trabajo se estrena el flujo?

¿Sobre qué trabajo aplicas AI-DLC por primera vez en este repositorio?
A. Una funcionalidad nueva del visor.
B. Una mejora o corrección existente del visor (cambio brownfield).
C. Solo documentación o proceso, sin cambiar código todavía.
X. Other (please specify)

[Answer]:B

## Q5. [Quality] ¿Qué gates de calidad quieres obligatorios?

El equipo afirmó piso de 80% de cobertura, pruebas BDD+TDD y ESLint+Prettier. ¿Qué exiges antes de integrar cada cambio adoptado?
A. Todos los gates por etapa de AI-DLC más suite verde (pruebas, lint y formato) antes de integrar.
B. Gates de etapa más ligeros; solo lint/formato y pruebas mínimas.
X. Other (please specify)

[Answer]:B

## Q6. [Operations] ¿Qué herramientas forman parte de la adopción?

¿Con qué infraestructura quieres arrancar la adopción?
A. Solo el flujo AI-DLC y lo que ya usa el proyecto (npm/Node), con este visor como consola.
B. Añadir CI (lint + pruebas con piso 80% + runner BDD) como parte del flujo.
C. Integrar el visor (MCP/terminal) en el día a día del flujo.
X. Other (please specify)

[Answer]:B,C

## Q7. [Quality] Aclaración: gates ligeros frente al piso de 80%

Tu respuesta Q5 = B pide "gates de etapa más ligeros; solo lint/formato y pruebas mínimas", pero la práctica afirmada del equipo exige un piso de 80% de cobertura de líneas en CI antes de integrar, y Q6 = B añade ese CI. Hay contradicción: ¿qué gobierna?

A. Mantener el piso de 80% en CI: Q5 se refiere a gates de etapa más ligeros, pero lint/formato y la cobertura de 80% siguen obligatorios.
B. Reducir la exigencia: sin piso numérico, solo lint/formato y pruebas mínimas (esto modifica la práctica afirmada del equipo).
C. Aplicar el piso de 80% solo a código nuevo; los cambios pequeños llevan pruebas mínimas.
X. Other (please specify)

[Answer]:C

## Q8. [Product] Métrica de éxito y línea base

Tu respuesta Q3 = C pide "una mejora medible frente al flujo actual", pero no dice qué se mide ni contra qué base. ¿Qué métrica fijamos como criterio de éxito de la adopción?

A. Tiempo de entrega (lead time) por cambio, comparado con el flujo actual.
B. Tasa de retrabajo (cambios que vuelven por defectos).
C. Número de defectos que se escapan a producción.
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
