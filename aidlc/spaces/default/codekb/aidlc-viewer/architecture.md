## Architecture Analysis

### System Overview

Visor local: una SPA Angular bajo `/app/`, un servidor Node/Express que también conserva vistas legadas y una API para datos del workspace, proveedores IA, terminal y MCP (`server/app.ts`, `server/routes/routes.ts`).

### Architectural Style

Monolito modular, con rutas por dominio y fábricas con puertos selectivos. `route-adapters.ts` compone dependencias de producción; algunos handlers especializados se importan directamente en `routes.ts`. No hay servicio de búsqueda separado en el flujo IA inspeccionado.

### Component Relationships

```mermaid
flowchart LR
  UI[Angular] --> HTTP[Node y Express]
  Legacy[Vistas legadas] --> HTTP
  MCP[Cliente MCP] --> HTTP
  HTTP --> FS[Servicios de documentos y proyecto]
  FS --> DISK[Árbol AI-DLC y Git]
  HTTP --> AI[Contexto y transporte IA]
  AI --> FS
  AI --> PROVIDER[Proveedor configurado]
  HTTP --> TERM[Terminal del host]
  HTTP --> STORE[Configuración y aprobaciones locales]
  DISK --> WATCH[Observador y eventos SSE]
  WATCH --> UI
```

Lectura del diagrama: los clientes pasan por HTTP; el servidor consulta disco/Git, transmite eventos a la UI e integra el proveedor IA y la terminal. El contexto IA usa el resolvedor de documentos, no la API del navegador.

### Data Flow

`aidlc.ts` combina registro, estado y auditoría; `watcher.ts` observa el espacio activo y el ledger de planes; `store.ts` publica una instantánea inicial, cambios y avisos. `infra/db.ts` almacena valores JSON por clave en SQLite o JSON. La raíz documental (`root`) y la raíz de trabajo (`projectRoot`) tienen usos distintos; el selector cambia ambas, guarda la selección y reinicia el observador.

### Key Design Decisions

- **Observado:** documentos en disco, ajustes locales separados. Ventaja: no se duplica el estado del motor; coste: hay que reconciliar archivos y gestionar cambios de raíz. Como contraste, copiar documentos a una base facilita consultas a costa de sincronización; resolver todo desde el navegador reduce trabajo de servidor pero no sustituye sus controles de acceso. No son decisiones históricas verificadas.
- **Observado:** SSE independiente para eventos del visor y respuesta IA. Permite actualización progresiva sin WebSocket, a cambio de mantener contratos y reconexión explícitos; el polling simplificaría algunos flujos con más latencia y tráfico, mientras un canal dúplex aumentaría complejidad de sesión.
- **Límite de privacidad:** una consulta puede enviar texto e historial al proveedor configurado, incluso si el monitor escucha solo en loopback. Mantener credenciales fuera de las respuestas y tratar el texto documental como datos no confiables; no se verificó cumplimiento normativo ni retención del proveedor.

### Improvement Opportunities

Puntos de extensión, no decisiones: derivar el contexto del proyecto en servidor; recuperar solo fragmentos autorizados y acotados; adjuntar procedencia comprobable al mismo evento que consume la interfaz. Comparar búsqueda local bajo demanda (sin estado, coste por consulta) con catálogo derivado (mejor amortización, necesita invalidación al cambiar espacio/proyecto). No sustituir `readSelection` por la API de edición de terminal: sus raíces y propósitos difieren.

## Interaction Diagrams

```mermaid
sequenceDiagram
  participant U as Asistente Angular
  participant H as Ruta IA
  participant S as Servicio IA
  participant D as Documentos locales
  participant P as Proveedor
  U->>H: POST analyze con pregunta y selección opcional
  H->>S: Validar y analizar con señal de cancelación
  opt Si hay adjuntos
    S->>D: Resolver, leer y acotar texto
  end
  S-->>H: start con rutas leídas
  S->>P: Pregunta, contexto e historial
  P-->>S: Fragmentos de respuesta
  S-->>H: Eventos normalizados
  H-->>U: SSE progresivo y evento terminal
```

En texto: el servidor lee adjuntos antes de iniciar SSE; sin ellos envía la pregunta sin contexto documental. La UI presenta los fragmentos, no los `files` como fuentes.

```mermaid
sequenceDiagram
  participant U as Visor de documentos
  participant H as API de archivos
  participant F as Servicio de archivos
  participant D as Disco
  U->>H: GET file
  H->>D: Leer archivo y obtener mtime
  H-->>U: Contenido, versión y permiso de edición
  U->>H: PUT file con token y versión base
  H->>F: Autorizar y comprobar versión
  alt Versión vigente
    F->>D: Copiar respaldo y reemplazar archivo
    H-->>U: Nueva versión
  else Versión distinta
    H-->>U: 409 Conflicto
  end
```

En texto: la edición de Markdown conserva respaldo; un archivo cambiado en disco no se sobrescribe con una versión anterior (`files.ts`, `file-service.ts`).
