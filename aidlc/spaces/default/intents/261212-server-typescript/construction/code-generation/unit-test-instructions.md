# Instrucciones de pruebas — migración TypeScript del servidor

## Estado y alcance

El workflow tiene cero Units, sin segmentos de unidad ni manifest: la ejecución aplicable es la verificación backend completa, no un comando inventado de unidad. Las pruebas Node permanecen en JavaScript y deben cargar la salida compilada CommonJS, no una segunda implementación ni fuentes TS por un loader alternativo.

## Baseline previo a cambios

Antes de cualquier modificación de código se registró la revisión inicial y se ejecutaron las pruebas backend Node existentes con `node --test "server/**/*.test.js"` desde la raíz (baseline: 27 pruebas, 0 fallos). El `package.json` actual declara `test:server`; el baseline se tomó antes de añadirlo. No existía una medición backend de cobertura configurada. El manifest declara Jasmine/Karma Angular y Cucumber (`test:bdd`, `test:bdd:intents`, `test:bdd:pipeline`, `test:bdd:approvals`); la cobertura de Angular no se usa como sustituto de la cobertura backend.

## Comando backend y secuencia

Comando backend confirmado desde la raíz (`package.json` ya declara `test:server`):

```sh
npm run test:server
```

Equivale a compilar y ejecutar la suite backend completa:

```sh
npm run build:server && node --test "server/**/*.test.js"
```

Verificado en este entorno (Node 22, Windows): `npm run build:server` compila a `dist/` y el patrón `"server/**/*.test.js"` lo expande el propio runner de Node, sin lista literal. Este es el comando reproducible de la entrega.


Orden metodológico autoritativo: (1) medir baseline existente antes de cambios; (2) dejar listo el runner/build del servidor antes de la primera prueba; (3) redactar/actualizar escenarios BDD Given/When/Then antes de implementar; (4) por cada cambio lógico, escribir/ajustar y ejecutar su prueba unitaria antes del código; (5) construir y ejecutar la suite ensamblada, BDD aplicable y controles de calidad.

## Cobertura y criterios de aceptación

La cobertura se mide sobre las **fuentes TypeScript** (`server/**/*.ts`), no sobre el compilado. `npm run test:server:coverage` ejecuta las pruebas con `tsx` contra `server/` (el redirector `server/tests/coverage-redirect.cjs` mapea los imports de `dist/server` a la fuente) y aplica `--test-coverage-include="server/**/*.ts" --test-coverage-lines=80`. Denominador: código de producción en `server/` (sin archivos `.test.js`). Resultado de la corrida de referencia: **87,72 % de líneas**, cumple el 80 %.

Validar como mínimo: build CommonJS y fallo de compilación ante tipos inválidos; `npm start` compila primero y enlaza a `127.0.0.1:5600`; pruebas JS resuelven `dist/server/`; rutas/métodos y respuestas exitosas; errores RFC 9457 con content type adecuado y sin secretos; autorización y límites de ruta; persistencia, backup y conflicto `mtime`; eventos y streaming SSE; nombres/contratos MCP; reintentos IA y terminación de error sin `done` falso; aprobaciones/historial durable; PTY FIFO y drenaje stop. Ejecutar ESLint y Prettier según configuración existente tras los cambios.
