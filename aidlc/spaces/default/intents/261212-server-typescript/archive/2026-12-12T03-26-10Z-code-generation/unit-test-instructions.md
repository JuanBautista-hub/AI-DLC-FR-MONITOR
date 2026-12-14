# Instrucciones de pruebas — migración TypeScript del servidor

## Estado y alcance

El workflow tiene cero Units, sin segmentos de unidad ni manifest: la ejecución aplicable es la verificación backend completa, no un comando inventado de unidad. Las pruebas Node permanecen en JavaScript y deben cargar la salida compilada CommonJS, no una segunda implementación ni fuentes TS por un loader alternativo.

## Baseline previo a cambios

Antes de cualquier modificación de código, registrar la revisión/estado inicial y ejecutar las pruebas backend Node existentes con el comando que hoy resulte válido tras inspeccionar el repositorio. El inventario confirma archivos `server/*.test.js`, pero `package.json` inspeccionado no declara script de pruebas Node; no se afirma que la ejecución se haya realizado ni cuál sería su resultado. Registrar además si existe una medición backend de cobertura ya configurada. El manifest sí declara Jasmine/Karma Angular y Cucumber (`test:bdd`, `test:bdd:intents`, `test:bdd:pipeline`, `test:bdd:approvals`), pero no debe usarse la cobertura de Angular como sustituto de la cobertura backend.

## Comando backend y secuencia

Comando backend exacto esperado desde la raíz una vez implementado el build/configuración contemplado por el plan:

```sh
npm run build:server && node --test "server/**/*.test.js"
```

El comando presupone que el plan añadirá `build:server` como script npm y que la versión de Node del proyecto (>=18) resuelve el patrón de descubrimiento recursivo de `node --test`; confirmar ambos en la implementación antes de adoptarlo. No existe hoy `build:server` en `package.json`, por lo que **no es ejecutable contra el estado previo** y no se presenta como resultado observado. En PowerShell, ejecutar equivalente secuencial: `npm run build:server; if ($LASTEXITCODE -eq 0) { node --test "server/**/*.test.js" }`; confirmar el comportamiento de glob de Node para el entorno concreto. Si la herramienta de tests no expande ese patrón en Windows, sustituirlo por una lista literal completa de `server/*.test.js` inspeccionada, sin omitir archivos.

Orden metodológico autoritativo: (1) medir baseline existente antes de cambios; (2) dejar listo el runner/build del servidor antes de la primera prueba; (3) redactar/actualizar escenarios BDD Given/When/Then antes de implementar; (4) por cada cambio lógico, escribir/ajustar y ejecutar su prueba unitaria antes del código; (5) construir y ejecutar la suite ensamblada, BDD aplicable y controles de calidad.

## Cobertura y criterios de aceptación

En Build and Test medir cobertura de líneas de **todo el conjunto ensamblado**: todos los tests backend aplicables y cualquier otra suite del cambio que forme parte de la ejecución completa. El umbral obligatorio es 80 % de líneas, calculado sobre la suite completa; no aceptar un reporte obtenido ejecutando solo un archivo, dominio o subconjunto para satisfacer el piso. El `package.json` actual no declara herramienta/script de cobertura backend, así que determinar la instrumentación compatible durante la configuración de build y registrar comando, denominador, archivos incluidos/excluidos y resultado real en Build and Test; no inventar herramienta ni afirmar cobertura. Mantener intacto el baseline y el umbral; si el baseline no puede medirse con la configuración actual, consignar explícitamente esa limitación y establecer medición reproducible antes de concluir la entrega.

Validar como mínimo: build CommonJS y fallo de compilación ante tipos inválidos; `npm start` compila primero y enlaza a `127.0.0.1:5600`; pruebas JS resuelven `dist/server/`; rutas/métodos y respuestas exitosas; errores RFC 9457 con content type adecuado y sin secretos; autorización y límites de ruta; persistencia, backup y conflicto `mtime`; eventos y streaming SSE; nombres/contratos MCP; reintentos IA y terminación de error sin `done` falso; aprobaciones/historial durable; PTY FIFO y drenaje stop. Ejecutar ESLint y Prettier según configuración existente tras los cambios.
