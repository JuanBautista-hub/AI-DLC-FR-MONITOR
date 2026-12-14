# CI/CD Pipeline — u1-workspace-skeleton

> Unit `u1-workspace-skeleton` (UI). Fuentes: `team.md ## Testing Posture`/`## Deployment`, `project.md ## Mandated`. Nota: la corrección del workflow vive en U8 (`u8-ci-quality`); este documento describe los gates que U1 debe satisfacer.

## Modelo

- **CI de calidad, sin despliegue**: `.github/workflows/ci.yml` (Node 22) en `pull_request` y push a `main`.
- **Sin deploy automático**; la herramienta es local.

## Gates que U1 debe cumplir

| Gate | Comando | Umbral |
|------|---------|--------|
| Lint | `npm run lint` | 0 errores |
| Formato | `npm run format:check` | 0 diferencias |
| Cobertura servidor | `npm run test:server:coverage` | 80 % líneas |
| Cobertura Angular | `ng test --code-coverage` | 80 % líneas |
| BDD | `npm run test:bdd` | todos verdes |
| Build | `npm run build:app` + `npm run build:css` | compila |

## Estado actual y brecha (target de U8)

- El `ci.yml` actual ejecuta BDD, `ng test`, cobertura Angular y builds, pero **no** `test:server:coverage`, ni umbral Angular, ni `lint`/`format:check`. U8 corrige el workflow para que estos gates sean efectivos.
- U1 aporta sus `*.spec.ts` (servicios/componentes) y verificará el comando de construcción local.

## Flujo de ramas

- GitHub Flow: rama de feature → PR a `main`; squash-merge por Bolt. Sin `develop` ni ramas de release.

## Verificación de U1

- Comando de verificación del intent: `npm run test:server:coverage && npm test && npm run test:bdd` (registrado en Delivery Planning).
