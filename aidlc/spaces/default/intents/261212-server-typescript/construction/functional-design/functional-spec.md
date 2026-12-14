# Especificación funcional del servidor TypeScript

## Alcance y límites

Esta especificación cubre la migración del proceso backend existente a TypeScript y la separación de sus responsabilidades internas. Mantiene una aplicación local monolítica, Node.js y CommonJS. La interfaz Angular, las pruebas JavaScript y las herramientas MCP conservan sus contratos externos; las pruebas Node consumen el backend compilado. No se introduce infraestructura alojada, contenedores ni un nuevo proceso desplegable.

Las fuentes del backend se mantienen bajo `server/` como archivos TypeScript y se compilan a `dist/server/`. El comando existente `npm start` debe compilar antes de iniciar el punto de entrada generado. Los artefactos JavaScript generados no se mezclan con las fuentes y las pruebas no importan una segunda implementación.

## Componentes y responsabilidades

| Componente lógico | Responsabilidad | Contrato con otros componentes |
|---|---|---|
| Arranque y configuración | Cargar configuración local, crear el servidor HTTP, inicializar watcher y terminal, y cerrar recursos al detenerse. | Ensambla los componentes de aplicación; no contiene lógica de dominio. |
| Router y handlers por dominio | Resolver método/ruta, validar el límite HTTP y delegar solicitudes a handlers de AI-DLC, proyecto/archivos, aprobaciones/actividad, IA, terminal o MCP. | Recibe petición HTTP y produce respuesta, stream o error público. El router permanece acotado. |
| Servicios de aplicación | Coordinar cada caso de uso y traducir entrada validada a operaciones de dominio y puertos de infraestructura. | Usa tipos internos explícitos; no accede a detalles de Node HTTP directamente. |
| Proyecto y archivos | Consultar raíz, navegar workspace, leer y guardar archivos, crear backup y detectar conflictos de versión. | Solicita operaciones de filesystem mediante el adaptador seguro. |
| Configuración y persistencia | Resolver valores de configuración, secretos y almacenamiento key-value con SQLite opcional y fallback JSON. | Los consumidores usan una interfaz común y no dependen de la modalidad concreta de almacenamiento. |
| Aprobaciones e historial | Crear/resolver aprobaciones, consultar historial y derivar actividad. | Mantiene persistencia actual y publica cambios por el bus de eventos. |
| Actividad, watcher y store | Observar cambios, producir proyecciones de actividad y administrar notificaciones/SSE en memoria. | El watcher entrega cambios a servicios; el store publica eventos a suscriptores conectados. |
| Integración de IA | Validar configuración, seleccionar contexto documental, invocar proveedores, reintentar según la política actual y convertir resultados a eventos SSE. | Puertos de proveedor normalizan eventos y errores internos; el handler convierte a la respuesta pública. |
| Terminal PTY | Administrar creación y ciclo de vida del proceso, cola FIFO, resize, buffer de salida y parada con drenaje. | Expone operaciones de sesión al handler; no acopla el proceso a la capa de enrutamiento. |
| Adaptador MCP | Registrar herramientas existentes y servir el transporte MCP Streamable HTTP. | Comparte servicios de aplicación; conserva autenticación, nombres, argumentos y resultados de las herramientas. |
| Adaptadores HTTP y filesystem | Leer cuerpos, validar host/origen/token, construir respuestas RFC 9457 y resolver rutas seguras dentro del root. | Son límites compartidos; errores y datos no confiables se convierten a tipos internos antes de entrar al dominio. |

Dependencias permitidas: handlers → servicios de aplicación → puertos; servicios → contratos de dominio; adaptadores de persistencia, filesystem, proveedor, PTY y HTTP implementan puertos. Los componentes no acceden a las tablas, archivos o estado mutable de otro dominio directamente. El ensamblaje construye las implementaciones concretas y las entrega a los handlers/servicios, evitando ciclos de imports.

## Contratos funcionales

### HTTP y compatibilidad

