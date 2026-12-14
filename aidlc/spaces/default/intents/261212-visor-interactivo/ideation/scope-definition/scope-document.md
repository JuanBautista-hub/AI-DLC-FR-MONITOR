# Documento de Alcance — Visor `.md` como espacio de trabajo AI-DLC

> Fuentes: `intent-statement.md` (alcance del workflow y límite de producto), `feasibility-assessment.md` (viabilidad por pilar) y `constraint-register.md` (restricciones TC/OC/RC).

## 1. Declaración de alcance

Evolucionar el visor de solo lectura en un espacio de trabajo interactivo con cuatro pilares —esquema/filtros, modos de vista y edición, acciones contextuales y panel lateral AI-DLC—, entregados de forma incremental y sin tocar el motor `aidlc` [intent-statement] [constraint-register TC7].

## 2. Dentro del alcance

| Pilar | Capacidad | Prioridad (MoSCoW) | Fase |
|-------|-----------|--------------------|------|
| Esquema/filtros | Índice por encabezados (`Interpretations`, `Deviations`, `Tradeoffs`, `Open questions`), contador de invariantes `<!-- INVARIANT: ... -->`, filtros rápidos | Must-have | 1 |
| Lectura | Vista Previa y Código Fuente (Raw) sobre el contenido ya cargado | Must-have (base existente) | 1 |
| Parser | Adoptar librería Markdown con AST (base del esquema y de acciones por sección) | Enabler (Must) | 1 |
| Vistas/diff | `Comparar Cambios (Diff)` contra versiones previas vía historial de git | Should-have | 2 |
| Acciones contextuales | Editar, Preguntar IA, Resumir, Verificar Invariantes por bloque/sección | Should-have | 2–3 |
| Edición | Modo de edición dual (editar y previsualizar) | Could-have | 3 |
| Panel AI-DLC | Historial/diff entre etapas, vinculación al intent/ejecución, acciones rápidas al Asistente IA | Could-have | 3 |

## 3. Fuera del alcance

- Sin colaboración multiusuario ni tiempo real [Q6=A] [intent-statement].
- Sin persistencia de ediciones en un servidor más allá de escribir el archivo [Q6=A] [intent-statement].
- Sin cambios al motor `aidlc` [Q6=A] [constraint-register TC7].
- Sin exportación a otros formatos (PDF/Word) ni compartición externa [assumption: no se pidió; se propone excluir salvo objeción].

## 4. Priorización (MoSCoW)

- **Must-have:** esquema/índice por encabezados, contador de invariantes y filtros rápidos; parser Markdown con AST como habilitador previo [Q2=A] [Q3=B].
- **Should-have:** Diff contra versiones previas; acciones contextuales (cuando entren, las cuatro: Editar, Preguntar IA, Resumir, Verificar Invariantes) [Q7=A].
- **Could-have:** edición dual y panel lateral AI-DLC completo.
- **Won't-have (esta iniciativa):** multiusuario/tiempo real, persistencia en servidor, cambios al motor `aidlc`.

## 5. Plan por fases (3 iteraciones incrementales)

### Fase 1 — MVP de lectura y esquema
- Adoptar la librería Markdown con AST (dependencia primero) [Q3=B].
- Panel izquierdo: índice por encabezados, contador de invariantes, filtros rápidos [Q1=A].
- Pestañas Vista Previa y Raw; se conserva la edición existente.
- Criterio de aceptación: abrir un artefacto largo, ver el índice y los contadores, filtrar, y alternar Previa/Raw sin salir del visor.

### Fase 2 — Acciones y Diff
- Diff contra versiones previas mediante un endpoint nuevo de historial de git (backend propio) [Q2=A de viabilidad] [Q1=B de viabilidad] + librería de diff.
- Acciones por bloque/sección sobre el texto (Editar, Preguntar IA, Resumir, Verificar Invariantes) [Q7=A].
- Criterio de aceptación: comparar un archivo con su versión anterior en git y ejecutar acciones sobre una sección sin salir del visor.

### Fase 3 — Integración con IA y edición
- Modo de edición dual (editar + previsualizar) usando el guardado por `mtime`/token existente.
- Panel lateral AI-DLC: historial/diff entre etapas (Construcción vs Operación), vinculación al intent/ejecución actual y acciones rápidas al Asistente IA flotante.
- Criterio de aceptación: desde el panel, comparar dos etapas y lanzar una acción de IA con el contexto del intent.

## 6. Dependencias clave

- Parser Markdown con AST → habilita esquema/índice y acciones por sección [Q3=B].
- Endpoint de historial de git → habilita el Diff [viabilidad Q2=A, Q1=B].
- Librería de diff → habilita la vista Diff [viabilidad Q3=A].
- Servicios IA existentes (`/api/ai/analyze`) → habilitan Preguntar IA/Resumir [feasibility-assessment].
- `/api/intent` → habilitan la vinculación al intent del panel [feasibility-assessment].

## 7. Assumptions & Open Questions

- Se asume que la secuencia "valor primero" se respeta dentro de la restricción de dependencias: parser AST se adopta como habilitador, pero el valor visible inicial es el esquema/filtros [Q4=A] [Q3=B] [assumption].
- Se asume que la exportación a otros formatos queda fuera salvo que se pida lo contrario [assumption].
- Queda abierto el detalle de rendimiento del diff en artefactos muy largos (se valida en la Fase 2) [assumption].
