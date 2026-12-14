# Monitoring Design — u8-ci-quality

> Unit `u8-ci-quality` (packaging). Fuentes: `security-design.md`, `infrastructure-specification.md`.

- **Señal**: estado del workflow de GitHub Actions (verde/rojo) por PR y push a `main`.
- **Fallo de gate**: el step correspondiente (cobertura servidor, cobertura Angular, lint, formato, BDD, build) marca el PR como bloqueado.
- **Sin APM ni métricas**: herramienta local; el CI es el único observador de calidad.
