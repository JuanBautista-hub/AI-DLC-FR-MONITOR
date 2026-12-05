# Security Requirements — U2 (u2-pipeline-document)

Seguridad de pipeline y documento. Deriva de NFR4 (local-first).

## NFR4.3 — Render de documentos

- Markdown escapado y sandbox; no se ejecutan scripts del contenido.
- Rutas de documento confinadas a la raíz AI-DLC (sin `..` ni segmentos ocultos).
- Documentos no disponibles muestran aviso sin bloquear el resto.

## NFR4.4 — Errores

- Errores de API con RFC 9457; la UI no muestra detalles internos.
- Solo lectura del workspace.
