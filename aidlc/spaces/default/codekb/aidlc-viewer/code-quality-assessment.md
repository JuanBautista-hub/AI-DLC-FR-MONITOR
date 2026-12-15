# Evaluación de calidad

- Pruebas: Node en `server/tests/`, Jasmine/Karma en `src/app/`, Cucumber en `features/`. Se identificaron sin ejecutar; cobertura real y estado de la suite desconocidos.
- CI ejecuta lint, formato, BDD, pruebas Angular, controles de cobertura y builds. El manifiesto fija 80 % de líneas para servidor y `scripts/check-coverage.mjs` verifica 80 % en LCOV Angular.
- La heurística PTY limita la búsqueda a 24000 caracteres y diez rutas, excluye ocultas y detecta menciones, no escrituras.
- Los límites de raíz, extensiones y editabilidad difieren entre PTY y `/api/file`, por lo que una ruta detectada puede no ser abrible o editable.
- El guardado compara `mtimeMs` antes del reemplazo; la ventana entre verificación y escritura merece análisis de concurrencia.
- README menciona `server.js` pese a que la entrada fuente observada es `server.ts`; documentación potencialmente desactualizada.
- El comentario de rebase en `document-viewer.component.ts:415-417` no coincide con una relectura en esa rama de error.

Estas observaciones son estáticas; no se midieron duplicación, cobertura ni defectos de todo el repositorio.
