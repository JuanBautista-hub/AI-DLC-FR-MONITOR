# Observability Requirements — u4-history-diff

> Sources: U4 `functional-spec.md`, `rules.md`, inception `requirements.md`, C2/C2b in `contract-summary.md`, CodeKB `technology-stack.md`.

## Requirements

| ID | Requirement | Verification |
|---|---|---|
| NFR6.1 | The UI reports history/diff loading, empty history, missing artifact/revision, no differences, partial output and failure distinctly with accessible status/alert semantics. | Component tests assert status text and `aria-live`/`role` for every state. |
| NFR6.2 | Log unexpected Git execution failures without logging file content, secrets, command-line arguments containing user data, or absolute filesystem paths. | Tests inspect logger calls for relative artifact identity and verify sensitive/raw output is omitted. |

## Signals

- UI: current request state and safe Problem title; show a retry action only for recoverable failures.
- Server: error log for Git execution/parse failures, correlated to the normalized relative artifact path and status; no metrics pipeline or distributed tracing is introduced for the local app.
- No SLO/alerting target is defined for this local feature; the diff output cap is a user-visible response limit, not an availability SLO.

## Upstream alignment

- U4 `functional-spec.md` WF1–WF4 and `rules.md` BR4.2–BR4.5 define the UI-visible states.
- `requirements.md` NFR6 requires error/status feedback; `contract-summary.md` C2/C2b define problem responses.
- `technology-stack.md` confirms a local Express application with no remote observability service.
