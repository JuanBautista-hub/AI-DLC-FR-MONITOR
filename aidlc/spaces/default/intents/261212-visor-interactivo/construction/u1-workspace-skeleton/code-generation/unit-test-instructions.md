# Unit Test Instructions — u1-workspace-skeleton

## Framework

- Angular 20 + Karma + Jasmine (ya configurado). Pruebas junto a cada archivo (`*.spec.ts`).
- Postura del equipo: BDD (Given/When/Then) para comportamiento + TDD unitario por unidad. `custom`: escribir el caso antes del código donde aplique; en este walking skeleton se documentan ACs en Given/When/Then.

## Comando (solo esta Unit)

Desde la raíz del workspace:

```
ng test --watch=false --include='src/app/workspace/**/*.spec.ts'
```

Para los cambios al renderer de documento:

```
ng test --watch=false --include='src/app/document/models/document-view.models.spec.ts'
```

> No usar `npm test` (project-wide): Build and Test ejecuta el comando de cada Unit y un comando global repetiría la suite.

## Cobertura

- Piso del proyecto: 80 % de líneas (Angular y servidor), verificado por Build and Test en la suite completa. En la ejecución por Unit puede no alcanzarse porque otras Units aún no existen; no se relaja el umbral.
- Objetivo de la Unit: cubrir `workspace/**` y las ramas nuevas de `document-view.models`.

## Mocking

- `WorkspaceViewComponent`: mockear `ViewerDataService.getDocument` con `of(...)` y errores (`ViewerProblemError` 400) con `throwError`.
- `MarkdownRenderService`: sin mocks; usa `crypto.subtle` (Karma/Chrome) o fallback de longitud.
- `ContentViewComponent`: input `content`/`kind`; no requiere HTTP.

## Datos de prueba

- Markdown con H1–H6, encabezados duplicados, documento sin encabezados, fence con `#` dentro (no debe contar como encabezado), payload XSS `<script>alert(1)</script>` y `<img onerror=...>`.