- Se mantienen las rutas, métodos habituales, códigos de éxito, formas de respuesta de éxito, encabezados, comprobaciones de autorización, recursos estáticos, vistas legacy, eventos SSE y herramientas MCP que existen en la línea base.
- Cada handler aplica las validaciones y autorizaciones que la rama correspondiente aplica hoy; la migración no presupone que todas las rutas tengan la misma política global.
- Toda respuesta de error de la API, incluso en rutas heredadas, usa `Content-Type: application/problem+json` y un documento RFC 9457 con `type`, `title`, `status` y `detail` seguro; `instance` se incluye cuando identifica de manera segura la solicitud. Se conserva el código HTTP y la información diagnóstica compatible, sin secretos ni mensajes internos privados.
- El código de dominio no devuelve respuestas HTTP directamente. Los fallos conocidos se representan internamente y el adaptador HTTP es el único responsable de mapearlos a problem details.
- El cliente no es una frontera de seguridad: origen, token, autorización de escritura, límites y normalización de errores se validan en el servidor.

### Proyecto y archivos

1. El cliente solicita una lista, lectura, recurso raw permitido o guardado de un archivo.
2. El handler valida el método, el origen/token requerido, el tamaño y los parámetros de entrada.
3. El servicio de proyecto resuelve rutas contra la raíz activa; el adaptador de filesystem rechaza traversal y destinos fuera del workspace.
4. Para guardar, se verifica que el archivo sea editable y que `baseMtime` corresponda a la versión vigente. Si no coincide, se devuelve conflicto sin sobrescribir el cambio ajeno.
5. Si la validación permite guardar, se conserva la copia de seguridad requerida y se reemplaza el contenido mediante el mecanismo atómico vigente.
6. El resultado conserva ubicación, formato y semántica de persistencia existentes.

**Estados del guardado:** `requested → validated → saved`; alternativamente `requested → rejected` (autorización, ruta o validación) o `requested → conflict` (versión base obsoleta). `saved` no se informa si la persistencia falla.

### IA, proveedores y streaming

1. La consulta pública de configuración devuelve proveedor/modelo permitidos, nunca la credencial.
2. El handler recibe una solicitud de análisis y valida texto, selección documental y disponibilidad de configuración.
3. El servicio de contexto lee los documentos mediante el adaptador seguro de filesystem y prepara una solicitud interna.
4. El puerto del proveedor invoca el proveedor configurado y normaliza los fallos sin incluir secretos.
5. Para un fallo reintentable, la política vigente controla cantidad y comportamiento de reintentos. Cada intento genera el evento SSE existente `retry`; un fallo no reintentable o un agotamiento produce `error`.
6. Los eventos públicos mantienen tipos, forma y orden existentes: `start`, `delta`, `retry`, `notice`, `usage`, `done`, `aborted` y `error`. Un error final no puede terminar representado como éxito.

**Estados del análisis:** `created → validating → preparing-context → streaming → completed`; fallo de configuración/contexto/proveedor conduce a `failed`; interrupción del cliente o cancelación admitida conduce a `aborted`. `streaming` puede volver a una fase de intento mediante `retry`, pero solo una finalización terminal —`done`, `error` o `aborted`— cierra el flujo.

### Aprobaciones, actividad y eventos

- Crear una aprobación valida los campos públicos y guarda el registro con estado `pending`.
- Resolver una aprobación solo acepta las decisiones admitidas por el contrato actual (`approved` o `rejected`), guarda comentario/fecha cuando existen y refleja el cambio en el historial durable.
- La actividad deriva eventos del sistema/audit sin modificar la semántica de origen. Consultas paginadas conservan el orden descendente observado.
- Tras persistir un cambio, el store publica la actualización para las conexiones SSE activas. Si falla la persistencia, no se comunica éxito ni se publica un cambio como durable.
- Las preguntas durables originadas por AI-DLC se consultan como vista de solo lectura; no se confunden con aprobaciones locales del visor.

**Estados de aprobación:** `pending → approved | rejected`. Las dos transiciones terminales conservan el historial de decisión. No se redefine el ciclo de vida ni la sincronización externa existente.

### Terminal PTY

