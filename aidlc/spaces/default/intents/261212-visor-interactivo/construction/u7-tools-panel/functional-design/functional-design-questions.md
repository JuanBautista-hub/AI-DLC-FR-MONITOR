# Preguntas de diseño funcional — U7: panel de herramientas

## Contexto ya decidido

- U7 integra la tarjeta intent/rama/etapa/unidad, el selector de comparación, las acciones de sección y las consultas rápidas. No modifica el motor ni añade endpoints.
- U4 posee el historial y el cálculo de diferencias; U5 las cuatro acciones por bloque; U6 el asistente y su precarga sin envío automático.
- Se mantienen Previa/Raw/Diff, las protecciones de edición y los borradores de sesión.
- Fuentes: `inception/units-generation/unit-of-work.md`, `unit-of-work-story-map.md`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md` e `inception/contract-design/contract-summary.md`, relativas al intent.

## Q1 — Consultas rápidas

¿Qué consultas iniciales debe ofrecer el panel? Al pulsarlas se abre el asistente con el texto precargado; la persona revisa y envía. No se adjunta automáticamente ningún documento ni bloque.

- A. «Explicar este artefacto», «Identificar dudas y riesgos» y «Proponer próximos pasos».
- B. Una única entrada «Consultar al asistente», con la consulta vacía.
- X. Other (please specify)

[Answer]: A

## Q2 — Artefactos para comparar entre etapas

Al seleccionar otra etapa puede haber varios archivos y no existir una correspondencia unívoca con el artefacto abierto. ¿Cómo debe elegirse el destino?

- A. Mostrar los archivos disponibles de la etapa y exigir una selección explícita antes de comparar; no inferir equivalencias por nombre.
- B. Preseleccionar solo si existe un único archivo con el mismo nombre exacto; si falta o hay ambigüedad, pedir selección explícita. La persona confirma la comparación en todos los casos.
- X. Other (please specify)

[Answer]: A

## Límites y casos de borde que llevará el diseño

- Historial vacío, sin repositorio, artefacto ausente y error de lectura se muestran por separado; no impiden leer el documento.
- Rama desconocida no equivale a rama `null` confirmada por el servidor.
- Al cambiar de artefacto se descartan respuestas tardías y selecciones incompatibles, sin borrar borradores.
- Sin sección seleccionada se deshabilitan sus acciones; los títulos repetidos se identifican por posición e identidad de sección, no por texto.
- Los filtros reutilizan los existentes; las acciones de edición respetan la editabilidad del artefacto.
- El panel y el asistente no comparten una segunda conversación: U7 usa las entradas de U6 y muestra el rechazo durante una solicitud activa.
- Etiquetas, consultas y metadatos se representan como texto seguro; foco visible, teclado y restauración del foco al cerrar.
