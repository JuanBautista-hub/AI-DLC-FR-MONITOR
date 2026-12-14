# Seguridad, accesibilidad y recuperación — U5

Fuentes: `functional-spec.md` de U5, `requirements.md` y `contract-summary.md` (C1/C4).

Para U5, las reglas de selección, editabilidad y plantillas están en `functional-spec.md`; esta unidad de interfaz no tiene un `rules.md` separado.

| ID | Requisito | Verificación |
|---|---|---|
| NFR2.1 | Las acciones aplican la editabilidad de C1 y rechazan contextos cuya ruta o revisión ya no coincide. Markdown y mensajes se muestran como texto o por el render sanitizado existente. Solo una acción explícita de IA puede entregar el texto de la selección al consumidor de U6; no se cambia C4. | Verificar que una selección obsoleta no emite acciones, un documento protegido no habilita edición ni plantillas y una consulta local no envía datos. |
| NFR3.1 | Selección inicial de bloque, apertura del menú y sus acciones operables con teclado, con nombre accesible, foco visible y contraste de texto de al menos 4,5:1. El resultado anuncia recuentos separados de marcas válidas e inválidas y permite leer línea y motivo. | Recorrido por teclado desde la Previa y verificación de anuncio, foco y contraste en estilos activos. |
| NFR6.1 | Si no se puede enfocar con certeza la sección original en un borrador cambiado, abrir el editor sin salto y comunicarlo. El contexto deja de ser accionable al recargar una revisión distinta. Los errores existentes de guardado siguen visibles; no registrar el Markdown ni el texto seleccionado. | Cubrir borrador divergente con título reutilizado, recarga del mismo archivo, consumidor de IA no disponible y conflicto de guardado. |

## Evidencia de aceptación

- **NFR2.1:** comprobar con texto de prueba que las etiquetas y atributos HTML aparecen como texto o pasan por el sanitizador existente, sin convertirse en elementos activos. Un consumidor simulado registra las entregas: seleccionar, verificar o invalidar el contexto produce cero entregas; cada activación explícita de Preguntar IA o Resumir entrega una sola instantánea del bloque vigente. C4 conserva su contrato.
- **NFR3.1 / NFR6.1:** verificar que los controles y resultados se encuentran dentro de las regiones existentes de Previa y, al integrar U7, del panel. Comprobar que el estado sin marcas se anuncia sin quitar el foco. La interfaz concreta de U2 ya expone `Invariant.reason: string | null` en `src/app/workspace/models/workspace.models.ts`; consumir `ArtifactAnalyzerService.analyze(...).invariants` directamente y comprobar línea y motivo con resultados reales del analizador, sin repetir su parser. C5 documenta el subconjunto transversal, no obliga a descartar la extensión ya implementada por U2.
