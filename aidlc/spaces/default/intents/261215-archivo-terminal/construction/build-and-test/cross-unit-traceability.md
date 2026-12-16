# Trazabilidad de archivo-terminal

Resultado: PASS, 9/9 identificadores con destino en code-generation, ninguno sin cubrir. Fuente: `aidlc engine sensor-traceability --stage build-and-test`. La asociación a código no garantiza que se cumplan todos los objetivos. Ver [plan](../code-generation/code-generation-plan.md), [pruebas](../code-generation/unit-test-instructions.md) y [resumen](../code-generation/code-summary.md).

| ID | Destino | Estado |
|---|---|---|
| FR1 | scripts/terminal-edits.mjs | Cubierto; la actualización al reconectar falló en Chromium |
| FR2 | src/app/terminal/terminal-view/terminal-view.component.ts | Cubierto |
| FR3 | src/app/terminal/terminal-view/terminal-view.component.spec.ts | Cubierto en Chrome Headless |
| FR4 | src/app/terminal/terminal-view/terminal-file.models.ts | Cubierto |
| FR5 | server/services/terminal-files.ts | Cubierto; riesgo concurrente |
| FR6 | server/services/terminal-files.ts | Cubierto |
| NFR1 | server/tests/archivo-terminal.test.js | Cubierto |
| NFR2 | server/routes/terminal-file-routes.ts | Cubierto |
| NFR3 | .github/workflows/ci.yml | Cubierto; formato local correcto tras el reintento |
