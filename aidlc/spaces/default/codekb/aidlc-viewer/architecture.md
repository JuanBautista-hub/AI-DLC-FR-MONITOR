# Arquitectura

Aplicación local con Angular standalone, servidor Node/Express y lectura de archivos del espacio AI-DLC. El servidor atiende HTTP y SSE, encapsula la PTY y dispone de integración MCP. Configuración local en SQLite o respaldo JSON; no se verificó despliegue remoto.

```mermaid
flowchart LR
  UI[Angular] --> HTTP[Servidor HTTP]
  HTTP --> Files[Archivos AI-DLC]
  HTTP --> Agent[Servicio PTY]
  Agent --> SSE[Eventos SSE]
  SSE --> UI
  HTTP --> MCP[MCP]
```

Alternativa textual: Angular accede al servidor; este lee y escribe archivos, controla PTY y emite SSE; MCP es otra entrada.

## Interaction Diagrams

```mermaid
sequenceDiagram
  participant U as Persona
  participant V as Visor
  participant H as API
  participant F as Archivos
  U->>V: Edita documento
  V->>H: PUT contenido y baseMtime
  H->>F: Comprueba mtime
  F-->>H: Versión actual
  H-->>V: Guardado o conflicto 409
```

Alternativa textual: el cliente envía contenido y versión base; el servidor comprueba `mtimeMs` y responde con éxito o conflicto. La comparación y el reemplazo no constituyen una transacción frente a otros procesos.

La terminal consume estado y salida por SSE; el servidor también emite archivos mencionados, pero el componente actual no consume ese evento. La lectura segura está confinada a `config.root` y rechaza segmentos ocultos y enlaces simbólicos.
