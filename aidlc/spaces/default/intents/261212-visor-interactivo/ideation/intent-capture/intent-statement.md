# Intent Statement — Visor `.md` como espacio de trabajo AI-DLC

## Problem Statement

El visor de archivos `.md` actual muestra el contenido sin estructura ni acciones. Navegar y entender artefactos largos como `memory.md` —con secciones `Interpretations`, `Deviations`, `Tradeoffs` y `Open questions`— es lento porque no hay índice, contadores ni filtros [desc]. El problema central de esta iniciativa es esa dificultad de navegación y comprensión, no la falta de utilidades avanzadas por sí sola [Q1].

## Target Customer

El usuario principal es el desarrollador individual que corre AI-DLC en su propia máquina, en un entorno de un solo usuario local [Q2]. Se beneficia de menor tiempo de navegación en artefactos extensos y de una edición segura de invariantes y secciones dentro del mismo visor [Q2] [desc]. El cliente final queda fuera de esta primera versión [Q12].

## Success Metrics

- **Navegación más rápida:** localizar cualquier sección de un artefacto mediante el índice lateral en menos de 3 segundos [Q3].
- **Comprensión sin salir del visor:** revisar `Interpretations`, `Deviations`, `Tradeoffs`, `Open questions` y las invariantes `<!-- INVARIANT: ... -->` con 0 cambios de ventana a un editor externo, usando el índice y los contadores del panel izquierdo [desc] [Q9].
- **Acciones contextuales en el visor:** ejecutar las acciones por bloque/sección (editar, preguntar a la IA, resumir, verificar invariantes, comparar cambios) desde el propio visor, sin salir de él [desc] [Q9].

## Initiative Trigger

Los artefactos de AI-DLC crecieron lo suficiente (`memory.md`, records y diffs entre etapas) y leerlos en el visor actual se volvió un cuello de botella [Q4].

## Initial Scope Signal

- **Alcance del workflow (workflow-selected):** `feature` [scope].
- **Límite de producto confirmado:** esta primera versión no hará colaboración multiusuario ni tiempo real, y no persistirá ediciones en un servidor más allá de escribir el archivo [Q8].
- **Cobertura de la primera versión:** entrega las cuatro piezas del brief —esquema/filtros, vistas/diff, acciones contextuales y panel AI-DLC [Q9].
- **Límite técnico:** se permiten endpoints de backend nuevos (por ejemplo para diff/historial), pero no cambios al motor `aidlc` [Q10].

## Assumptions & Open Questions

- Las métricas de velocidad base (tiempo para localizar una sección y número de aperturas o cambios de ventana) se validarán contra el flujo actual tras implementar la Fase 1; todavía no existe una línea base medida [assumption].
