# Infrastructure Specification — u8-ci-quality

> Unit `u8-ci-quality` (packaging). Fuentes: `security-design.md`, `performance-design.md`, `logical-components.md`, `functional-spec.md`, `components.md`, `contract-summary.md`, `team.md ## Deployment`.

## Infraestructura

- **Sin infraestructura cloud**. La Unit modifica únicamente el pipeline CI (`.github/workflows/ci.yml`, Node 22) y la configuración de calidad del repo.
- **Calidad en CI, sin despliegue**: no hay staging/producción, contenedores ni entornos.
- **Runner**: `ubuntu-latest` de GitHub Actions.

## Cambios de configuración

| Archivo | Cambio |
|---------|--------|
| `.github/workflows/ci.yml` | Añadir `test:server:coverage`, `lint`, `format:check`, umbral Angular; `permissions: contents: read`. |
| `karma.conf.js` (nuevo) | `coverageReporter.check` con piso 80 % de líneas. |
| `angular.json` | Apuntar el builder Karma a `karma.conf.js` (`karmaConfig`). |
| `eslint.config.js` | Añadir bloque `src/**/*.ts` (Angular). |
| `package.json` | Script `lint` cubre `src/**`; `format:check` usa glob (`format:check:all`). |

## Coste

- Cero coste de nube (GitHub Actions dentro del plan del repo, sin despliegue).
