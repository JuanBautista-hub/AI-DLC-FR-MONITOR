# Informe de health check

## Resultado

**CONDICIONAL: saludable para ejecución local; sin infraestructura remota que comprobar.**

## Checks locales

- Host esperado: `127.0.0.1`.
- Puerto esperado: `5600`.
- Comando de arranque: `npm start`.
- Criterio de éxito: el proceso inicia sin error y el visor responde en la dirección configurada.

## Checks no aplicables

- Estado de stacks cloud, balanceadores o health checks AWS.
- Métricas de tráfico, error rate o latencia de un entorno desplegado.
- Migraciones remotas y dependencias de terceros gestionadas por infraestructura.
