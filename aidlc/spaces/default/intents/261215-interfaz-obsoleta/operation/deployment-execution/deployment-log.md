# Registro de despliegue — acceso al workspace interactivo

## Entradas

- build-test-results (`test-results.md` de Build and Test): build, suites completas, cobertura (90.58 % Angular, 88.59 % servidor), lint y Prettier en verde.
- Deployment Pipeline se omitió: no hay CD, contenedores ni entornos (`team.md` › Deployment). No existen `cd-config.md`, `deployment-strategy.md` ni `environment-inventory.md`, y no se inventan.

## Destino

Único entorno real: la máquina de desarrollo. El servidor Node escucha en `127.0.0.1:5600` y sirve la app Angular desde `dist/app/browser` bajo `/app/`.

## Ejecución (2026-12-15)

| Paso | Comando | Resultado |
|---|---|---|
| CSS | `npm run build:css` | Código 0; `public/tailwind.css` regenerado. |
| App | `npm run build:app` | Código 0; `dist/app/browser/styles-OAY7KR22.css` generado. |
| Servidor | `npm run build:server` | Código 0. |
| Publicación | Ninguna acción adicional: el servidor en marcha lee `dist/app/browser` del disco, así que el build nuevo queda publicado al escribirse. No se reinició ningún proceso. | Comprobado en `smoke-test-results.md`. |

No hay migraciones de base de datos ni cambios del servidor en este cambio.

## Rollback

1. Volver el código al commit anterior (`git revert` del commit del cambio, o descartar la rama antes de integrarla).
2. Ejecutar `npm run build:css` y `npm run build:app` (o `npm start`, que hace ambos en orden).
3. Recargar el navegador sin caché (Ctrl+Shift+R).

## Observaciones

- Para ver el cambio basta con recargar sin caché; un navegador con la versión anterior en caché seguirá mostrando la interfaz vieja.
- El CI ejecuta `build:app` antes que `build:css` (R-09): el `public/tailwind.css` regenerado debe ir en el commit.
