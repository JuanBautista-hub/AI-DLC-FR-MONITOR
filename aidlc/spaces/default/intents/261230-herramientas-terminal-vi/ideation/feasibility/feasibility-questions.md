# Feasibility & Constraints — Questions

## Q1. [Arquitectura] ¿Qué restricciones hay para modificar el backend en `/api/agent/start`?

El intent pide una allowlist de lanzadores en `/api/agent/start`; hoy el servicio `agent.ts` acepta cualquier `command` y lo inyecta en el shell.

- A. Se permite modificar `/api/agent/start` y añadir pruebas; la allowlist debe rechazar lanzadores no permitidos con error RFC 9457.
- B. Solo cambios mínimos en el backend, sin tocar el contrato de eventos ni el manejo del PTY.
- C. Sin restricciones conocidas para tocar el backend.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A. Se permite modificar /api/agent/start y añadir pruebas; la allowlist debe rechazar lanzadores no permitidos con error RFC 9457.

## Q2. [Arquitectura] ¿Se pueden añadir dependencias npm nuevas (por ejemplo, Playwright para las pruebas E2E base)?

Hoy Playwright no figura en `package.json` y el intent pide pruebas E2E base con Playwright.

- A. Sí, como `devDependencies`, si las pruebas locales y el CI lo necesitan.
- B. Solo si ya están disponibles en el entorno; no añadir dependencias nuevas.
- C. No añadir dependencias; posponer las pruebas E2E.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A. Sí, como devDependencies, para Playwright y los addons de xterm si se necesitan en local y CI.

## Q3. [Cumplimiento] ¿Existen requisitos regulatorios o de cumplimiento para esta herramienta interna?

Cubre PCI, HIPAA, SOC2, residencia de datos y privacidad.

- A. Ninguno; es una herramienta local de un solo usuario.
- B. Sí (especificar en X el marco y el requisito).
- C. No definido todavía.
- D. No aplica.
- X. Other (please specify)

[Answer]: A. Ninguno; es una herramienta local de un solo usuario.

## Q4. [Producto] ¿Cuál es el límite de tiempo y presupuesto para este trabajo?

Da contexto para la evaluación de viabilidad y el alcance de la primera versión.

- A. Sin plazo ni presupuesto formal; se prioriza calidad y orden.
- B. Plazo corto (días) para tener una primera versión integrada.
- C. Plazo medio (semanas) con etapas intermedias.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A. Sin plazo ni presupuesto formal; se prioriza calidad y orden.

## Q5. [Equipo] ¿Cuál es la capacidad y el perfil disponibles para implementar y mantener esto?

El stack ya está fijado en las prácticas del proyecto (Angular 20 + Node/TypeScript, BDD/TDD, ESLint + Prettier); falta la capacidad real.

- A. Una sola persona (dueño/desarrollador) con perfil full-stack Angular + Node.
- B. Varias personas del equipo.
- C. Faltan habilidades específicas (indicar en X cuáles).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A. Una sola persona —dueño/desarrollador— con perfil full-stack Angular + Node.

## Q6. [Organización] ¿Hay bloqueos organizativos (congelación de cambios, prioridades en competencia, aprobaciones externas)?

Relevante para saber si el trabajo puede avanzar sin dependencias externas.

- A. Ninguno; solo depende del dueño del proyecto.
- B. Sí (especificar en X).
- C. No definido todavía.
- D. No aplica.
- X. Other (please specify)

[Answer]: A. Ninguno; solo depende del dueño del proyecto.

## Q7. [Arquitectura] ¿Qué restricciones de entorno de ejecución hay que respetar (sistema operativo, Node, navegador y APIs como Picture-in-Picture)?

Las mejoras previstas usan el módulo `os`, xterm, SSE y Picture-in-Picture; necesito saber si se debe degradar en navegadores sin ciertas APIs.

- A. Solo local en Windows con Node >= 18; acepto degradación cuando el navegador no soporta una API (p. ej. Picture-in-Picture).
- B. Debe funcionar también en otros sistemas/navegadores además de Windows/Chromium.
- C. No hay restricciones específicas de entorno.
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A. Solo local en Windows con Node >= 18; acepto degradación cuando el navegador no soporta una API como Picture-in-Picture.

## Q8. [Arquitectura] ¿Hay integraciones con sistemas externos además del repositorio y la máquina local?

Incluye servicios en la nube o AWS; las prácticas del proyecto indican un modelo solo local sin despliegue.

- A. Ninguna: solo el repositorio AI-DLC-FR-MONITOR y la máquina local; sin AWS ni servicios cloud.
- B. Sí (especificar en X).
- C. No definido todavía.
- D. No aplica.
- X. Other (please specify)

[Answer]: A. Ninguna: solo el repositorio AI-DLC-FR-MONITOR y la máquina local; sin AWS ni servicios cloud.

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
