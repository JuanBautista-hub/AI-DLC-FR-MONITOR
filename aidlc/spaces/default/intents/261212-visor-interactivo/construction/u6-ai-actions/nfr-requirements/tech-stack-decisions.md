# Decisiones técnicas — U6

Fuentes: `technology-stack.md`, `requirements.md`, `functional-spec.md` y `contract-summary.md`.

| ID | Requisito | Verificación |
|---|---|---|
| NFR4.1 | Mantener BDD antes de implementar, pruebas unitarias TDD y cobertura global de líneas ≥80 % por separado para Angular y servidor. El CI de U8 debe ejecutar lint y formato antes de integrar. | Ejecutar pruebas de U6 y controles de la suite ensamblada, sin reducir umbrales. |
| NFR5.1 | Reusar Angular 20 y la instancia existente del asistente; mantener el servidor local y compatibilidad de escritorio a 1024 px. | Compilar y comprobar apertura desde workspace y panel con el mismo asistente a 1024 px. |
