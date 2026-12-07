# Build Instructions — Observabilidad del visor (Angular)

Instrucciones de compilación y verificación del proyecto `aidlc-viewer` con el frontend Angular. Todas las órdenes se ejecutan **desde la raíz del repositorio**.

## 1. Dependencias

```bash
npm ci
```

Instala lo declarado en `package-lock.json`: Angular 20, Angular CDK, Tailwind CSS 4, Cucumber.js 13, Karma/Jasmine y TypeScript 5.9. No hay dependencias nuevas en este cambio: `package-lock.json` solo cambia metadatos de `libc` tras un `npm install` local.

## 2. Entorno

No hay variables de entorno obligatorias para compilar o probar. Opcionales del visor en local:

| Variable | Efecto |
|---|---|
| `PORT` | Puerto de escucha (por defecto 5600) |
| `AIDLC_ROOT` / `PROJECT_ROOT` | Raíz del workspace AI-DLC que se inspecciona (solo al arrancar el proceso) |
| `AIDLC_DATA_DIR` | Directorio alternativo del store persistente |

## 3. Compilación

```bash
npm run build:css     # Tailwind 4 -> public/tailwind.css
npm run build:app     # ng build -> dist/aidlc-viewer-app
npm run build         # ambas, en ese orden (es también el `prestart`)
```

Las vistas son lazy: el build emite un chunk por vista (`intents-view-component`, `pipeline-view-component`, `document-viewer-component`, `activity-view-component`, `approvals-view-component`).

### Verificación de la compilación

```bash
npx tsc --noEmit
```

Comprueba los tipos de **todo** el TypeScript del repositorio (`src/**` y `features/**`) con el `tsconfig.json` raíz, que activa `strict`. Debe terminar con código 0 y sin salida.

> Nota: el repositorio **no** tiene ESLint ni Prettier configurados (no hay `eslint.config.*`, `.prettierrc*` ni dependencias `eslint`/`prettier`, y `package.json` no expone script `lint`). El gate «ESLint + Prettier» de NFR3.1 es, por tanto, una obligación de CI (etapa `ci-pipeline`), no un paso ejecutable aquí. Ver `test-results.md`.

## 4. Pruebas

### Unitarias (TestBed + Karma + Jasmine, Chrome Headless)

```bash
npm test
```

Equivale a `ng test --watch=false --include='src/app/**/*.spec.ts'`.

### BDD (Cucumber.js + Gherkin)

```bash
npx cucumber-js
```

Ejecuta los cuatro features (`features/intents.feature`, `features/pipeline.feature`, `features/approvals.feature`, `features/activity.feature`).

### Cobertura (suite completa)

```bash
npx ng test --watch=false --include='src/app/**/*.spec.ts' --code-coverage
```

El informe HTML queda en `coverage/aidlc-viewer-app/`. `angular.json` deja `codeCoverage: false` para el objetivo `test`, así que la cobertura hay que pedirla explícitamente con `--code-coverage`. **No hay umbral configurado** (`no karma.conf.js`, sin `coverageThreshold`): el 80 % se verifica leyendo el informe, no por código de salida.

## 5. Verificación en caliente (opcional, para medir los presupuestos de latencia)

```bash
npm start
```

Sirve el visor en `http://127.0.0.1:5600` (la app Angular en `/app`, la API en `/api/*`, los eventos SSE en `/api/events`). Sirve para comprobar manualmente la latencia de la API y el reflejo de los eventos SSE.

## 6. Problemas frecuentes de compilación

| Síntoma | Causa | Solución |
|---|---|---|
| `Cannot find module 'src/...'` al compilar | Import con ruta relativa equivocada desde `src/app/**` | Usa imports relativos al archivo (`../../intents/models/...`), como en `src/app/activity/activity-feed/activity-feed.component.ts` |
| `TS2345: 'readonly X[] | undefined' is not assignable to 'readonly X[]'` | Un estado opcional de scenario sin estrechar antes de pasarlo | Pasa `state.x ?? []` (patrón de `features/steps/activity.steps.ts`) |
| `Unable to locate stylesheet: C:\tailwind.css` | Rutas absolutas de Windows en la configuración de Tailwind/Angular | No es un error: aviso del builder de CSS en Windows |
| El runner de pruebas no arranca | `node_modules` incompleto | `npm ci` y vuelve a ejecutar |
| `ng test` se queda colgado | `--watch` activo | Añade `--watch=false` |

## 7. Lo que este proyecto NO tiene

- **No hay IaC** (ni CDK, ni Terraform, ni CloudFormation): nada que compilar con `cdk synth` o `terraform validate`.
- **No hay contenedores ni entornos cloud**: el despliegue es local (un proceso Node). No hay `Dockerfile` ni manifiestos de orquestación.
- **No hay pipeline de despliegue**: el «release» es el merge a `main` tras los gates de calidad.
