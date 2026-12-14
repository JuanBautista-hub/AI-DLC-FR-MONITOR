# Registro de Restricciones — Visor `.md` como espacio de trabajo AI-DLC

> Insumo de origen: `intent-statement.md` (etapa `intent-capture`) y las respuestas en `feasibility-questions.md`.

## Restricciones técnicas

| ID | Restricción | Origen | Impacto |
|----|-------------|--------|---------|
| TC1 | Frontend Angular 20 con componentes standalone y `signals` | `package.json`, estado actual | El nuevo workspace debe componerse con signals y componentes, no con otro framework (regla de equipo: Angular con componentes) |
| TC2 | Tailwind v4 vía `@tailwindcss/cli` (`build:css`) | `package.json` | Estilos nuevos entran por utilidades Tailwind; el build de CSS es paso obligatorio en `prestart` |
| TC3 | Renderer Markdown propio que escapa todo el HTML | `document-view.models.ts` | Adoptar librería (Q4=B) exige sanitizar para no ejecutar HTML del documento |
| TC4 | No hay librería de Markdown ni de diff instalada | `package.json` | Parser fiel y diff requieren dependencias nuevas permitidas (Q3=A) |
| TC5 | Backend Express 5 + TypeScript en CommonJS con `'use strict'` | `server/`, `team.md` (Code Style) | Los endpoints nuevos siguen el estilo del servidor (comillas simples, 2 espacios, CommonJS) |
| TC6 | Errores de API con RFC 9457 (`application/problem+json`) | `team.md` (Corrections) | Los endpoints nuevos (historial/versiones) deben emitir problemas RFC 9457 |
| TC7 | El motor `aidlc` no se modifica | `feasibility-questions` Q1=B | Todo historial/diff se resuelve en el backend propio leyendo git o disco; nada de comandos nuevos del motor |
| TC8 | Concurrencia de guardado por `mtime` + token y conflicto 409 | `viewer-data.service.ts` | Edición dual y guardados desde acciones deben respetar la versión leída y el manejo de conflicto |
| TC9 | Solo local en `127.0.0.1:5600`; sin CI/CD ni contenedores | `team.md` (Deployment), Q8=A | Sin entornos remotos; validación local; auth/token de origen local |
| TC10 | Piso de 80 % de cobertura de líneas y ESLint + Prettier antes de integrar | `project.md` (Mandated), `team.md` (Testing Posture) | Cada incremento debe traer pruebas y pasar lint/formato |

## Restricciones organizativas

| ID | Restricción | Origen | Impacto |
|----|-------------|--------|---------|
| OC1 | Un solo desarrollador, sin fecha límite; entregas incrementales por fase | Q6=A | El alcance se puede partir en fases sin presión de calendario |
| OC2 | GitHub Flow: rama de feature → PR a `main` | `team.md` (Way of Working) | Cada incremento se integra por PR |
| OC3 | Conventional Commits en español | `team.md` (Code Style) | Mensajes tipo `feat(ui): ...`, `feat(ia): ...` |
| OC4 | Sin bloqueadores organizativos | Q7=A | No hay change freeze ni prioridades en competencia |

## Restricciones regulatorias y de datos

| ID | Restricción | Origen | Impacto |
|----|-------------|--------|---------|
| RC1 | Sin requisitos regulatorios ni de PII/residencia | Q5=A | No se requiere cumplimiento especial; herramienta local |
| RC2 | Artefactos leídos son Markdown/JSON del propio proyecto | intent-statement, `aidlc/` | El contenido se trata como dato; el HTML del documento nunca se ejecuta (seguridad) |
