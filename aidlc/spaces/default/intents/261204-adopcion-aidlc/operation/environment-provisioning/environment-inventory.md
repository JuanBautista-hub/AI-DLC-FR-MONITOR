# Inventario de entornos

## Entorno local

| Entorno | Ubicación | Gestión | Estado |
|---|---|---|---|
| Desarrollo local | `127.0.0.1:5600` | `npm start` | Disponible para validación local |

## Entornos no provisionados

- AWS dev, staging y producción: no aplican.
- VPC, subredes, grupos de seguridad y NACL: no aplican.
- Secrets Manager y Parameter Store: no aplican.
- Recursos IaC o stacks cloud: no existen en este alcance.

## Coste y seguridad

El entorno actual no crea coste cloud. No se introducen credenciales, secretos ni controles de red remotos.

## Inputs revisados

- `construction/ci-pipeline/ci-config.md`: confirma que no existe un entorno remoto que provisionar.
- `operation/deployment-pipeline/cd-config.md`: confirma que el CD remoto y los artefactos de despliegue no aplican.
- `infrastructure-specification`: no existe porque no se definió infraestructura AWS.
