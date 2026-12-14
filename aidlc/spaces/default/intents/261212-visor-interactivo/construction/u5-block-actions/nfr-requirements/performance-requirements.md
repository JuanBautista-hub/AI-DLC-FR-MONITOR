# Rendimiento — U5

Fuentes: `functional-spec.md` de U5 y `requirements.md` de Inception.

| ID | Requisito | Verificación |
|---|---|---|
| NFR1.1 | La incorporación de las acciones contextuales mantiene el objetivo existente de localizar y mostrar una sección desde el índice en menos de 3 s. Seleccionar un bloque y verificar invariantes son operaciones locales; no dependen de una petición HTTP. | Ejecutar la comprobación del índice con las acciones habilitadas y verificar que selección y validación no inician llamadas de red. No fijar un SLO nuevo de carga o Diff. |

Medir en Chrome con el visor local a 1024 px: abrir un fixture Markdown de aproximadamente 500 líneas con secciones anidadas, esperar a que Previa e índice estén disponibles, y partir desde el índice sin un encabezado seleccionado. Medir desde que se indica el título a localizar hasta que su encabezado entra en el área visible tras activarlo. Registrar documento, navegador y duración; conservar el límite de menos de 3 s y distinguir esta medición de la carga inicial.
