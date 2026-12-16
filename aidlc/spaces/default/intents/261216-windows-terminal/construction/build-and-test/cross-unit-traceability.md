# Trazabilidad final

No hay unidades separadas para este cambio. La integración conecta `terminal-view.component.ts` con `windows-terminal-routes.ts` y `windows-terminal.ts`.

| Criterios | Evidencia | Resultado |
|---|---|---|
| FR1, FR2, FR3 | Smoke Chromium + Windows Terminal; escenarios Cucumber de selección del destino y cambio de proyecto. | Cubiertos |
| FR4, NFR1 | `windows-terminal.test.js`, escenarios Cucumber y pruebas Angular de error. | Cubiertos |
| NFR2 | Chromium inspeccionó tráfico de lanzamiento; UI Automation confirmó que las sesiones sobrevivieron al cierre de la instancia de prueba. | Cubierto |
