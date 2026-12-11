# Runbooks de respuesta

## Fallo de arranque

1. Conservar la salida de `npm start`.
2. Revisar cambios recientes y dependencias.
3. Ejecutar `npm ci` si cambió el lockfile.
4. Ejecutar `npm test` y `npm run build`.
5. Revertir el commit si el fallo se introdujo en el cambio actual.

## Servidor local no disponible

1. Confirmar que el proceso está activo.
2. Verificar `127.0.0.1:5600`.
3. Revisar logs de consola.
4. Reiniciar con `npm start`.
5. Registrar el resultado del health check.

## Error funcional

Reproducirlo, registrar pasos y commit, ejecutar la suite relevante y abrir issue o PR con la evidencia.

## Inputs revisados

- `operation/observability-setup/dashboards.md`: no existe dashboard remoto; la supervisión es local.
- `operation/observability-setup/alarms.md`: no existen alarmas remotas en el alcance actual.
- `security-design`: no existe diseño de seguridad de infraestructura aplicable.
- `infrastructure-specification`: no existe infraestructura remota que operar.
