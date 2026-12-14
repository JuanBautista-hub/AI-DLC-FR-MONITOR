# External Dependency Map — Visor `.md` como espacio de trabajo AI-DLC

> Un **Bolt** es una pasada de construcción sobre una o más Units of Work, que termina en algo que corre.
> Elementos con puerta externa (API de terceros, ventanas de datos, aprobaciones, hand-offs de otro equipo) mapeados a los Bolts que los consumen. Ligero cuando el trabajo es AI-contained.

## Elementos con puerta externa

| Elemento | Tipo | Dueño | Tiempo | Bolt que bloquea | Si se retrasa |
|----------|------|-------|--------|------------------|---------------|
| Repositorio Git del workspace | Dato local | El propio proyecto | Inmediato | B3 (U4) | Se degrada el diff con aviso "sin versión previa" / "historial no disponible". |
| Chrome (o Chromium) para `karma`/Angular y BDD | Runtime local de pruebas | Entorno del desarrollador | Inmediato si está instalado | Checkpoint de cada Bolt | El comando de verificación declara el nivel que no corre; se ejecuta servidor + lo que sí corra, y se dice en la aprobación. |
| Proveedor de IA (`/api/ai/analyze`) | API existente | Backend `aidlc-viewer` (config del usuario) | Ya existe | B6 (U6) | Estado "IA no configurada" con aviso; no bloquea B1–B5. |
| Licencias de librerías Markdown y diff | Dependencias npm | Proyecto | Inmediato (install) | B3 (diff), U1 (render) | Se eligen librerías con licencia permisiva; sin bloqueo si ya están en el registro npm. |

## Sin bloqueos externos

- No hay approvals de terceros, ni hand-offs de otro equipo, ni ventanas de datos.
- Penpot/Docker se difirió; no bloquea ninguna Unit.
- Todo el trabajo es AI-contained en un único repositorio local.

**Veredicto:** sin bloqueos externos que condicionen la secuencia; a lo sumo dependencias locales de runtime de pruebas (Chrome), declaradas en el comando de verificación.
