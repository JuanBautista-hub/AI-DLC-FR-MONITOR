# Trazabilidad entre requisitos y código

Resultado de `aidlc engine sensor-traceability --stage build-and-test`: **fallo**, con NFR2 sin cobertura identificada.

| ID | Estado | Implementación reportada | Archivo objetivo |
|---|---|---|---|
| FR1.1 | Cubierto | Selector de carpeta Angular | `src/app/project/project-picker/project-picker.component.ts` |
| FR1.2 | Cubierto | Terminal Angular | `src/app/terminal/terminal-view/terminal-view.component.ts` |
| FR1.3 | Cubierto | Experiencia IA Angular | `src/app/ai/ai-view/ai-view.component.ts` |
| FR1.4 | Cubierto | Conversación IA en servidor | `server/ai.js` |
| NFR1 | Cubierto | Pruebas de privacidad y configuración IA | `server/ai.test.js` |
| NFR2 | Sin cobertura | El análisis determinista no encontró implementación/prueba asociada al requisito de cobertura | No identificado |

## Hallazgos

- FR1.1, FR1.2, FR1.3, FR1.4 y NFR1 tienen rutas de código reportadas por el verificador.
- NFR2 queda descubierto por el análisis de trazabilidad. La ejecución de cobertura demuestra 88.41 % para Angular y 56.65 % para Node; por tanto, el objetivo global permanece incumplido en Node.
- No se registraron criterios entregados entre unidades sin destino: el plan no define DAG de unidades y el verificador no reportó elementos `handed_off`.
