# Practices Discovery — Preguntas de entrevista

Las respuestas de abajo establecen cómo trabaja el equipo en este proyecto. Las inferencias del borrador y las evidencias del escaneo no sustituyen tu criterio: confirma o corrige cada área.

## Q1. [Delivery] Flujo de trabajo y rama de integración

El historial muestra una rama `main` lineal con pocos commits y un remoto de GitHub, sin merges ni PRs visibles. ¿Cómo quieres que fluya el trabajo? La rama de integración por defecto es `main`; dime en Other si debe ser otra.

A. Trunk-based: trabajar directamente sobre `main` (ramas de vida corta o ninguna).
B. Ramas de feature que se integran a `main` vía PR (GitHub Flow).
C. Otra estrategia de ramas (descríbela).
X. Other (please specify)

[Answer]:B

## Q2. [Delivery] Walking skeleton

Un walking skeleton es una versión mínima que recorre todo el flujo de punta a punta, construida primero para probar que las piezas conectan antes de meter las funcionalidades reales. ¿Quieres construirlo primero para las funcionalidades nuevas?

A. Sí: construir un slice mínimo de extremo a extremo antes del resto.
B. No: no hacemos la ceremonia del walking skeleton.
X. Other (please specify)

[Answer]:A

## Q3. [Quality] Metodología de pruebas

Hoy no hay pruebas, framework de tests ni CI (0% de cobertura verificable), y la estrategia de pruebas de este flujo es Minimal. ¿Qué metodología quieres de aquí en adelante?

A. Test-after: implementar y luego escribir y ejecutar las pruebas.
B. TDD: escribir la prueba antes del código.
C. BDD: escenarios Given/When/Then antes de implementar.
D. ATDD: pruebas de aceptación antes de implementar.
X. Other (please specify)

[Answer]:C,B

## Q4. [Quality] Piso de cobertura y alcance de pruebas

Actualmente hay 0% de cobertura y no hay CI. ¿Qué nivel de exigencia de pruebas quieres?

A. Minimal: una prueba por requisito y happy-path por componente, manteniendo verde el suite existente; sin piso numérico.
B. Añadir un piso de 80% de cobertura de líneas en CI antes de integrar.
C. Pruebas de regresión puntuales solo para bugs y correcciones.
X. Other (please specify)

[Answer]:B

## Q5. [Operations] Modelo de despliegue y distribución

La herramienta corre en local con `npm start` en `127.0.0.1:5600`; no hay CI/CD, contenedores ni entornos. ¿Cómo la vas a usar y distribuir?

A. Solo local por ahora (máquina de desarrollo).
B. Empaquetar y distribuir (por ejemplo, CLI o paquete npm).
C. Alojar y desplegar en contenedor con CI/CD.
X. Other (please specify)

[Answer]:A

## Q6. [Developer] Formalización del estilo de código

Las convenciones hoy son de facto (CommonJS, comillas simples, punto y coma, 2 espacios, camelCase, archivos kebab) sin ESLint/Prettier/editorconfig. ¿Qué hacemos con el estilo?

A. Mantener las convenciones de facto, documentadas, sin linter.
B. Añadir ESLint + Prettier para imponerlas.
C. Añadir solo una guía de estilo.
X. Other (please specify)

[Answer]:B

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
