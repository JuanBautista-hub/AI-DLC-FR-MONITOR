# Evidencia — aidlc-viewer

> Registro de qué inspeccionó el lead, qué infirió de cada fuente y qué decidió
> la persona en la entrevista. Las contribuciones de los agentes de apoyo no
> aplican: `Collaborators` está en `off` y el lead trabajó solo.
> Estado: integrado (Step 5) tras la confirmación del resumen consolidado.

## 1. Repositorio y historial de git

**Inspeccionado**: `git log --oneline -30`, `git log --merges`, `git log --stat`,
`git log --all --format`, `git branch -a`, `git remote -v`, `git rev-parse HEAD`,
`git config --get core.autocrlf`.

- Rama `main` única (local y `origin/main`); no hay ramas de feature, release ni
  `develop` visibles en el historial.
- Cuatro commits, todos lineales y sin commits de merge: `5310d3b` (first
  commit), `2deacbb`, `268baff`, `b52c9e2`. Fechas: 2026-12-02 y 2026-12-03.
- Remoto GitHub: `https://github.com/JuanBautista-hub/AI-DLC-FR-MONITOR.git`.
- Los mensajes siguen Conventional Commits en español (`feat(ui): ...`,
  `feat(ia): ...`, `feat(agent): ...`).
- `core.autocrlf=true` en la configuración local; no se usó como evidencia de
  práctica de equipo.

**Inferencia inicial**: trunk-based de facto / trabajo directo sobre `main`.
**Decisión (Q1 = B)**: el equipo afirmó GitHub Flow con ramas de feature
integradas a `main` vía PR. El historial lineal no muestra esos PRs, pero la
intención queda afirmada; `main` es la rama de integración.

## 2. CI/CD, build y configuración visible

**Inspeccionado**: árbol raíz, `.github/` (no existe), `package.json`,
`package-lock.json`, `.gitignore`, `README.md`, `opencode.json`, búsqueda de
`*.yml`/`*.yaml` y de configuraciones de linter/formatter (`eslint`,
`prettier`, `editorconfig`, `tsconfig`, runners de test, Docker).

- No hay `.github/` ni ningún otro pipeline de CI/CD.
- `package.json` solo define `build:css`, `build`, `prestart` y `start`; no hay
  script `test` ni `lint`. Runtime declarado: Node `>=18`.
- No hay contenedores, Docker Compose, Makefile ni entornos declarados.
- `.gitignore` ignora `node_modules/`, `data/`, `backups/` y estado local del
  visor, además del bloque gestionado por AI-DLC.
- `README.md` describe una herramienta local: `npm install`, `npm start`,
  `http://localhost:5600`; el build es solo Tailwind.
- `opencode.json` configura el harness local; no aporta prácticas de equipo.

**Inferencia**: no existe automatización de calidad ni de despliegue; el
"despliegue" es la ejecución local.
**Decisiones**: Q5 = A confirma solo local por ahora; Q4 = B y Q6 = B exigen
introducir CI, el piso de 80 % de cobertura y ESLint + Prettier antes de
integrar. Esas piezas aún no existen en el repositorio: son objetivos afirmados.

## 3. Artefactos de reverse-engineering

Se leyeron los seis artefactos que consume la etapa:

- **`code-structure`** — paquete npm único (CommonJS), tres raíces (`server/`,
  `public/`, `web/`), módulos por responsabilidad con exports al final,
  utilidades tolerantes y parsers manuales. Confirma `'use strict'`, `require`,
  `module.exports`, `camelCase` y archivos en kebab/snake case. No hay tests ni
  modelos/migraciones.
- **`technology-stack`** — Node >= 18, JavaScript CommonJS, HTML5, Tailwind 4,
  Markdown con renderizador propio. Sin TypeScript ni otro runtime. Build solo
  CSS. Almacenamiento local SQLite/JSON; sin base de negocio.
