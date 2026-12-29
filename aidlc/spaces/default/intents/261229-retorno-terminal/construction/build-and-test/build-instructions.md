# Compilación y verificación local

## Entradas

Se usan `../code-generation/code-generation-plan.md`, `../code-generation/unit-test-instructions.md` y `../code-generation/code-summary.md`. Trabajo zero-Unit, Angular + servidor TypeScript, estrategia Minimal.

## Prerrequisitos

Dependencias ya instaladas, Node compatible con el proyecto y Chrome/Chromium disponible para Karma ChromeHeadless. No se instala ni actualiza ningún paquete en esta etapa. En un clon nuevo, `npm ci` es la preparación habitual, no una acción realizada aquí.

Aplicación local, sin credenciales cloud ni servicios de producción. No iniciar PTY/agentes ni modificar datos de usuario para verificar compilación.

## Comandos

Ejecutar por separado desde la raíz:

```text
npm run build:app
npm run build:server
npm run build:css
npm test
npm run test:bdd
npm run test:server
npm run lint
npm run format:check
npx ng test --watch=false --code-coverage
npm run verify:coverage
npm run test:server:coverage
```

Ejecutar además cada comando focalizado distinto de `unit-test-instructions.md` una vez. Los filtros se reutilizan literalmente; no se rebajan umbrales. Comprobar formato de todos los TypeScript modificados con Prettier explícito.

## Criterios y diagnóstico

- Builds con salida 0 y artefactos Angular/servidor generados.
- Todas las pruebas pasan; cobertura mínima de líneas del 80 % en Angular y servidor con sus suites completas.
- Lint y formato obligatorios; un fallo preexistente sigue siendo un fallo, aunque el usuario haya permitido continuar sin arreglos ajenos.
- Si falta Chrome, revisar instalación/`CHROME_BIN`; no falsear resultados usando un entorno sin navegador.
- Mantener tres fallos de formato preexistentes documentados, sin aplicar formato masivo ni ampliar el alcance.
- No hay validación de producción ni despliegue en esta etapa.

## Reparación de formato autorizada

La persona autorizó posteriormente resolver los tres fallos preexistentes con Prettier limitado a sus paths. El formato y las comprobaciones se repitieron correctamente, según `test-results.md`; no se aplica formato masivo ni se rebajan controles. Esta autorización reemplaza para esos tres archivos la indicación anterior de dejarlos sin corregir.
