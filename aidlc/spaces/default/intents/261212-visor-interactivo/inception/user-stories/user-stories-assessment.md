# User Stories Assessment

## Decision

**Execute**.

## Rationale

Aunque el visor es una herramienta interna para un único desarrollador, tiene una superficie de UI amplia y la postura de pruebas del equipo es BDD (escenarios Given/When/Then antes de implementar). Convertir las FR/NFR en historias con criterios de aceptación BDD da el vehículo natural para esas pruebas y trazabilidad hacia los requisitos.

## Factors considered

- Tipo de proyecto: herramienta de desarrollador, brownfield, un solo usuario local.
- Superficie: UI con seis áreas funcionales (FR1–FR6).
- Complejidad: lógica de UI, diff, acciones de IA y edición.
- Equipo: un desarrollador; sin coordinación entre equipos ni múltiples personas.

## Key areas where stories add value

- Criterios de aceptación Given/When/Then para el esquema/filtros y las vistas (FR1–FR2).
- Verificabilidad de las acciones contextuales y del panel (FR3–FR4).
- Trazabilidad requisito → historia → prueba para la cobertura BDD y el piso del 80 %.

## Alternative coverage

N/A (se ejecuta); los requisitos por sí solos ya son testables, pero las historias alinean mejor con BDD.