- Iniciar valida la solicitud y crea una sesión PTY; si `node-pty` no está disponible, se mantiene el fallback actual de la aplicación.
- Entrada, resize y stop se dirigen a la sesión activa. Las entradas se serializan FIFO; no se reordenan bajo solicitudes concurrentes.
- Los fragmentos de salida se almacenan dentro del límite vigente y se transmiten por el canal existente.
- Stop deja de aceptar nueva entrada, drena la salida pendiente, cierra el proceso y marca la sesión terminada. Error de spawn, escritura o cierre se expone como error seguro y no como cierre exitoso.

**Estados PTY:** `starting → running → stopping → stopped`; los fallos de inicio/ejecución llevan a `failed`. El resize mantiene el estado salvo que el proceso falle.

## Diagrama de límites

```mermaid
flowchart LR
  Client[Cliente local] --> HTTP[Adaptador HTTP y router]
  HTTP --> Project[Servicios de proyecto y archivos]
  HTTP --> Approval[Servicios de aprobación y actividad]
  HTTP --> AI[Servicio de análisis IA]
  HTTP --> Terminal[Servicio PTY]
  HTTP --> MCP[Adaptador MCP]
  Project --> FS[Puerto filesystem]
  Project --> Persistence[Puerto persistencia]
  Approval --> Persistence
  Approval --> Events[Store y SSE]
  AI --> Context[Servicio de contexto]
  Context --> FS
  AI --> Provider[Puertos de proveedor]
  Terminal --> Pty[Adaptador node-pty]
  Bootstrap[Arranque/configuración] --> HTTP
  Bootstrap --> Events
```

<!-- Text fallback: el cliente local entra por HTTP o MCP; handlers delgados delegan a servicios separados de proyecto/archivos, aprobaciones/actividad, IA y terminal. Los servicios usan puertos compartidos de filesystem/persistencia, los proveedores y PTY tienen adaptadores propios, y el store publica los eventos SSE. -->

## Errores y límites de seguridad

- La entrada de red y los datos parseados se consideran no confiables hasta validar forma, tamaño y reglas del caso de uso.
- El adaptador HTTP transforma errores internos a RFC 9457. El detalle público no contiene tokens, credenciales, prompts secretos, stack traces ni rutas privadas.
- Los fallos de autorización y de ruta mantienen el rechazo seguro vigente; el formato externo de error cambia a RFC 9457 de acuerdo con el requisito explícito.
- Los servicios de archivos no aceptan una ruta ya normalizada como prueba de autorización: siempre resuelven y verifican el destino respecto de la raíz permitida.
- Configuración pública y configuración secreta son vistas distintas: los secretos solo están disponibles para el adaptador que llama al proveedor.

## Build e interoperabilidad

- TypeScript comprueba la totalidad del código de producción del servidor; las declaraciones de los módulos reflejan sus valores reales, incluida la devolución de texto UTF-8 de `readBody`.
- El compilador emite CommonJS bajo `dist/server/`; el arranque local compila antes de ejecutar la salida. La estrategia preserva las dependencias dinámicas existentes del SDK MCP y el comportamiento del PTY.
- Las pruebas `server/**/*.test.js` importan la salida compilada del backend. No se duplica la lógica de producción para soportar las pruebas.
- Un error de tipo o de compilación impide el arranque y debe incluir diagnóstico de ubicación.
- La línea base de pruebas y cobertura se verifica durante construcción; este diseño no afirma que la compilación, las pruebas o la cobertura hayan sido ejecutadas.

## Trazabilidad de decisiones

La estructura por dominio, las fronteras de persistencia/archivos/IA/aprobaciones/terminal y los ciclos conservados derivan de los requisitos `FR1`, `FR1.1`, `FR2`, `FR2.1`, `FR2.2`, `FR2.3`, `NFR1`, `NFR2`, `NFR3` y `NFR4`. El detalle de comportamiento observado deriva del reverse engineering `architecture.md`, `code-structure.md`, `api-documentation.md`, `component-inventory.md` y `code-quality-assessment.md` del CodeKB del proyecto.
