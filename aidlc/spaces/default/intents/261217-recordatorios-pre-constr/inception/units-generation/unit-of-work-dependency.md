# Unit of Work Dependency — Recordatorios opcionales de Pre-Construction

> Fuentes: `unit-of-work.md`, `components.md`, `decisions.md` y respuestas de `units-generation-questions.md`.

## Dependency DAG

- **U2 (`u2-pre-construction-banner`)** depende de **U1 (`u1-pre-construction-skeleton`)**: consume por HTTP y SSE nuevo la configuración, los prompts, las transiciones de estado y los artefactos de diseño que sirve U1.
- **U3 (`u3-pre-construction-design-view`)** depende de **U1 (`u1-pre-construction-skeleton`)** y de **U2 (`u2-pre-construction-banner`)**: usa `PreConstructionRemindersService` de U2 para leer artefactos/estado y marcar aprobado, y consume los datos y acciones servidos por U1.

El grafo es acíclico; no hay dependencias circulares. Esta descripción refleja solo la topología de dependencias.

```yaml
units:
  - name: u1-pre-construction-skeleton
    kind: service
    depends_on: []
  - name: u2-pre-construction-banner
    kind: ui
    depends_on: [u1-pre-construction-skeleton]
  - name: u3-pre-construction-design-view
    kind: ui
    depends_on: [u1-pre-construction-skeleton, u2-pre-construction-banner]
```

## Walking Skeleton (primera unidad resuelta del DAG)

**U1 (`u1-pre-construction-skeleton`) es la primera unidad resuelta del DAG y el slice integrado (walking skeleton).** Cumple la práctica del equipo de construir primero un slice mínimo de extremo a extremo que conecta las piezas reales del sistema: UI → ruta HTTP → módulo de dominio → disco.

- **Cómo se ejecuta antes de las unidades posteriores:** U1 incluye el dominio (`PreConstructionReminders`, `PreConstructionDesign`), la persistencia en `data/` (`preconstruction.reminders`), la ruta HTTP mínima con su stream SSE nuevo, y el servicio/banner Angular mínimo que la consume. Con `npm start` en `127.0.0.1:5600`, el usuario puede abrir el visor, cambiar el estado del intent a Construction, ver el banner «Opcional / Sugerido» con las acciones básicas y comprobar que la transición de estado (`skipped`, `enabled: false`) queda guardada en disco.
- **Cómo se verifica:** con una prueba de extremo a extremo real (servidor Express + SPA Angular + API + almacén local, sin mocks) que recorre el avance a Construction, la aparición del banner y la persistencia de la acción; las unidades U2 y U3 completan la experiencia del banner/prompts y la vista de Diseño sobre ese mismo slice.

## Integration Points

| Entre | Efecto / contrato | Tipo | Detalle |
|---|---|---|---|
| U1 → U2 | Configuración, prompts, transiciones de estado y artefactos de diseño | HTTP JSON síncrono | Rutas `/api/pre-construction/...` con validación y errores RFC 9457 (`application/problem+json`). |
| U1 → U2 | Notificación de cambios de recordatorios y artefactos | SSE nuevo | Stream SSE dedicado a Pre-Construction; el servicio Angular recibe actualizaciones por este stream (Q4 = B, Q6 = A). |
| U2 ↔ visor existente (`ViewerDataService` / `ViewerStateService`) | Estado del intent y transición a Construction | SSE existente del visor | Integración de U2 con el visor existente para evaluar la transición; **no forma parte de los contratos nuevos de U1**. |
| U2 → U3 | Estado de recordatorios, artefactos y acción de marcar aprobado | Servicio Angular compartido | `PreConstructionRemindersService` expone signals y métodos a `DesignView`. |
| U1 → U1 (interno) | Persistencia de configuración de proyecto | Almacén clave/valor local | Clave `preconstruction.reminders` en `server/infra/db.ts` (`data/viewer.db` o `data/viewer.json`). |
| U1 → disco | Lectura de `database-schema.md` y `ui-mockups.md` | Sistema de archivos | `<record>/inception/pre-construction/` del intent seleccionado, solo lectura y rutas confinadas. |

## Parallel Development Opportunities

No hay unidades independientes entre sí: la topología es una cadena con U2 dependiendo de U1 y U3 dependiendo de U1 y U2. Por tanto no existen pares de unidades sin dependencia que puedan construirse en paralelo en el estado actual del DAG.
