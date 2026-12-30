# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

None. (affirmed 2026-12-30)

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

- ALWAYS mantener un piso de 80 % de cobertura de líneas verificado en CI antes de integrar un cambio a `main`. (affirmed 2026-12-04)

- ALWAYS validar y formatear el código con ESLint + Prettier antes de integrar un cambio. (affirmed 2026-12-04)

- ALWAYS mantener un piso de 80 % de cobertura de líneas antes de integrar un cambio a `main`, verificado en CI sobre la app Angular y sobre el servidor. (project.md, affirmed 2026-12-04; reconfirmado en la entrevista Q2 = B con Q4 = A) (affirmed 2026-12-12)

- ALWAYS validar y formatear el código con ESLint + Prettier antes de integrar un cambio, con lint y `format:check` ejecutados en CI. (project.md, affirmed 2026-12-04; CI obligatorio confirmado en la entrevista Q4 = A) (affirmed 2026-12-12)

- ALWAYS construir el frontend del visor con Angular y componentes. (team.md, learned 2026-12-05; reconfirmado en la entrevista Q3 = A) (affirmed 2026-12-12)

- ALWAYS usar RFC 9457 (`application/problem+json`) para las respuestas de error de la API. (team.md, learned 2026-12-05) (affirmed 2026-12-12)

- ALWAYS mantener un piso de 80 % de cobertura de líneas antes de integrar un cambio a `main`, verificado en CI sobre la app Angular y sobre el servidor. (project.md, affirmed 2026-12-04; reconfirmado 2026-12-12) (affirmed 2026-12-30)

- ALWAYS validar y formatear el código con ESLint + Prettier antes de integrar un cambio, con lint y `format:check` ejecutados en CI. (project.md, affirmed 2026-12-04; CI obligatorio confirmado 2026-12-12) (affirmed 2026-12-30)

- ALWAYS construir el frontend del visor con Angular y componentes. (team.md, learned 2026-12-05; reconfirmado 2026-12-12) (affirmed 2026-12-30)

- ALWAYS usar RFC 9457 (`application/problem+json`) para las respuestas de error de la API. (team.md, learned 2026-12-05; affirmed 2026-12-12) (affirmed 2026-12-30)

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
- no inventar respuestas ni atribuir etiquetas [Q#] a opciones no seleccionadas en los artefactos (learned 2026-12-17) <!-- cid:261217-recordatorios-pre-constr:intent-capture:ccc1303d9af13565aebc64be3e84dc17a5a993f090d715d64094cedf2604ade1 -->
