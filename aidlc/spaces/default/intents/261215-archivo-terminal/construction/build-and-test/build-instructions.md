# Compilación de archivo-terminal

Desde la raíz, usar Node 22, npm y Chrome. En una copia limpia instalar con `npm ci` (el entorno actual ya tiene dependencias). El servidor usa `tsconfig.server.json`; Angular usa `angular.json`. Para probar localmente, reservar 127.0.0.1:5600 o definir PORT. No hacen falta credenciales para las pruebas automatizadas.

Ejecutar `npm run build:server` y `npm run build`. Exigir salida 0 y comprobar `dist/server.js`, `dist/app/browser/index.html` y `public/tailwind.css`. Ante errores del PTY verificar la instalación nativa de node-pty para la versión de Node. Si Karma no encuentra Chrome configurar CHROME_BIN.

Fuentes: [plan](../code-generation/code-generation-plan.md), [pruebas](../code-generation/unit-test-instructions.md), [resumen](../code-generation/code-summary.md).
