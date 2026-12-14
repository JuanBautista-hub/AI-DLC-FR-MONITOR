# CI/CD Pipeline — u8-ci-quality

> Unit `u8-ci-quality` (packaging). Fuentes: `security-design.md`, `infrastructure-specification.md`, `requirements.md` (FR6.1), `team.md ## Testing Posture`.

## Pipeline objetivo (`.github/workflows/ci.yml`, Node 22, ubuntu-latest)

```yaml
name: ci
on:
  pull_request:
  push:
    branches: [main]
permissions:
  contents: read
jobs:
  quality:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run test:bdd
      - run: npm run test:server:coverage        # piso 80 % líneas
      - run: npx ng test --watch=false --browsers=ChromeHeadless --code-coverage  # piso Angular 80 % (karma.conf.js)
      - run: npm run lint                        # server/** + src/**
      - run: npm run format:check                # glob (format:check:all)
      - run: npm run build:app
      - run: npm run build:css
```

## Sin despliegue

- No hay paso de deploy; la herramienta es local. El pipeline solo verifica calidad.

## Brechas a cerrar (para Code Generation)

1. `karma.conf.js` con `coverageReporter.check: { global: { lines: 80 } }` y `karmaConfig` en `angular.json`.
2. `eslint.config.js`: bloque para `src/**/*.ts`.
3. `package.json`: `lint` incluye `src/**`; `format:check` usa glob y el árbol se formatea (`format:check:all`).
4. `ci.yml`: añadir pasos de cobertura servidor, lint, formato, umbral Angular y `permissions`.
