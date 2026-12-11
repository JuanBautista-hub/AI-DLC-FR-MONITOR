# Runbook de rollback

## Alcance

Aplica únicamente a la ejecución local actual. No existe rollback automatizado de infraestructura ni de datos remotos.

## Procedimiento

1. Detener el proceso iniciado con `npm start`.
2. Identificar el commit estable anterior con `git log`.
3. Revertir el cambio mediante un nuevo commit `git revert <commit>`; no reescribir la historia compartida.
4. Ejecutar `npm ci` si cambió `package-lock.json`.
5. Ejecutar `npm test`, `npx cucumber-js` y `npm run build`.
6. Reiniciar con `npm start` y verificar que `http://127.0.0.1:5600` responde.

## Criterios de abortado

- Cualquier fallo de pruebas o build.
- El servidor no inicia.
- El endpoint local no responde.
- Se observan errores funcionales en el flujo afectado.

## Recuperación

Si el rollback no puede completarse, conservar los logs de consola, restaurar el último commit estable conocido y solicitar revisión antes de continuar.