- **`dependencies`** — seis dependencias de ejecución y dos de desarrollo;
  acoplamientos relevantes: formato del workspace AI-DLC, `config` global,
  SDK MCP, catálogo de proveedores IA hardcodeado, módulos nativos/experimentales.
  No hay política de actualización ni auditoría de vulnerabilidades.
- **`code-quality-assessment`** — sin tests, sin lint/formato, sin CI/CD, sin
  tipado; cobertura verificable 0 %. Estilo de facto consistente (comillas
  simples, `;`, 2 espacios, comentarios en español). Deuda principal: ausencia
  de red de seguridad automatizada y archivos grandes (`public/index.html`,
  `server/ai.js`).
- **`architecture`** — monolito modular local sobre `node:http`, event-driven
  por SSE + `fs.watch`, seguridad local por `Host`/`Origin` y token de proceso,
  persistencia por adaptador SQLite→JSON, PTY opcional. Sin framework HTTP,
  ORM, bundler ni microservicios.
- **`business-overview`** — visor/monitor local del workspace AI-DLC,
  mono-usuario, local-first en `127.0.0.1:5600`; no es una aplicación
  transaccional ni un servicio en la nube.

## 4. Convenciones de código verificadas directamente

**Inspeccionado**: `server/lib/http.js` y conteo de `'use strict'` /
`module.exports` en `server/*.js` y `server/lib/*.js` (16 y 16).

- Todos los módulos de backend declaran `'use strict'` y exportan por
  `module.exports`.
- Estilo observado: comillas simples, punto y coma, 2 espacios, comentarios en
  español, `camelCase`, funciones pequeñas.
- Respuestas de error HTTP con `{ error: string }` y códigos 400/403/404/409/500.
- No se encontraron archivos de test ni carpetas `test/`, `tests/`,
  `__tests__/` o `spec/`.

**Decisión (Q6 = B)**: formalizar estas convenciones con ESLint + Prettier.

## 5. Decisiones de la entrevista

| Pregunta | Respuesta | Efecto en las prácticas |
|---|---|---|
| Q1. Flujo de trabajo | B | GitHub Flow: ramas de feature integradas a `main` vía PR; `Integration branch`: `main`. |
| Q2. Walking skeleton | A | Construir primero un slice mínimo de extremo a extremo para funcionalidades nuevas. |
| Q3. Metodología de pruebas | C,B | Enfoque mixto: escenarios BDD (Given/When/Then) antes de implementar y pruebas unitarias TDD → `Methodology: custom`. |
| Q4. Piso de cobertura | B | Piso de 80 % de cobertura de líneas verificado en CI antes de integrar. |
| Q5. Despliegue y distribución | A | Solo local por ahora; sin CI/CD, contenedores ni entornos. |
| Q6. Estilo de código | B | Añadir ESLint + Prettier para imponer las convenciones. |

La persona confirmó el resumen consolidado con "Looks correct".

## 6. Incertidumbres que persisten

1. **Configuración concreta de CI**: el repositorio aún no tiene CI; el piso de
   80 % y la ejecución de ESLint + Prettier en CI son objetivos afirmados que
   hay que implementar en las etapas de construcción.
2. **Runner BDD**: no se eligió una herramienta concreta (Cucumber.js u otra);
   se decidirá al montar el pipeline de pruebas.
3. **Configuración de ESLint + Prettier**: no existen archivos de configuración;
   sus reglas deben reflejar las convenciones documentadas (CommonJS,
   `'use strict'`, comillas simples, `;`, 2 espacios, `camelCase`).
4. **Distribución futura**: Q5 = A es explícitamente "por ahora"; si el proyecto
   se distribuye o aloja, habrá que revisar `## Deployment` y definir pipeline,
   entornos, smoke tests y rollback.
5. **Reglas duras**: solo se registraron las dos restricciones claramente
   declaradas (cobertura 80 % y ESLint + Prettier). No hubo prohibiciones
   explícitas.
