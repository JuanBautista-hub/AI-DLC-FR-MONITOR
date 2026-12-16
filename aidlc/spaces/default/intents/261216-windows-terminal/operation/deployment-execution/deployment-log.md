# Ejecución local

- Destino verificado: Windows, `localhost:5600`, proyecto activo `admin-FTTH`.
- Se recompilaron Angular, Tailwind y servidor. Se verificó que el proceso anterior pertenecía al monitor y que la sesión integrada estaba detenida antes de reiniciarlo.
- Se inició `node dist/server.js` en el mismo puerto; el proceso 26088 quedó escuchando. No hubo migraciones.
- Recuperación: detener únicamente el proceso de esta instancia, recuperar una compilación conocida si falla la actual y volver a iniciar desde el directorio del monitor. No tocar el árbol de `admin-FTTH` ni los archivos de estado del monitor.
