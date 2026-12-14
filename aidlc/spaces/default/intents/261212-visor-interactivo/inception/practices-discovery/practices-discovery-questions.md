# Practices Discovery — Preguntas de Entrevista

## Q1. [Equipo] ¿Confirmas las cinco prácticas del baseline actual?

Las cinco: dominio (main + PR), walking skeleton (slice end-to-end primero), testing (BDD antes + TDD por unidad, 80 % de líneas), deployment (solo local, CI de calidad sin despliegue) y code style (ESLint+Prettier, CommonJS, RFC 9457, Angular con componentes).

A. Sí, tal cual el baseline.
B. Con ajustes (especifícalos).
X. Other (please specify)

[Answer]:A

## Q2. [Calidad] El CI actual no hace cumplir el piso de 80 % para Angular ni corre lint/formato. ¿Qué hacemos?

A. Mantener el piso de 80 % y lint/formato como reglas obligatorias y corregir el CI para que los ejecute.
B. Ajustar o relajar el piso para este proyecto (especifícalo).
C. Not applicable
X. Other (please specify)

[Answer]:B

## Q3. [Arquitectura] ¿Angular con componentes es la dirección del frontend del visor, y la UI vanilla (`public/`) es legado?

A. Sí: Angular es la UI principal; la vanilla (`public/`) es legado.
B. No (especifícalo).
X. Other (please specify)

[Answer]:A

## Q4. [Calidad] Elegiste ajustar/relajar el piso de cobertura. ¿Cómo exactamente?

A. Mantener el piso de 80 % y corregir el CI para que lo verifique (Angular + server) y corra lint/formato.
B. Bajar el piso a un valor concreto para este proyecto (indícalo, p. ej. 60 %).
C. No exigir un piso numérico ahora; dejar la cobertura como objetivo y el CI de calidad mínimo.
D. Not yet defined
X. Other (please specify)

[Answer]:A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Q1: se confirman las cinco prácticas del baseline (dominio, walking skeleton, testing, deployment, code style).
- Q2 + Q4: se mantiene el piso de 80 % de cobertura y se corrige el CI para que lo verifique (Angular + server) y ejecute lint/formato.
- Q3: Angular con componentes es la UI principal; la UI vanilla (`public/`) es legado.

- Looks correct
- Request changes

[Answer]: Looks correct
