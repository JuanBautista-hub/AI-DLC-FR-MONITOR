# Practices Discovery — Questions

## Q1. [Equipo] ¿Qué debe quedar como forma de trabajo del equipo en ramas y commits?

Baseline actual en `team.md`: `main` es la rama de integración con cambios por pull request (GitHub Flow) y commits con Conventional Commits en español. La evidencia muestra una rama `feat/visor-aprobaciones-y-actividad` pendiente de PR y algunos commits recientes sin prefijo convencional.

- A. Mantener el baseline: `main` como rama de integración, cambios por PR (GitHub Flow) y Conventional Commits en español de aquí en adelante (el historial antiguo no se reescribe).
- B. Mantener `main` y PR, pero no exigir una convención de mensajes de commit.
- C. Cambiar la rama de integración o la forma de integrar (especificar en X).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Mantener el baseline: main como rama de integración, cambios por PR con GitHub Flow y Conventional Commits en español de aquí en adelante, sin reescribir el historial antiguo).

## Q2. [Equipo] ¿Mantenemos construir primero un slice mínimo de extremo a extremo (walking skeleton)?

Un walking skeleton es una versión mínima que recorre todo el sistema (UI → ruta HTTP → módulo de dominio → disco) y se ejecuta de verdad antes de añadir el resto de la funcionalidad.

- A. Sí, mantener: primero un walking skeleton de extremo a extremo y luego el resto de la funcionalidad y sus pruebas.
- B. No se requiere walking skeleton para este equipo.
- C. Solo para algunas funcionalidades (indicar en X).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Sí, mantener el walking skeleton de extremo a extremo antes de añadir el resto de la funcionalidad y sus pruebas).

## Q3. [Equipo] ¿Cuál es la postura de pruebas del equipo (metodología, order, cobertura, CI y Playwright)?

Baseline actual: metodología `custom` (escenarios BDD dados/cuando/entonces antes de implementar y prueba unitaria TDD por unidad), piso de 80 % de líneas en Angular y servidor verificado en CI, lint/formato con ESLint + Prettier. La evidencia muestra que la rama de trabajo ya ejecuta lint, `format:check:all`, umbral de cobertura Angular del 80 % y `test:server:coverage`, pero `main` conserva el workflow anterior. Queda abierto si Playwright E2E entra como nivel permanente.

- A. Mantener el baseline y añadir Playwright E2E base como cuarto nivel permanente de pruebas del equipo.
- B. Mantener el baseline sin Playwright como nivel permanente (Playwright solo para este intent).
- C. Ajustar metodología, cobertura, herramientas o CI (indicar en X).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Mantener el baseline de BDD/TDD, 80 % de cobertura y ESLint/Prettier, y añadir Playwright E2E base como cuarto nivel permanente de pruebas del equipo).

## Q4. [Equipo] ¿Confirmamos el modelo de despliegue y entornos del equipo?

Baseline actual: solo local en la máquina de desarrollo con `npm start` (127.0.0.1:5600, `PORT` configurable); sin CI/CD de despliegue, contenedores, staging ni producción; el workflow de CI es solo de calidad.

- A. Mantener: solo local, sin despliegue, contenedores ni entornos; CI solo de calidad.
- B. Cambiar el modelo de despliegue o entornos (indicar en X).
- C. No definido todavía.
- X. Other (please specify)

[Answer]: A (Mantener: solo local en la máquina de desarrollo con npm start, sin despliegue, contenedores ni entornos; CI solo de calidad).

## Q5. [Equipo] ¿Qué debe quedar como estilo de código del equipo, dado el desacuerdo entre baseline y evidencia?

Baseline actual: `server/` en CommonJS con `'use strict'`, `tsconfig.json` con `strict: true`, ESLint + Prettier, comillas simples, punto y coma, 2 espacios, textos en español y errores HTTP RFC 9457. La evidencia muestra archivos `.ts` híbridos (`import`/`export` + `require`/`module.exports`) en `server/` y `strict: false` en la configuración actual.

- A. Mantener el baseline como objetivo (CommonJS con `'use strict'` y `strict: true`); el código actual que no cumpla se corrige al tocar esos archivos.
- B. Actualizar el baseline a la realidad actual (`.ts` híbridos en `server/` y `strict: false`).
- C. Describir la convención sin imponer CommonJS ni `strict` (dejar flexibilidad; especificar en X).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Mantener el baseline como objetivo —CommonJS con 'use strict' y strict: true— corrigiendo de forma gradual al tocar esos archivos).

## Q6. [Equipo] ¿Alguna restricción del alcance debe promoverse a regla dura permanente (ALWAYS/NEVER)?

`discovered-rules.md` consolida las cuatro reglas `ALWAYS` ya afirmadas en `project.md` (piso 80 %, lint/formato, Angular, RFC 9457) y `Forbidden` queda vacío. Las exclusiones de alcance de este intent (sin multi-sesión PTY, sin migración completa de `public/`, sin nuevos despliegues/CI/contenedores) están en `scope-document.md`.

- A. Mantener solo esas cuatro reglas `ALWAYS` y `Forbidden: None.`; no añadir reglas nuevas.
- B. Añadir reglas duras nuevas (indicar en X).
- C. Quitar alguna regla existente (indicar en X).
- D. No definido todavía.
- X. Other (please specify)

[Answer]: A (Mantener solo esas cuatro reglas ALWAYS y Forbidden: None., dejando las exclusiones de alcance de este intent en scope-document.md y no como reglas duras permanentes).

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
