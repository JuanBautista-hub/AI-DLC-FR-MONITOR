# Componentes lógicos — U6

Fuentes: `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`.

`AiActionsService` contiene la intención pendiente identificada y la instantánea. El shell escucha esa intención y abre su única instancia diferida de `AiViewComponent`; la vista consume cada identificador una vez y conserva la conversación y el cliente HTTP/SSE existentes. U7 accede al mismo punto de apertura para consultas rápidas. U5 no llama a C4.

**NFR4.1.** BDD primero y pruebas unitarias TDD; el CI de U8 valida cobertura global de líneas ≥80 % por separado en Angular y servidor, más lint y formato. **NFR5.1.** Reusar Angular 20, el servidor local y el asistente existente; verificar el recorrido a 1024 px.
