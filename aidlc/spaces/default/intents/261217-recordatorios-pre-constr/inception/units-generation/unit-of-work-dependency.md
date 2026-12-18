# Dependencias de unidades — Recordatorios opcionales de Pre-Construction

> Fuentes: `unit-of-work.md`, `components.md`, `decisions.md` y respuestas de `units-generation-questions.md`.

## DAG de dependencias

- **U2 (`u2-pre-construction-banner`) depende de U1 (`u1-pre-construction-backend`)**: consume la API HTTP y el SSE dedicado para configuración, acciones, estado y artefactos.
- **U3 (`u3-pre-construction-design-view`) depende de U2 (`u2-pre-construction-banner`)**: utiliza `PreConstructionRemindersService` para consultar artefactos y estado y marcar recordatorios como aprobados. La dependencia de U1 es transitiva a través de U2.

El grafo es acíclico y representa dependencias reales; no prescribe una secuencia económica ni un camino crítico.

```yaml
units:
  - name: u1-pre-construction-backend
    kind: service
    depends_on: []
  - name: u2-pre-construction-banner
    kind: ui
    depends_on: [u1-pre-construction-backend]
  - name: u3-pre-construction-design-view
    kind: ui
    depends_on: [u2-pre-construction-banner]
```

## Puntos de integración

| Entre | Efecto / contrato | Tipo | Detalle |
|---|---|---|---|
| U1 → U2 | Configuración, acciones, prompts y artefactos | HTTP JSON síncrono | Rutas `/api/pre-construction/...`; validación y errores `application/problem+json` (RFC 9457). |
| U1 → U2 | Avisos de cambios de recordatorios y artefactos | SSE dedicado nuevo | El servicio Angular recibe actualizaciones por el stream específico de Pre-Construction (Q6 = A). |
| Visor existente → U2 | Estado del intent y transición a Construction | SSE/servicios existentes | Se reutiliza el mecanismo existente para detectar el avance a Construction; no se duplica con un evento nuevo. |
| U2 → U3 | Estado, artefactos y acción de marcar aprobado | Servicio Angular compartido | `PreConstructionRemindersService` expone signals y métodos a `DesignView`. |
| U1 → almacén local | Persistencia de configuración del proyecto | Clave/valor | Clave `preconstruction.reminders` en `server/infra/db.ts`, respaldada por `data/viewer.db` o `data/viewer.json`. |
| U1 → árbol AI-DLC | Lectura de artefactos | Sistema de archivos, solo lectura | `<record>/inception/pre-construction/` del intent seleccionado; rutas confinadas. |

## Paralelismo

No hay pares independientes: U2 depende de U1 y U3 depende de U2. La topología actual es una cadena.
