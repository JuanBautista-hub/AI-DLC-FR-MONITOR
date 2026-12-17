# Requisitos: rediseño de Terminal y archivos

## Análisis de intención

Las secciones superiores reducen el espacio de lectura y dificultan subir el panel inferior. La meta es recuperar espacio visible y permitir llegar al final tanto de la página como de archivos largos, preservando las acciones existentes. Fuente: `ideation/intent-capture/intent-statement.md`; respuestas Q1, Q6 y Q7 de `requirements-analysis-questions.md`.

La [maqueta de Penpot](https://design.penpot.app/?screen=workspace&team-id=6609c272-5279-8153-8009-1b4adbaed3e4&project-id=6609c272-5279-8153-8009-1b4adbaf59cc&file-id=6609c272-5279-8153-8009-1b5dd0649963&page-id=6609c272-5279-8153-8009-1b5dd0649964) orienta la presentación; las respuestas confirmadas definen el comportamiento. [Q1–Q7]

## Requisitos funcionales

### Controles superiores

- **FR1:** Presentar una franja superior compacta con actividad de agentes y controles de terminal. [Q1, Q4]
  - Dado que hay actividad, al desplegar agentes se muestra su detalle; al minimizarlo deja de ocupar el espacio del detalle.
  - Dado que no hay actividad o falla su consulta, el estado correspondiente se comunica sin impedir usar los archivos.
- **FR2:** Identificar la actividad como histórica, sin afirmar que los agentes siguen ejecutándose. [Q4; `codekb/aidlc-viewer/business-overview.md`]
- **FR3:** El control accesible «Copiar ruta» copia la ruta de trabajo completa aunque se muestre abreviada. Un control de terminal permite elegir nueva ventana o nueva pestaña y muestra los errores existentes. [Q4]

### Archivos y pestañas

- **FR4:** Al abrir archivos, mantener una pestaña por ruta sin duplicados; seleccionar una pestaña muestra su archivo y cerrar una conserva las demás. [Q2]
- **FR5:** Antes de cambiar o cerrar un archivo con cambios sin guardar, ofrecer guardar, descartar o cancelar; cancelar mantiene el archivo y sus cambios. [Q2]
- **FR6:** Las pestañas duran la sesión de la vista; al recargar o cambiar de proyecto se cierran sin descartar silenciosamente cambios sin guardar. [Q3]
- **FR7:** Los Markdown abren en lectura formateada, con opción de código fuente y edición cuando se permita. Si un archivo no puede abrirse, el error se comunica sin perder silenciosamente los cambios pendientes. [Q5, Q7]
- **FR8:** Conservar edición y protección de cambios, recarga, copia de ruta, zoom, pantalla completa, navegación por referencias, acciones de IA y formatos admitidos existentes. [Q7]

### Espacio y desplazamiento

- **FR9:** Con la misma ventana de escritorio y el mismo archivo, el área visible del documento será mayor que antes del rediseño. La página permite subir el panel inferior y el archivo largo permite llegar a su final. [Q6; `ideation/intent-capture/intent-statement.md`]

## Requisitos no funcionales

- **NFR1:** Los controles de icono deben tener nombre accesible que identifique su acción y poder activarse con teclado. Fuente: Q4 y la necesidad de identificar «Copiar ruta»; criterio verificable mediante pruebas de accesibilidad de controles.
- **NFR2:** El contenido Markdown y sus referencias conservan las restricciones de seguridad existentes; no se habilita ejecución de contenido del archivo. Fuente: conservación de formatos y referencias [Q7] y `codekb/aidlc-viewer/architecture.md`.

## Restricciones

- Frontend Angular con componentes; interfaz y mensajes en español. Fuente: `aidlc/spaces/default/memory/project.md#Mandated` y `team.md#Code Style`.
- Antes de integrar en `main`, mantener 80 % de cobertura de líneas en Angular y servidor, y ejecutar ESLint y Prettier en CI. Fuente: `aidlc/spaces/default/memory/project.md#Mandated`.
- Conservar la protección existente de cambios sin guardar; la edición previa del repositorio es trabajo existente que debe preservarse. [Q2, Q3, Q7]

## Suposiciones

- Ninguna adicional.

## Fuera de alcance

- No se confirmó una exclusión adicional de producto para esta versión; el alcance positivo se limita a las respuestas Q1–Q7.

## Preguntas abiertas

- En Q3 se exige no descartar silenciosamente al recargar o cambiar de proyecto; la interacción concreta de recuperación o confirmación debe respetar las capacidades del navegador y verificarse durante la implementación.
- La comparación de FR9 requiere fijar la ventana, archivo y medición de referencia antes del cambio; no se ha fijado un tamaño concreto.
