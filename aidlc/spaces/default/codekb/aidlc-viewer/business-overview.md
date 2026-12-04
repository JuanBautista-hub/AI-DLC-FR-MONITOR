# Business Overview — aidlc-viewer

## Dominio de negocio

Herramientas para desarrolladores y equipos que aplican **AI-DLC** (AI-Driven Development Life Cycle). El proyecto es un **visor/monitor local** del espacio de trabajo AI-DLC: hace visible el avance de los intents, sus fases y etapas, los artefactos producidos, el registro de auditoría del motor y las aprobaciones pendientes, sin necesidad de inspeccionar archivos a mano.

No es una aplicación de negocio transaccional ni un servicio en la nube: es una utilidad de observabilidad para el propio proceso de desarrollo, de ejecución local y un solo usuario/proceso.

## Propósito

Dar al desarrollador una consola web que responde, en tiempo real y sin sondeo, a preguntas como:

- ¿Qué intents existen en el espacio activo y en qué estado está cada uno?
- ¿En qué fase/etapa está el trabajo y qué actividad real registra el audit?
- ¿Qué archivos generó cada etapa y qué contienen?
- ¿Qué aprobaciones o preguntas del motor están pendientes y qué documentos debo revisar antes de decidir?
- ¿Qué arquitectura, tecnologías y deuda técnica documenta el CodeKB del proyecto?
- ¿Qué dicen los documentos si se los paso a un modelo de IA?
- ¿Puedo lanzar el agente (opencode/kiro/shell) desde la misma interfaz?

## Funcionalidad clave

| Capacidad | Descripción | Evidencia |
|---|---|---|
| Intents | Lista, búsqueda, estado, progreso y actividad real por intent | `server/aidlc.js` `listIntents`, `intentDetail` |
| Pipeline | Timeline por fase (initialization → operation) con estado por etapa | `server/aidlc.js` `parseState`, `deriveLive`; `public/index.html` `renderPipeline` |
| Módulos / unidades | Unidades de construcción, capas y porcentaje por etapa | `server/aidlc.js` `modulesOf` |
| Actividad | Feed del audit log con actor (agente/subagente) y metadatos | `server/aidlc.js` `parseAudit`; `public/index.html` `renderActivity` |
| Archivos y etapas | Árbol navegable, vista de archivos de etapa, edición opcional de `.md` | `server/aidlc.js` `stageFiles`; `server/files.js` |
| Aprobaciones | Aprobaciones/preguntas abiertas de AI-DLC (solo lectura) y aprobaciones MCP | `server/approvals.js`, `server/store.js` |
| Notificaciones | Toasts derivados de eventos notables del audit | `server/activity.js` |
| Arquitectura | Documentos del CodeKB + escaneo de `package.json`/`src/` para verificación | `server/project.js`; `public/index.html` `renderArchitecture` |
| MCP | Endpoint `/mcp` con herramientas para notificar, pedir/resolver aprobaciones y leer el workspace | `server/mcp.js` |
| IA | Análisis de documentos seleccionados contra proveedores configurables (OpenAI, Gemini, Anthropic, DeepSeek, MiniMax, Groq, OpenRouter, Ollama, custom) | `server/ai.js` |
| Terminal | PTY web para ejecutar `opencode`, `kiro`, shell o comandos | `server/agent.js`; `public/index.html` `renderTerminal` |

## Usuarios y propuesta de valor

- **Desarrollador/operador de AI-DLC**: obtiene una vista única del workflow y de las aprobaciones sin abrir decenas de archivos.
- **Equipo/mob**: puede revisar artefactos y estado en una pantalla compartida.
- **Agentes/integraciones locales**: se conectan por MCP para publicar avisos y aprobaciones o leer el workspace.

Valor: reduce el tiempo de inspección manual, elimina el sondeo (SSE + watcher), y mantiene la decisión humana en el centro (las aprobaciones del motor son de solo lectura; se responden donde se generaron).

## Límites del dominio

- **Local-first y mono-usuario**: escucha en `127.0.0.1:5600`; la seguridad se basa en `Host`/`Origin` y un token de proceso.
- **Solo lectura sobre AI-DLC**: las aprobaciones del motor se muestran, no se resuelven desde este visor; la edición se limita a archivos `.md` no protegidos.
- **Depende del formato del workspace AI-DLC** (`active-space`, `spaces/<space>/intents/...`, `aidlc-state.md`, `audit/*.md`, `codekb/`).

## Referencias cruzadas

- Arquitectura y diagramas: [architecture.md](architecture.md)
- Módulos y patrones: [code-structure.md](code-structure.md)
- Superficie HTTP/MCP: [api-documentation.md](api-documentation.md)
- Componentes: [component-inventory.md](component-inventory.md)
- Tecnologías y versiones: [technology-stack.md](technology-stack.md)
- Dependencias: [dependencies.md](dependencies.md)
- Calidad y deuda: [code-quality-assessment.md](code-quality-assessment.md)
