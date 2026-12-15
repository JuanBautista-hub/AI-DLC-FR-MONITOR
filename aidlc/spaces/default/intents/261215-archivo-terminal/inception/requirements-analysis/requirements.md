# Requisitos: archivo actual en la terminal

## Intención

Permitir consultar y modificar archivos del proyecto sin abandonar la terminal. Fuentes: [intención](../../ideation/intent-capture/intent-statement.md), [resumen de iniciativa](../../ideation/approval-handoff/initiative-brief.md), [preguntas](requirements-analysis-questions.md).

## Requisitos funcionales

- **FR1**: Mostrar encima de la terminal una lista con dos secciones o etiquetas diferenciadas: (a) archivos modificados o creados por el agente de IA mediante sus herramientas de edición durante la sesión actual y (b) el archivo actualmente seleccionado por la persona en el visor. Permitir abrir y operar sobre ambos. La sesión abarca desde la apertura del workspace/intent hasta su cierre o reinicio explícito. Ordenar los archivos de la sesión por última modificación y actualizar la lista automáticamente en menos de un segundo tras cada evento del filesystem watcher o la finalización de una herramienta de edición de la IA. `git status` / watcher pueden detectar cambios, pero no atribuyen por sí solos su autoría al agente. Fuente: [intención aprobada](../../ideation/intent-capture/intent-statement.md) y precisiones de la persona en esta conversación.
- **FR2**: Ofrecer las acciones estándar del visor: abrir/ver contenido, editar en línea, guardar cambios, recargar desde disco, descartar cambios locales y copiar la ruta relativa. Permitir también analizar el archivo con IA y hacerle preguntas sobre él. Fuente: [intención aprobada](../../ideation/intent-capture/intent-statement.md) y precisiones de la persona en esta conversación.
- **FR3**: Si no hay archivo disponible, mostrar «No hay ningún archivo seleccionado». Fuente: intención.
- **FR4**: Marcar el archivo con un indicador de estado modificado (dirty). Antes de cambiar de archivo o recargar con cambios locales sin guardar, comprobar el disco y aplicar esta matriz: sin cambio externo, ofrecer Guardar, Descartar o Cancelar; con cambio externo, ofrecer únicamente «Recargar desde disco (descartar local)», «Guardar como copia» o «Cancelar». Cancelar conserva el contenido y el archivo actual; si falla el guardado, no se completa el cambio y se conserva intacta la edición. Fuente: [preguntas de requisitos](requirements-analysis-questions.md), Q1–Q2, y precisiones de la persona en esta conversación.
- **FR5**: Verificar al guardar si el archivo cambió externamente. Ante un conflicto con cambios locales, prohibir la sobrescritura directa y aplicar las opciones de FR4. «Guardar como copia» permite seleccionar un destino solo dentro de la raíz del proyecto y bloquea rutas excluidas por FR6, incluidas las que intenten eludir el límite mediante enlaces simbólicos. Si el destino ya existe, pedir confirmación antes de sobrescribirlo. Si falla el guardado, conservar intacto el contenido del editor y mostrar una alerta con el error. Fuente: [preguntas de requisitos](requirements-analysis-questions.md), Q2, y precisiones de la persona en esta conversación.
- **FR6**: Permitir abrir y editar únicamente archivos dentro de la raíz del proyecto, excluyendo archivos binarios y los patrones `.git/**`, `node_modules/**`, `.env*`, `*.pem`, `*.key`, `id_rsa*`, `credentials.json` y `secrets.*`. Bloquear la apertura de archivos restringidos y mostrar en la UI un mensaje claro de acceso denegado. Fuente: [preguntas de requisitos](requirements-analysis-questions.md), Q3, y precisiones de la persona en esta conversación.

## Requisitos no funcionales

- **NFR1**: Rechazar el acceso fuera de la raíz del proyecto y a las exclusiones de FR6, incluidas las rutas simbólicas que permitan eludir esos límites; comprobarlo con pruebas de acceso. Fuente: [preguntas de requisitos](requirements-analysis-questions.md), Q3, y precisiones de la persona en esta conversación.
- **NFR2**: Las respuestas de error de la API deben seguir RFC 9457 (`application/problem+json`). Fuente: reglas del proyecto.
- **NFR3**: Antes de integrar a `main`, CI debe verificar al menos 80 % de cobertura de líneas tanto en Angular como en servidor y ejecutar lint y comprobación de formato. Fuente: reglas del proyecto.

## Restricciones y alcance

La interfaz nueva utiliza componentes Angular. No se incluyen edición simultánea por varias personas ni operaciones que no existan en otras vistas. No hay fecha límite definida. Fuentes: reglas del proyecto, intención y preguntas de entrega Q2.

## Contexto existente y riesgos

El análisis parcial de [arquitectura](../../../../codekb/aidlc-viewer/architecture.md), [estructura](../../../../codekb/aidlc-viewer/code-structure.md) y [resumen del sistema](../../../../codekb/aidlc-viewer/business-overview.md) señala que el acceso actual a archivos suele estar limitado a `aidlc` y que el observador no proporciona por sí solo una lista de todos los cambios. La implementación deberá comprobar los puntos de integración sin ampliar indebidamente el acceso.

## Assumptions & Open Questions

La identificación de archivos del agente requiere asociarlos con sus herramientas de edición durante la sesión; `git status` / watcher por sí solos no prueban autoría. Las reglas de conflicto no autorizan sobrescribir una versión externa.
