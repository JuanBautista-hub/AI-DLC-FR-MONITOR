# Decisiones de stack — U7: panel de herramientas

## Fuentes y decisiones

Se mantiene el stack ya afirmado para este proyecto; U7 no selecciona infraestructura ni incorpora paquetes. Fuentes: `functional-spec.md`, `requirements.md` (NFR5) y `technology-stack.md` del CodeKB.

| Área | Decisión | Motivo y límite |
|---|---|---|
| UI | Angular 20 con componentes standalone y estado existente basado en signals | Dirección obligatoria del proyecto (NFR5); el panel reutiliza componentes y servicios existentes. |
| Estilos | Tailwind CSS 4 y tokens/estilos ya presentes | Mantiene consistencia visual; no se introduce un sistema de diseño paralelo. |
| Datos asíncronos | Clientes Angular existentes y sus observables/HTTP | Reutiliza C2/C2b/C3 y su manejo de errores; no crea un contrato de red nuevo. |
| Historial y diff | `VersionHistoryClient` y `DiffEngine` de U4 | U7 coordina selecciones; U4 conserva la propiedad de versiones, lectura de contenido y cálculo del diff. |
| Acciones por sección | `BlockActionsComponent` de U5 y servicios existentes | Evita duplicar comportamiento de edición, invariantes y acciones de bloque. |
| Asistente | `AiActionsService`/`AiAssistantComponent` existentes de U6 | Las consultas rápidas precargan texto; el envío sigue siendo una acción explícita de la persona. |
| Navegadores/plataforma | Uso local en `127.0.0.1:5600`, desktop-first, ancho mínimo aproximado de 1024 px | Hereda NFR5; no agrega compatibilidad móvil ni despliegue remoto. |

## Alternativas rechazadas

- No se agrega un cliente HTTP ni endpoints específicos de U7: duplicarían límites que poseen U4 y el backend existente.
- No se añade estado global o almacenamiento persistente para selecciones: las elecciones del panel son temporales y el estado de vista ya tiene propietario.
- No se incorpora una librería de UI: Angular/Tailwind existentes satisfacen la presentación y controles.

## Otras restricciones aplicables

- **NFR5.1** El panel debe ejecutarse dentro de la aplicación Angular 20/Tailwind 4 existente en el entorno local `127.0.0.1:5600` y mantener el diseño desktop-first con ancho mínimo aproximado de 1024 px; no añade compatibilidad móvil ni despliegue remoto.
- `NFR3.1` y `NFR3.2` conservan navegación por teclado, foco visible, nombres accesibles y contraste de 4.5:1.
- `NFR4` se satisface por los gates de CI definidos para el proyecto; su ejecución corresponde a U8, no a este panel.
- Los detalles de rendimiento de historial/diff no reciben un umbral nuevo en U7; el baseline sigue la decisión registrada en NFR1/Q4=B.
