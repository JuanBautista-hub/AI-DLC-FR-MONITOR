# Requisitos de rendimiento — U7: panel de herramientas

## Alcance y fuentes

Este documento concreta los NFR de rendimiento aplicables al panel U7. Fuentes: `functional-spec.md` de Functional Design, `requirements.md` (NFR1 y NFR5) y `contract-summary.md` (C2/C2b/C3). La entrada `rules` no se produce para U7 porque es una unidad `ui`; las reglas funcionales aplicables están recogidas en `functional-spec.md`, sin un `rules.md` independiente. El visor es local y de un solo usuario; no se prescribe una carga multiusuario.

## Requisitos

| ID | Requisito verificable | Verificación |
|---|---|---|
| NFR1.1 | Al usar «Saltar» desde el panel, el encabezado seleccionado debe quedar localizado y visible en menos de 3 segundos, conforme al umbral de NFR1. | Medir desde la activación de la acción hasta que el encabezado destino está visible en una muestra de secciones del artefacto estándar de aproximadamente 500 líneas; informar el máximo observado. |
| NFR1.2 | El selector debe mantener operable la vista principal mientras carga metadatos, etapas, archivos o versiones; el panel indica el estado sin bloquear la lectura del artefacto. | Verificar con respuestas diferidas y fallidas de C2/C3 que el contenido sigue disponible y que el estado de carga/error aparece. |
| NFR1.3 | No se establece en este Unit un umbral numérico nuevo para la carga del historial ni para el cálculo/render del diff. El baseline y el umbral futuro siguen la decisión de NFR1/Q4=B y pertenecen a la validación correspondiente de U4. | Registrar el tiempo observado en pruebas de integración como dato de baseline; no declarar cumplimiento de un objetivo que aún no se fijó. |

## Límites de recursos

No se introduce almacenamiento persistente, procesamiento en servidor, sondeo periódico ni consulta simultánea de historial para artefactos no seleccionados. Al cambiar el artefacto o la etapa, las respuestas obsoletas se descartan. Las solicitudes se realizan bajo demanda por la selección activa.
