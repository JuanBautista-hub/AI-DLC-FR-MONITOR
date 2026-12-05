# Tech Stack Decisions — U1 (u1-skeleton-intents)

Decisiones de tecnología para la unidad de Intents. Derivan de NFR5 (mantenibilidad), NFR1 (cobertura) y NFR3 (calidad de integración) de `requirements.md`.

## NFR5.1 — Frontend

- **Angular standalone** con componentes (decisión del equipo, Q7 = 3).
- **Tailwind CSS** para estilos (tokens existentes).
- **Angular CDK** para accesibilidad/overlay.
- **TypeScript** (Angular por defecto).

## NFR5.2 — Pruebas

- **BDD**: Cucumber.js + Gherkin, ejecutados vía scripts npm y en CI.
- **Unitarias**: `node:test` (runner actual del backend; se mantiene para el frontend/UI donde aplique).

## NFR1.1 — Cobertura

- Piso de **80% de líneas para código nuevo** de la unidad, verificado en CI antes de integrar (practica del equipo).

## NFR3.1 — Calidad de integración

- **ESLint + Prettier** y la suite verde antes de integrar.
- Sin errores de tipos (`tsc`) ni de lint.

## Notas

- El backend se mantiene en Node.js/CommonJS; el build Angular se sirve desde el backend (deployable único).
