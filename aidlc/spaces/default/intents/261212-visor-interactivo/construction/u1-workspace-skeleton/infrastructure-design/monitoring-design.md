# Monitoring Design — u1-workspace-skeleton

> Unit `u1-workspace-skeleton` (UI). Fuentes: `nfr-design/security-design.md` (Observabilidad), `nfr-requirements/security-requirements.md` (NFR6).

## Alcance

Herramienta local; **no** hay APM ni stack de métricas en la nube. La observabilidad es de cliente + logs del servidor existente.

## Señales del cliente (U1)

| Señal | Dónde | Uso |
|-------|-------|-----|
| Estados de UI | Vista | `empty`, `loading`, `preview`, `raw`, `empty-doc`, `partial`, `error` con mensajes claros. |
| Errores de carga/refresco | Consola | Registro con `path` y código de error, sin datos sensibles. |
| Degradación | Vista | Un fallo de refresco SSE pasa a `partial` con aviso; no rompe la vista. |

## Logs del servidor (existentes)

- El `catch` global del servidor registra el detalle de errores y responde un problem+json genérico (RFC 9457). U1 **no** modifica el servidor.

## Sin alertas ni dashboards

- No aplica para una herramienta local de un solo usuario. Si se despliega en el futuro, se añadirá observabilidad en esa etapa.

## SLI/SLO

- NFR1.1 (salto < 3 s) se verifica con medición manual; no se instrumenta un SLO formal en local.
