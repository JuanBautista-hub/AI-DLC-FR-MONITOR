# Instrucciones de pruebas

## Configuración y ejecución

Angular usa Karma, Jasmine y ChromeHeadless; Cucumber ejecuta los escenarios BDD existentes. El ejecutor y la configuración ya están instalados: no se cambia su configuración salvo necesidad demostrada.

Comando acotado ejecutable antes del primer ciclo TDD y para el trabajo de terminal:

```sh
npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/terminal/terminal-view/terminal-view.component.spec.ts --include=src/app/terminal/terminal-view/terminal-agents.component.spec.ts --include=src/app/terminal/terminal-view/terminal-file.models.spec.ts
```

Comando acotado para la corrección de Pipeline:

```sh
npx ng test --watch=false --browsers=ChromeHeadless --include=src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts
```

Escenario existente que comprueba los estilos:

```sh
npx cucumber-js features/tailwind-component-styles.feature
```

## Estrategia y datos

Primero escribir escenarios BDD Given/When/Then; por cada unidad de comportamiento escribir y ejecutar la prueba unitaria antes del código. Cubrir al menos una prueba por FR y NFR, además de un caso feliz por componente y errores de guardado, cierre y actividad vacía. Usar `HttpTestingController` y datos temporales en memoria; no abrir terminales reales ni modificar archivos personales.

En la comparación visual, registrar viewport, archivo, estado de controles y altura visible. Para FR9 no hay referencia histórica equivalente: la persona aprobó el 17 de diciembre de 2026 el criterio absoluto de `referencia-visual.md` como sustituto verificable de la comparación antes/después. Comando acotado de escritorio para FR9:

```sh
npx ng test --watch=false --karma-config=scripts/karma.terminal-desktop.conf.cjs --browsers=ChromeHeadlessDesktop --include=src/app/terminal/terminal-view/acceptance/page-document-scroll.spec.ts
```

La prueba debe emitir la marca `FR9 escritorio:` (viewport, workspace y área visible) y el escenario BDD la exige; comprueba geometría del panel de archivos en y ≤ 133 px, franja ≤ 40 px, área visible ≥ 480 px, panel ≥ 384 px, desplazamiento de página hasta el final con ascenso del workspace, scroll del documento hasta el último bloque y foco por teclado.

Comparar la sección de agentes con la maqueta de Penpot aprobada: franja superior compacta, icono, contador y detalle expandible sin tarjeta grande. Verificar teclado, estados vacío y error, y que el contenido se identifica como actividad histórica.

Verificar en escritorio una sola fila compacta con separador, ruta abreviada e iconos accesibles, sin botones textuales ni etiqueta de sesión externa; comprobar despliegue de detalle y menú sin ocultar errores.

Verificar que el enlace de espacio y la franja se alinean en la fila superior de escritorio, sin título ni subtítulo visibles redundantes; en ancho estrecho los controles deben permanecer accesibles sin desbordamiento horizontal.

Comprobar el icono accesible de cambio de espacio y el modal reutilizable: abrir, cancelar, confirmar, teclado y preservación de borradores; contrastar también las alineaciones actuales de Penpot.

## Cobertura

El piso de líneas del 80 % en Angular y servidor se comprueba en Build and Test con las suites completas y CI; no se reduce ni se aplica como evaluación del comando acotado.
