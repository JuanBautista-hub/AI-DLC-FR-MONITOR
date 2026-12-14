# RAID Log — Visor `.md` como espacio de trabajo AI-DLC

> Insumo de origen: `intent-statement.md` (etapa `intent-capture`) y `feasibility-questions.md`.

## Riesgos (Risks)

| ID | Riesgo | Probabilidad | Impacto | Mitigación |
|----|--------|--------------|---------|------------|
| R1 | Adoptar una librería Markdown reintroduce ejecución de HTML del documento (XSS) | Media | Alto | Sanitizar el HTML renderizado y mantener el escapado; probar con artefactos reales |
| R2 | El diff de artefactos muy largos degrada la interfaz | Media | Medio | Virtualizar/limitar y calcular diff bajo demanda; medir en Diseño |
| R3 | El historial de git no cubre todos los archivos bajo `aidlc/` (no versionados o historial superficial) | Media | Medio | Confirmar cobertura de git por archivo; degradar a "sin versión previa" con aviso claro |
| R4 | Los endpoints nuevos (historial/versiones) amplían la superficie de lectura de archivos | Baja | Alto | Confinar rutas a la raíz `aidlc/`, reutilizar `isSafeDocumentPath`, `sameOrigin` y token |
| R5 | Edición dual y acciones de IA pisan cambios concurrentes | Baja | Medio | Reutilizar `mtime` + token y el manejo de conflicto 409 existente |

## Suposiciones (Assumptions)

| ID | Suposición | Base |
|----|------------|------|
| A1 | El git del proyecto conserva historial útil de los archivos de `aidlc/` | Q2=A |
| A2 | Es aceptable añadir librerías npm ligeras (Markdown y diff) | Q3=A, Q4=B |
| A3 | Los servicios de IA existentes bastan para "Preguntar IA / Resumir" | Inspección de `server/services/ai.ts`, `/api/ai/analyze` |
| A4 | Un solo usuario local; sin concurrencia multiusuario real | Q8=A, intent-statement |

## Problemas / Incidencias (Issues)

| ID | Problema | Estado |
|----|----------|--------|
| I1 | El `renderMarkdown` actual no produce AST, anclas ni TOC | Abierto — resuelto por adopción de librería (Q4=B) |
| I2 | No existe librería de diff | Abierto — añadir dependencia (Q3=A) |
| I3 | No hay endpoint de historial/versiones | Abierto — crear endpoint nuevo en backend propio (Q1=B, Q2=A) |
| I4 | El contador de invariantes requiere parsear comentarios `<!-- INVARIANT -->` | Abierto — implementación local |

## Dependencias (Dependencies)

| ID | Dependencia | Notas |
|----|-------------|-------|
| D1 | Git disponible en la máquina de desarrollo | Fuente de versiones para "Comparar Cambios" (Q2=A) |
| D2 | Endpoints existentes `/api/file`, `/api/stage`, `/api/intent`, `/api/events` | Base de lectura y refresco |
| D3 | Servicios IA del backend y `/api/ai/analyze` (SSE) | Acciones contextuales de IA y Asistente flotante |
| D4 | Librerías nuevas de Markdown y diff | Instalación vía `npm` dentro de la fase correspondiente |
| D5 | Pipeline de calidad del equipo (80 % cobertura, ESLint + Prettier) | Condición para integrar cada fase a `main` |
