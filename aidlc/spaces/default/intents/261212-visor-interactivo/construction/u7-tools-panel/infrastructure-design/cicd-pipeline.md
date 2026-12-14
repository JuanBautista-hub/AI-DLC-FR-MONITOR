# Pipeline CI/CD — U7: panel de herramientas

## Alcance y fuentes

Fuentes: `functional-spec.md`, `logical-components.md`, `performance-design.md`, `security-design.md`, `contract-summary.md` y la práctica de CI de `team.md`. U7 no crea despliegue ni cambia el pipeline compartido; U8 es responsable de los gates generales de calidad del workflow.

## Pipeline aplicable

El workflow existente `.github/workflows/ci.yml` se ejecuta para `pull_request` y push a `main`. U7 aporta pruebas de sus componentes y flujos al conjunto de pruebas Angular/BDD existente; no añade un job o etapa de despliegue.

| Stage | Gate | Ownership |
|---|---|---|
| Install | `npm ci` | Workflow existente |
| BDD | `npx cucumber-js` | U7 añade/cambia escenarios de su comportamiento cuando corresponda |
| Angular tests | `ng test` / `ng test --code-coverage` | U7 añade pruebas de componentes y estados |
| Build | `npm run build:app` y `npm run build:css` | Workflow existente |
| Coverage/lint/format | Cobertura Angular/servidor ≥80 %, `npm run lint`, `format:check` | Gates compartidos que implementa U8; no se duplican en U7 |
| Deploy | Ninguno | Proyecto local, sin despliegue |

## Entrega y reversión

- Integración por pull request y squash-merge según la práctica del equipo.
- No hay cambio de infraestructura que revertir. Si un cambio de U7 causa regresión antes de integrar, se corrige o revierte en su PR; no existe rollback de entorno remoto.
- No se introducen secretos de CI ni variables nuevas.
- La selección de artefacto/etapa depende del contrato C3; el pipeline no puede validar etapas de comparación hasta que el propietario del contrato documente el esquema faltante indicado en los diseños funcionales/NFR.
