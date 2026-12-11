# Quality Gates

## Gates de Pull Request

| Gate | Criterio | Resultado actual |
|---|---|---|
| Formato | Prettier sin cambios pendientes | Pendiente de habilitar CI |
| Lint | ESLint sin errores | Pendiente de habilitar CI |
| BDD | `npx cucumber-js` sin fallos | Verificado localmente: 56 escenarios, 561 pasos |
| Unitarias | `npm test` sin fallos | Verificado localmente: 230 pruebas |
| Cobertura | Al menos 80% de líneas | Verificado localmente: 93.1% de `src/` |
| Build | `npm run build` con código 0 | Verificado localmente; mantiene dos avisos de hojas de estilo |

## Política

- Ningún PR se integra a `main` si falla un gate.
- No se permite bajar el umbral de cobertura para hacer pasar el pipeline.
- Los avisos de hojas de estilo deben resolverse antes de declarar el build completamente limpio.
- El backend no está incluido en la cobertura Karma actual; cuando se habilite CI debe incorporarse un runner de cobertura para `server/` o documentarse una estrategia equivalente aprobada.

## Revisión de alcance

La trazabilidad transversal sigue señalando obligaciones de proceso y CI sin cobertura automática. Esto no bloquea la configuración local actual, pero sí bloquea declarar un pipeline CI operativo hasta que exista un proveedor y un workflow ejecutable.
