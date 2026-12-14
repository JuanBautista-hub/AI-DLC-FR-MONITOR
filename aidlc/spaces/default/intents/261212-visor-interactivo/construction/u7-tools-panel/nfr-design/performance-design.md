# Diseño de rendimiento — U7: panel de herramientas

## Alcance y fuentes

Aplica a la coordinación de UI del panel, no al servidor ni al cálculo de diferencias. Fuentes: `performance-requirements.md`, `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md` y `contract-summary.md` (C2/C2b/C3). `scalability-requirements.md`, `reliability-requirements.md` y `observability-requirements.md` no se producen para U7 porque es una unidad `ui`; no se añaden requisitos de servicio, despliegue o telemetría.

## Decisiones de diseño

| ID | Solución | Consecuencia |
|---|---|---|
| NFR1.1 | El salto a sección usa la identidad del encabezado ya analizado por el visor. No vuelve a analizar el documento ni solicita red para navegar. El tiempo se mide desde la acción hasta que el destino queda visible; el máximo registrado en el artefacto de referencia debe ser <3 s. | Mantiene el camino local y evita acoplar el salto a latencia de APIs. |
| NFR1.2 | Carga de metadatos, detalle de intent, archivos y versiones bajo demanda. Cada solicitud tiene identidad de contexto; al cambiar selección, se ignora una respuesta tardía. Estados de carga/error se muestran en el panel sin bloquear el área del artefacto. | Evita trabajo para destinos no seleccionados y mantiene la lectura disponible. |
| NFR1.3 | No se añade caché propia ni se define un presupuesto nuevo para historial/diff. U4 conserva la lectura C2b y el cálculo; se mide el baseline en pruebas de integración sin afirmar un umbral no aprobado. | No duplica cachés ni arriesga datos obsoletos. |

## Secuencia de solicitudes

1. Al abrir el panel se reutilizan el estado de vista y metadatos disponibles.
2. Al abrir comparación se solicita la lista necesaria para el intent y solo se carga el historial de los artefactos que la persona elige.
3. Al confirmar, U4 realiza las lecturas/versiones y el cálculo que posee; U7 representa progreso/estado que recibe.
4. Una nueva selección invalida la asociación lógica de respuestas anteriores; cancelación física solo se usa si el cliente existente la admite.

No se introduce polling, prefetch de todas las versiones, CDN, pool de conexiones ni almacenamiento persistente. Esto es una herramienta local de un usuario, no una API de alto tráfico.

## Verificación

- Para NFR1.1 ejecutar la medición en el documento estándar de aproximadamente 500 líneas y registrar el máximo observado.
- Para NFR1.2 retrasar y fallar cada fuente C2/C3; comprobar lectura del documento, render de estado y descarte de respuestas antiguas.
- Para NFR1.3 registrar mediciones observadas de carga/diff como baseline, sin criterio pass/fail hasta que U4 acuerde el umbral.
