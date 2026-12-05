# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- **Integration branch**: main
- Trabajamos con GitHub Flow: cada cambio nace en una rama de feature y se
  integra a `main` mediante un pull request.
- `main` es la única rama de larga vida; no mantenemos `develop` ni ramas de
  release.
- Los commits siguen Conventional Commits en español, por ejemplo
  `feat(ui): ...`, `feat(ia): ...`, `feat(agent): ...`.
- Ningún PR se integra sin pasar los gates de calidad de `## Testing Posture` y
  el lint/formato de `## Code Style`.

## Walking Skeleton

- Sí: para cada funcionalidad nueva construimos primero un walking skeleton —un
  slice mínimo de extremo a extremo— antes de añadir el resto de la
  funcionalidad.
- El slice debe conectar las piezas reales del sistema (por ejemplo, UI → ruta
  HTTP → módulo de dominio → disco) y ejecutarse de verdad; no vale un mock ni
  una maqueta.
- Una vez que el slice funciona de punta a punta, completamos la funcionalidad y
  añadimos sus pruebas.

## Testing Posture

- **Methodology**: custom
- **Ordering**: Primero escribimos los escenarios BDD (Given/When/Then) antes de implementar y, para cada unidad, escribimos la prueba unitaria antes del código (TDD).
- **Methodology evidence**: la persona afirmó un enfoque mixto (Q3 = C,B):
  escenarios BDD antes de implementar y pruebas unitarias TDD; por eso la
  metodología es `custom` y no una cadencia única.
- **Cobertura**: piso obligatorio de 80 % de cobertura de líneas, verificado en
  CI antes de integrar un cambio a `main`.
- **Alcance**: el piso aplica a todo cambio que se integre a `main`; la
  `Test Strategy` del workflow sigue aportando el volumen y los tipos de prueba,
  y este piso explícito se suma a ella.
- **Herramientas**: pendientes de concretar al configurar CI; `node:test`
  (nativo en Node >= 18) es la opción base para pruebas unitarias y el runner
  BDD se elegirá junto con el pipeline.

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- **Modelo actual**: solo local, en la máquina de desarrollo; se ejecuta con
  `npm start` y escucha en `127.0.0.1:5600`.
- No hay CI/CD, contenedores ni entornos de staging/producción, y no los
  introducimos por ahora.
- El único build es la compilación de Tailwind (`npm run build:css`, también en
  `prestart`).
- Si más adelante se decide distribuir o alojar la herramienta, se revisará esta
  sección y se definirán pipeline, entornos, smoke tests y rollback.

## Code Style

- **Herramientas**: ESLint + Prettier imponen las convenciones; se ejecutan
  antes de integrar y en CI.
- **Módulos**: CommonJS (`require`/`module.exports`) con `'use strict'` en todos
  los archivos de `server/`.
- **Formato**: comillas simples, punto y coma al final de sentencia e
  indentación de 2 espacios.
- **Nombres**: `camelCase` para variables y funciones; `kebab-case`/`snake_case`
  para archivos y rutas; constantes de configuración centralizadas en
  `server/config.js`.
- **Idioma**: comentarios, mensajes de error y textos de UI en español;
  identificadores y claves en inglés o semi-inglés.
- **Errores HTTP**: cuerpo `{ error: string }` con códigos 400/403/404/409/500.
- **UI**: JavaScript clásico sin framework ni bundler; renderizado imperativo
  con la fábrica de elementos `h(tag, attrs, ...kids)`.
- **Commits**: Conventional Commits en español, por ejemplo `feat(ui): ...`.
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
- usar Angular con componentes para el frontend del visor (learned 2026-12-05) <!-- cid:261204-adopcion-aidlc:refined-mockups:763a00f6a304953f911a53a201e57c2e2f593b3028012eaa9165ebc06e93e605 -->
- usar RFC 9457 (application/problem+json) para las respuestas de error de la API (learned 2026-12-05) <!-- cid:261204-adopcion-aidlc:contract-design:474a3c706037e12a34621568e79bcba9ce7ada0e180e1b790a502b308c5c4937 -->
