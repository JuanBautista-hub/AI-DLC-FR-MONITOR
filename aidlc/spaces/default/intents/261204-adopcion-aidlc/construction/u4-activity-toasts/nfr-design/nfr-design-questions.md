# NFR Design — U4 (u4-activity-toasts)

Diseño de patrones NFR de actividad y toasts.

## Q1. [Quality] Diseño de rendimiento

A. Actualización incremental del feed por SSE, sin recarga; toasts con cola limitada/ventana; sin caché persistente.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Q2. [DevSecOps] Diseño de seguridad

A. Escapado del texto de eventos/toasts; sin datos personales; solo lectura; errores RFC 9457 sin internos.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A

## Q3. [Architecture] Componentes lógicos y dominios de fallo

A. `ActivityFeedComponent` aislado; `ToastComponent` con cola limitada; un fallo no afecta al shell ni a otras vistas.
B. Otro diseño (describir).
X. Other (please specify)

[Answer]:A
