# Instrucciones de compilación

## Dependencias y entorno

- Usar las dependencias ya instaladas del proyecto; no se requieren servicios ni credenciales externos para compilar.
- Ejecutar los comandos desde la raíz del workspace.

## Compilación

```text
npm run build
```

El comando regenera Tailwind mediante `npm run build:css` y compila Angular mediante `npm run build:app`.

## Verificación

- Confirmar que Angular termina la generación de bundles.
- Registrar los avisos de dependencias CommonJS sin tratarlos como fallos cuando el proceso termina con código cero.
- Para lint, ejecutar `npm run lint`.

## Problemas conocidos

- Angular informa avisos CommonJS para `@xterm/xterm` y `@xterm/addon-fit`; no bloquean la compilación.
- npm informa que `always-auth` es una configuración no reconocida que dejará de admitirse en una versión mayor.

## Fuentes

- `aidlc/spaces/default/intents/261211-carpeta-terminal-ia/construction/code-generation/code-generation-plan.md`
- `aidlc/spaces/default/intents/261211-carpeta-terminal-ia/construction/code-generation/code-summary.md`
- `aidlc/spaces/default/intents/261211-carpeta-terminal-ia/construction/code-generation/unit-test-instructions.md`
