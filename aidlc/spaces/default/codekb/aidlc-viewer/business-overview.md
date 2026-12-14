# Business Overview — aidlc-viewer

## 1. Propósito

`aidlc-viewer` es una consola web de observabilidad para el workspace de la metodología **AI-DLC**. Lee la estructura local que AI-DLC deja en disco (`aidlc/spaces/<space>/intents/…`, estado, audit, artefactos, codekb) y la presenta en una interfaz navegable, con actualización por eventos (SSE) y acciones de apoyo: consola de aprobaciones, asistente de IA, terminal PTY y puente MCP.

El repositorio se describe en `package.json` como «Visor de solo lectura de la estructura AI-DLC (intents, fases, módulos y logs)»; el `README.md` amplía las funciones: pipeline por fases, lista de intents con búsqueda, pestañas de módulos/actividad/arquitectura/archivos, tema claro/oscuro, aprobaciones con toasts, MCP en `/mcp` y refresco por watcher + SSE sin polling.

## 2. Dominio de negocio

- **Dominio**: ingeniería y operación de flujos de desarrollo asistidos por agentes (AI-DLC). No es un ERP ni un producto transaccional: su «negocio» es hacer visible y accionable el estado de un proyecto AI-DLC local.
- **Usuarios**: desarrolladores y operadores del proyecto AI-DLC (la persona que ejecuta el motor `aidlc`). Ejecutan el visor en su propia máquina (`127.0.0.1:5600`) y observan/deciden sobre el avance.
- **Unidad de trabajo**: el **intent** (p. ej. `261212-visor-interactivo`), organizado en fases (Inicialización, Ideación, Incepción, Construcción, Operación) y etapas, con unidades de construcción (`u1-…`, `u2-…`), artefactos y registros de auditoría.

## 3. Funcionalidad clave

1. **Intents y pipeline**: lista buscable de intents con estado real reconciliado contra el audit; timeline por fases/etapas; progreso y etapa activa.
2. **Artefactos de etapa**: lista de archivos de la etapa seleccionada y apertura en un visor de documentos.
3. **Visor de documentos**: render de Markdown escapado, JSON, tablas TSV/CSV, imágenes y HTML en sandbox; edición de `.md` con copia de seguridad, control de conflicto por `mtime`, borradores y marcadores; zoom y pantalla completa.
4. **Aprobaciones**: pendientes del motor (plan approval, preguntas abiertas, etapas en espera) con sus documentos, e historial durable de decisiones derivado del audit del workspace completo.
5. **Actividad**: feed del audit con actor y hora, y toasts de eventos notables.
6. **Asistente IA**: configuración multi‑proveedor (OpenAI, Gemini, Anthropic, DeepSeek, MiniMax, Groq, OpenRouter, Ollama, personalizado), selección de documentos de contexto y chat con streaming SSE.
7. **Terminal del agente**: shell PTY (node-pty) dentro de la UI, con detección de archivos mencionados en la salida.
8. **Selección de proyecto**: explorador de carpetas que cambia la raíz AI-DLC activa en caliente.
9. **Puente MCP**: servidor MCP Streamable HTTP en `/mcp` para que clientes como opencode notifiquen, pidan/resuelvan aprobaciones y lean archivos del workspace.

## 4. Contexto de uso

- Ejecución **local** en la máquina de desarrollo (`npm start`); escucha en `127.0.0.1:5600`.
- Sin contenedores ni entornos remotos. La seguridad se apoya en el enlace local, la comprobación de `Origin`/host y un token de visor efímero en memoria (más un token MCP opcional por entorno).
- El estado que muestra no vive en una base de datos propia: la fuente de verdad es el árbol de archivos AI-DLC. El visor mantiene solo configuración local (SQLite/JSON en `data/`) y caches en memoria.

## 5. Valor y límites actuales

- **Valor**: evita abrir archivos a mano; reconcilia `aidlc-state.md` con el audit real; centraliza decisiones y actividad; permite consultar la IA y operar la terminal desde la misma consola.
- **Límites** (relevantes para el intent `visor-interactivo`): el visor de documento es una vista de lectura/edición básica; no ofrece esquema por encabezados, contador de invariantes, filtros rápidos, pestañas Vista Previa/Raw/Diff, comparación contra versiones previas de la etapa, acciones por bloque ni plantillas de sección. El asistente IA es un panel flotante global, no contextual por sección. El render Markdown de Angular no dibuja diagramas mermaid (solo la UI legada lo hace).

## 6. Artefactos relacionados

- Arquitectura y diagramas: `architecture.md`.
- Endpoints y contratos: `api-documentation.md`.
- Inventario de componentes: `component-inventory.md`.
- Estructura de código: `code-structure.md`.
- Stack y dependencias: `technology-stack.md`, `dependencies.md`.
- Calidad y pruebas: `code-quality-assessment.md`.
