# Security Requirements — u8-ci-quality

> Unit `u8-ci-quality` (packaging). Fuentes: `requirements.md` (FR6.1), `technical-spec`/`functional-spec.md` de la Unit, `team.md ## Testing Posture`, `project.md ## Mandated`, `.github/workflows/ci.yml`.

| ID | Requisito | Control | Verificación |
|----|-----------|---------|--------------|
| SR1 | El pipeline no debe filtrar secretos | No se imprimen tokens ni `.env`; `npm ci` usa el lockfile | Revisión de `ci.yml` |
| SR2 | Dependencias reproducibles | `npm ci` con `package-lock.json` | Paso en el workflow |
| SR3 | Permisos mínimos del workflow | `permissions: contents: read` | Revisión de `ci.yml` |

## Nota

Unit de packaging: no introduce infraestructura ni secretos nuevos. El workflow no publica artefactos, solo ejecuta checks.
