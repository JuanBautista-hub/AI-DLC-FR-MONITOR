# Rendimiento — U6

Fuentes: `functional-spec.md`, `requirements.md` y `technology-stack.md`.

| ID | Requisito | Verificación |
|---|---|---|
| NFR1.1 | La apertura del asistente y el streaming no deben bloquear el índice ni impedir localizar una sección en menos de 3 s. No se introduce un tiempo de respuesta del proveedor que no esté acordado. | Medir localización y salto con un documento de 500 líneas mientras un stream simulado entrega fragmentos; comprobar que los fragmentos se muestran progresivamente. |
