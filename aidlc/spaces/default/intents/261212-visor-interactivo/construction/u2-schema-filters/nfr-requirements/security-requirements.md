# Security Requirements — u2-schema-filters

> Unit `u2-schema-filters` (`ui`). Fuentes: NFR2 en `requirements.md`, `functional-spec.md`, reglas en `rules.md`, renderer seguro existente en U1.

## Requisitos detallados

| ID | Requisito | Medición / aceptación |
|----|-----------|-----------------------|
| NFR2.1 | El análisis y resaltado tratan el Markdown como dato no confiable. Ningún texto del documento se convierte en atributo o HTML ejecutable; la Vista Previa continúa usando el render seguro de U1 y sus bloques/correspondencias de línea se crean desde código de la aplicación. | Casos con HTML crudo, cierres malformados, atributos y payloads de script no ejecutan contenido ni modifican atributos de wrappers. |
| NFR2.2 | U2 no amplía el acceso de red ni lee rutas arbitrarias: recibe únicamente el contenido cargado por U1 y devuelve análisis en memoria. | Inspección de dependencias y pruebas: el `ArtifactAnalyzerService` no usa red, disco ni path para leer archivos. |

No introduce autenticación, autorización, almacenamiento ni endpoints nuevos; mantiene los controles de seguridad de U1 y del backend.
