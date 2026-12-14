# Security Design — u8-ci-quality

> Unit `u8-ci-quality` (packaging). Fuentes: `security-requirements.md`, `performance-requirements.md`, `tech-stack-decisions.md`, `contract-summary.md`, `functional-spec.md`, `requirements.md` (FR6.1).

## Pipeline seguro

- **Permisos mínimos**: `permissions: contents: read` a nivel de workflow.
- **Dependencias reproducibles**: `npm ci` con `package-lock.json`.
- **Sin secretos**: el workflow no necesita tokens de escritura ni publica artefactos; no se imprimen `.env` ni claves.
- **Sin despliegue**: solo checks de calidad (test, cobertura, lint, formato, build).

## Gates de calidad

- **NFR4.1** — cobertura y lint/formato verificados en CI (Angular y servidor) antes de integrar a `main`.
- Cobertura servidor: `npm run test:server:coverage` (piso 80 %).
- Cobertura Angular: `ng test --code-coverage` con umbral 80 %.
- Lint: `npm run lint` extendido a `src/**` (ESLint).
- Formato: `npm run format:check` con glob (`src/app/**`, `server/**`, `features/**`).
- BDD: `npm run test:bdd`.
- Build: `npm run build:app`, `npm run build:css`.

## Riesgo

- Ningún secreto ni dato sensible entra al pipeline. El único riesgo es dejar el CI en rojo por formato/lint; se resuelve formateando el árbol y extendiendo ESLint antes de activar el gate.
