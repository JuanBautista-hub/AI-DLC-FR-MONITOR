**Reviewer:** aidlc-architecture-reviewer-agent

### Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-05T17:44:42Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/nfr-design/security-design.md > Controles (CSP y Rutas confinadas) | El diseño asigna la CSP y el confinamiento de rutas al "backend"/"Servidor", pero U2 es una unidad `ui` y el contrato C1 (`/api/document`) solo documenta respuestas 200/404: no hay cabecera CSP ni respuesta 400/403 por ruta fuera de la raíz AI-DLC. Esas obligaciones no quedan fijadas en ningún contrato, así que el backend podría no implementarlas y U2 no puede cumplir NFR4.3 por sí sola. | Registrar en el contrato compartido (C1, propietario backend) la cabecera CSP y el confinamiento de rutas, incluyendo respuestas 400/403 RFC 9457 para rutas inválidas, y precisar qué valida el cliente (por ejemplo, solo pasar rutas recibidas de la API, sin construirlas localmente). | New |
| R-02 | Major | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/nfr-design/security-design.md > Controles > Sanitización/escape | "HTML en sandbox (sin scripts)" repite el requisito pero no define un mecanismo: no dice cómo se renderiza el `kind: html` que el contrato C1 permite en `DocumentView`, ni con qué sanitizador, `<iframe sandbox>` y tokens, directivas CSP (`img-src`/`frame-src`) o `DomSanitizer`. Un implementador podría usar `innerHTML`/`bypassSecurityTrustHtml` y saltarse el control. Tampoco cubre los kinds `json`, `table` e `image` del mismo contrato. | Especificar por `kind` el mecanismo de renderizado y confinamiento (sanitización de Markdown/JSON, iframe con `sandbox` sin `allow-scripts`, imágenes como data URL del servidor) y las directivas CSP exactas, con criterios de aceptación verificables. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/nfr-design/logical-components.md > Dominios de fallo y blast radius | La tabla no incluye la caída del SSE (`/api/events`), aunque C2 exige que la UI reconecte y el timeline depende del refresco SSE; sin ese estado, una desconexión dejaría el timeline obsoleto en silencio. | Añadir el dominio "SSE caído" con su mitigación (reconexión con backoff, indicador de datos obsoletos y refresco manual) y reflejarlo en `performance-design.md`. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/nfr-design/security-design.md > Controles > Errores RFC 9457 | El contrato C1 define `Problem.detail`, pero el diseño no concreta qué campos muestra la UI; "sin detalles internos" es ambiguo entre el payload del backend y la presentación de la UI, y no garantiza que no se muestre `detail`. | Indicar que la UI muestra solo `type`/`title`/`status` (y un mensaje propio) y no `detail`/`instance`, o justificar qué puede mostrarse. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/nfr-design/logical-components.md > Aislamiento | Se afirma que `DocumentViewerComponent` está aislado y que un fallo de documento no afecta al timeline ni al shell, pero no se describe el mecanismo; dado que reutiliza `ViewerDataService`/`ViewerStateService` de U1 (servicios compartidos), un error no capturado en esa ruta podría propagarse. | Precisar que el componente captura y trata sus errores de carga (estado `error` de C4) y que los servicios compartidos no mantienen estado de error global que afecte a otras vistas. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261204-adopcion-aidlc/construction/u2-pipeline-document/nfr-design/performance-design.md > Presupuestos | Los presupuestos (<200 ms, <1 s) son medibles, pero no se dice cómo se verifican (instrumentación, prueba local o criterio de aceptación en Build and Test) ni se razona la alternativa "sin caché persistente". | Añadir cómo se comprobará cada presupuesto y una breve justificación de la decisión de no cachear (o aplazarlo explícitamente con dueño). | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-design | PASS | NFR4.2, NFR4.3 y NFR4.4 están declarados y mapeados a soluciones concretas; sin gaps, huérfanos ni objetivos inválidos. |

### Summary

El diseño cubre el alcance de una unidad `ui` y la trazabilidad de los tres NFR detallados es correcta. La preocupación principal es que dos controles de seguridad de NFR4.3 (CSP y confinamiento de rutas) se delegan al backend sin obligación contractual, y que el confinamiento del HTML se enuncia como intención sin mecanismo; el humano debería resolver ambos hallazgos Major antes de aprobar, aunque el umbral de la revisión permite READY.
