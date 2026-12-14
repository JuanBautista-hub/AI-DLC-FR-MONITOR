# Observability Design — u4-history-diff

> Sources: U4 `performance-requirements.md`, `security-requirements.md`, `scalability-requirements.md`, `reliability-requirements.md`, `observability-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md` C2/C2b.

## UI states and signals

| State/signal | Presentation | Accessibility |
|---|---|---|
| Loading history/content | Progress label on Diff tab | `role="status"`, polite live region |
| No history | “Sin historial Git disponible” and empty version selector | `role="status"`; document tabs remain active |
| No differences | “Sin diferencias entre estas versiones” | `role="status"` |
| Missing stage artifact | Name the stage/artifact that is unavailable | `role="alert"` or status based on recoverability |
| Truncated diff | “Diff parcial: se muestran 1.000 de N líneas” | `role="status"`; visible count is text, not color alone |
| API/Git error | Safe RFC 9457 title/detail where suitable; explicit retry | `role="alert"`; no stack trace or absolute path |

Before each hunk, display a visible type label: `Añadidas`, `Eliminadas`, or `Contexto`. The `+`/`−` prefixes and color are secondary cues; each change remains identifiable without color.

Diff text uses `--color-ink` on `--color-panel` in both themes. A component-level contrast test reads the light/dark token values from the existing theme stylesheet, computes WCAG relative luminance, and asserts a ratio of at least 4.5:1; the same test asserts the three hunk labels and status-region text.

## NFR-to-design mapping

| ID | Design solution | Validation |
|---|---|---|
| NFR6.1 | Implement the six distinct History/Diff states in the table above and announce each through the corresponding live/status/alert region. | Angular component tests assert every state and its accessible announcement. |
| NFR6.2 | Log unexpected Git execution/parse failures with status, error category and normalized relative path only; omit content, credentials, absolute path and raw command output. | Handler tests inspect captured log fields and ensure restricted values are absent. |

## Server logging

- Log unexpected Git execution and parse failures with severity, error category, and normalized relative artifact path.
- Do not log revision content, raw stderr, full absolute paths, credentials, or command lines with query data.
- No metrics backend, dashboards, distributed tracing, or notification channel is introduced for the local-only tool.

## SLI/SLO

No availability or latency SLO is defined for U4. The 1,000-line display bound is an observable completeness indicator, not an SLO. History operation results are classified as `ready`, `empty`, `missing`, `stale`, `truncated`, or `error` for local testing and user feedback.

## Upstream alignment

- U4 `observability-requirements.md` NFR6.1/NFR6.2 and `reliability-requirements.md` NFR4.1/NFR4.2 define statuses and safe logging.
- U4 `security-requirements.md`, `scalability-requirements.md`, `performance-requirements.md` and `tech-stack-decisions.md` constrain logging, output size and platform scope.
- `functional-spec.md` WF1–WF4 and C2/C2b in `contract-summary.md` define response and recovery states.
