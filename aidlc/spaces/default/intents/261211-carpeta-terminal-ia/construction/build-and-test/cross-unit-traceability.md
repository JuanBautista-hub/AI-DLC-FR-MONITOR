# Trazabilidad final

## Veredicto: FAIL

No hay DAG de Units en este alcance; la trazabilidad se valida en el nivel de etapa.

| ID | Estado | Etapa responsable | Archivo objetivo | Evidencia |
|---|---|---|---|---|
| FR1.1 | Cubierto | Code Generation | `src/app/project/project-picker/project-picker.component.ts` | Pruebas de selector y escenarios BDD |
| FR1.2 | Cubierto | Code Generation | `src/app/terminal/terminal-view/terminal-view.component.ts` | Pruebas de cola FIFO y estados PTY |
| FR1.3 | Cubierto | Code Generation | `src/app/ai/ai-view/ai-view.component.ts` | Pruebas de selección/configuración IA |
| FR1.4 | Cubierto | Code Generation | `server/ai.js` | Pruebas de historial y chat sin documentos |
| NFR1 | Cubierto | Code Generation | `server/ai.js` | Prueba de configuración pública sin claves secretas |
| NFR2 | No cubierto | Build and Test | Suite completa Angular y Node | Angular: 88.41 % (1145/1295 líneas). Node: 46.51 % en 22 archivos medidos (16 módulos de servidor y 6 pruebas), por debajo del 80 %. No hay una medición combinada con denominador común. |

### Evidencia

`aidlc engine sensor-traceability --stage build-and-test` devolvió `pass: false` y `uncovered: ["NFR2"]`. No se ha reducido ningún umbral ni se ha afirmado que el requisito de cobertura global esté cumplido.
