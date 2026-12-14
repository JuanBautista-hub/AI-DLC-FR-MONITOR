# Especificación de infraestructura — U7: panel de herramientas

## Alcance y fuentes

U7 se ejecuta dentro del artefacto local `aidlc-viewer`. Fuentes: `performance-design.md`, `security-design.md`, `logical-components.md`, `functional-spec.md`, `components.md` y `contract-summary.md`. Los artefactos `scalability-design`, `reliability-design` y `observability-design` no se producen para esta Unit `ui`; no hay escalado, servicio resiliente ni plataforma de observabilidad que aprovisionar. La práctica de despliegue en `team.md` confirma que el servicio permanece local en `127.0.0.1:5600`; no hay nube ni entornos remotos.

## Deployment

| Facet | Choice | Rationale |
|---|---|---|
| Compute model | Sin recurso nuevo; UI Angular servida por el servidor local existente | U7 es una unidad de UI dentro del monolito local |
| Networking topology | Loopback `127.0.0.1:5600`; sin ingress público, VPC, subnet o egress nuevo | Hereda el entorno local confirmado por el equipo |
| Storage strategy | Sin almacenamiento nuevo; documentos permanecen en el árbol `aidlc/` y la configuración en su almacén local existente | Las elecciones del panel son transitorias y no requieren persistencia |
| Environments | Solo desarrollo local; no staging ni producción | No se introduce distribución remota |
| IaC approach | Ninguna IaC para U7 | No se aprovisionan recursos |
| Resource sizing | Sin sizing de servidor; carga de UI bajo demanda en la máquina de desarrollo | No hay servicio ni proyección de carga adicional |

## Infrastructure Services

| Service | Role | Configuration | Notes |
|---|---|---|---|
| Ninguno nuevo | — | — | U7 consume endpoints locales existentes C2/C2b/C3/C4 a través de los propietarios de U4/U6 |

## Shared Infrastructure

None. U7 no crea ni cambia recursos compartidos entre Units.

## Seguridad de infraestructura

No hay cambios a IAM, red, cifrado, secretos, reglas del host ni controles de acceso. Se preservan el bind local, la política de origen/token de los clientes y la validación de rutas del backend. No se propone exponer el servicio en una interfaz pública.
