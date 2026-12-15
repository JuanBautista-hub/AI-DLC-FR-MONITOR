# Instrucciones de build — acceso al workspace interactivo

## Entradas

- `code-generation-plan.md`: pasos 1–11 y Testing Contract.
- `unit-test-instructions.md`: comandos dirigidos que se ejecutan en `test-results.md`.
- `code-summary.md`: archivos tocados, migración a Tailwind y brechas conocidas.

## Dependencias

- Node 22 (el mismo que `.github/workflows/ci.yml`).
- Instalar desde la raíz del workspace con `npm ci`. Este cambio no añade dependencias.

## Entorno

- No requiere variables de entorno nuevas. `PORT` sigue siendo opcional (por defecto `127.0.0.1:5600`).
- Las pruebas Angular usan Karma con Chrome Headless; hace falta un Chrome instalado en la máquina.

## Comandos de build

```bash
npm run build:css
npm run build:app
npm run build:server
```

`npm start` ejecuta `prestart` (`build:css` + `build:app`) y luego `build:server` y `node dist/server.js`.

## Verificación del build

- `npm run build:app` termina con código 0 y escribe `dist/app`. Los avisos de CommonJS de `@xterm/xterm` y `@xterm/addon-fit` ya existían y no bloquean.
- `npm run build:server` termina con código 0.
- Para ver el cambio en el navegador: detener el servidor que esté corriendo, ejecutar `npm start` (recompila la app) y recargar la página sin caché (Ctrl+Shift+R). Debe aparecer la pestaña «Workspace» y un Markdown abierto desde Intents/Pipeline debe navegar a `/workspace`.

**Orden obligatorio:** `build:css` antes de `build:app`. Desde la migración a Tailwind, los estilos de todos los componentes salen de `public/tailwind.css`, que `src/styles.css` importa; `ng build` lo incrusta tal como esté, sin regenerarlo.

## Calidad

```bash
npm run lint
npm run format:check:all
```

## Problemas habituales

- **Se sigue viendo la interfaz anterior:** el servidor sirve `dist/app`, que solo se regenera en `prestart`. Reiniciar con `npm start` y recargar sin caché.
- **`format:check:all` marca casi todos los archivos:** con `core.autocrlf=true` el árbol de trabajo tiene CRLF y Prettier exige LF. El índice de git guarda LF, así que en CI (Linux) no aparece. Para comprobar solo el formato real en Windows: `npx prettier --check --end-of-line auto <mismos globs>`.
