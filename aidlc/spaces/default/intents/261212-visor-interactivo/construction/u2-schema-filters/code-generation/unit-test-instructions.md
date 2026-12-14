# Unit Test Instructions — u2-schema-filters

## Runner

- Angular: Karma + Jasmine, configuración existente `angular.json`/`karma.conf.cjs`.
- BDD: Cucumber.js + steps TypeScript cargados con `tsx/cjs`.
- No se agregan dependencias runtime ni de test.

## Comandos exactos desde la raíz

- BDD de la unidad: `npx cucumber-js features/workspace-filters.feature`
- Unitarias Angular del workspace: `npx ng test --watch=false --include='src/app/workspace/**/*.spec.ts'`
- Build Angular tras los cambios: `npm run build:app`
- Calidad: `npm run lint` y `npm run format:check:all`

## Cobertura y datos

- Cubrir 5–8 casos por componente/servicio modificado: camino feliz y al menos dos bordes/errores por componente.
- Incluir en BDD combinación de filtros, cero resultados, invariantes malformadas y cambio de documento.
- El piso global de 80% de líneas en Angular/servidor se mide sobre el conjunto completo ensamblado durante Build and Test, no en este comando por unidad.
- Usar fixtures Markdown en memoria; no escribir artefactos reales ni llamar APIs en las unitarias del analizador.
- En pruebas de vista, inyectar documentos pequeños y servicios stub; afirmar accesibilidad con nombre del control y `aria-pressed`, no colores aislados.
