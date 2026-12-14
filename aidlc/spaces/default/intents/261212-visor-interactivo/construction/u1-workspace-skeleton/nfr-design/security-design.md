# Security Design — u1-workspace-skeleton

> Fuentes: `security-requirements.md`, `functional-spec.md`, `contract-summary.md` (C1, C3), `components.md` (ADR-001). Unit de UI de solo lectura.

## Defensa en profundidad (NFR2)

| NFR | Diseño |
|-----|--------|
| NFR2.1 (XSS) | `marked` → HTML → `DOMPurify` con **allowlist estricta** (sin `<script>`, sin `on*`, sin `javascript:`); **nunca** `bypassSecurityTrustHtml` con contenido del documento. |
| NFR2.2 (/raw) | `image`/`html` por `GET /raw/<path>` (ya con `CSP sandbox` sin scripts); iframe `sandbox` en `ContentView`. |
| NFR2.3 (rutas) | El servidor confina con `resolveSafe`; la UI solo pasa `path` ya validado; no construye rutas fuera de `aidlc/`. |
| NFR2.4 (secretos) | U1 no maneja el token de escritura ni lo persiste; sin `localStorage` de token. |
| NFR2.5 (solo lectura) | U1 sin `PUT`; acciones de escritura en U3. |
| NFR2.6 (errores) | Errores RFC 9457 → estado `error`/`partial` sin trazas internas. |

## Allowlist de DOMPurify (ilustrativa)

```ts
// Configuración: etiquetas/atributos benignos de Markdown renderizado.
const CLEAN = {
  ALLOWED_TAGS: ['h1','h2','h3','h4','h5','h6','p','ul','ol','li','blockquote','pre','code','table','thead','tbody','tr','th','td','a','strong','em','hr','br','img','span'],
  ALLOWED_ATTR: ['href','title','id','class','alt','src'],
  ALLOW_DATA_ATTR: false,
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/raw\/)/i, // sin data:/javascript:
};
// DOMPurify.sanitize(markedHtml, CLEAN) — sin ADD_ATTR peligrosos ni HTML crudo.
```

## Observabilidad (NFR6)

La vista expone los estados `empty`, `loading`, `preview`, `raw`, `empty-doc`, `partial`, `error` con mensajes claros; `empty-doc` aparece cuando un documento de texto no tiene contenido (no para `image`/`html`, que usan `/raw`). Los fallos de carga/refresco se registran en consola sin datos sensibles; un fallo de refresco pasa a `partial`, no a `error`.

## Controles adicionales

- Enlaces externos: forzar `rel="noopener noreferrer"` en el HTML sanitizado (post-proceso sobre nodos `<a>`), sin permitir `target=_blank` sin `noopener`.
- Imágenes: solo `src`/`alt`; sin `data:` salvo que sea necesario (se prefiere `/raw`).
- Accesibilidad (NFR3): foco visible, `aria` en pestañas Previa/Raw, landmarks.

## Riesgo aceptado

- Herramienta local (`127.0.0.1`), sin multiusuario ni exposición de red; el token de escritura no aplica a U1.
