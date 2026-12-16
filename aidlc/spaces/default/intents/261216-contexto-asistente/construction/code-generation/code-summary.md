# Implementación: contexto del asistente

- `server/services/ai-project-context.ts` busca fragmentos localmente en el intent activo y CodeKB, con límites de exploración y exclusiones de rutas y enlaces. `server/services/ai.ts` aplica la preferencia guardada por proyecto, rechaza solicitudes con identidad desactualizada y añade las rutas y el origen de las fuentes al evento inicial. `server/routes/ai-routes.ts` permite cambiar la preferencia con la autorización local existente.
- `src/app/ai/ai-view/ai-view.component.ts` pide consentimiento, presenta las fuentes por respuesta y reinicia el estado visible si cambia el proyecto. `src/app/project/project-picker/project-picker.component.ts` notifica ese cambio. `src/app/ai/ai-actions.service.ts` valida las fuentes y admite mensajes auxiliares del proveedor sin detener la respuesta.
- `server/tests/ai-project-context.test.js`, `src/app/ai/ai-view/ai-view.component.spec.ts`, `features/ai-project-context.feature` y `features/steps/ai-project-context.steps.ts` verifican recuperación, consentimiento, aislamiento, fuentes, alcance de bloque y límites.

## Evidencia

- Compilación TypeScript del servidor correcta; 15 pruebas focalizadas del servidor aprobadas.
- 24 pruebas Angular focalizadas aprobadas; 11 escenarios y 158 pasos BDD aprobados entre las dos características de IA.
- ESLint sin errores en los archivos comprobados. La configuración actual no cubre el archivo de pasos de Cucumber.
- Las suites completas y la cobertura global corresponden a Build and Test. No se llamó a proveedores reales.

## Desviaciones

Los escenarios se redactaron antes de implementar, pero sus definiciones ejecutables y parte de las pruebas Angular se añadieron después de la primera implementación. Solo las dos pruebas iniciales de recuperación se ejecutaron en rojo antes de añadir su módulo.
