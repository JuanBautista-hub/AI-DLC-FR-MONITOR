# Requisitos: tipado TypeScript y separación del servidor

## Intent Analysis

La intención es facilitar el mantenimiento del servidor existente mediante TypeScript y límites de módulo más claros, sin alterar su comportamiento observable ni su modo local de ejecución. El cambio abarca el código de producción del servidor y mantiene operativas sus pruebas JavaScript. La separación incluye enrutamiento por dominio y responsabilidades de persistencia, archivos, aprobaciones y terminal.

## Functional Requirements

### Migración y compilación del servidor

#### FR1 — Migrar el servidor de producción a TypeScript

El servidor deberá tener su código de producción, incluido el punto de entrada y arranque, implementado en TypeScript y compilado antes de iniciar la aplicación.

- **Criterio de aceptación (Given/When/Then):**
  - Given el árbol fuente TypeScript del servidor y las dependencias instaladas, When se ejecuta el comando de compilación del servidor, Then el compilador termina correctamente y produce el artefacto ejecutable.
  - Given el proyecto compilado, When se inicia mediante el comando local existente `npm start`, Then el servidor escucha en `127.0.0.1:5600` y sirve la aplicación.
  - Given un error de tipos en un módulo de producción, When se ejecuta la compilación, Then la compilación falla con una ubicación diagnóstica y no informa éxito.

#### FR1.1 — Mantener las pruebas JavaScript del servidor

Las pruebas Node existentes escritas en JavaScript deberán poder ejecutarse contra el servidor migrado sin conversión obligatoria de esas pruebas a TypeScript.

- **Criterio de aceptación (Given/When/Then):**
  - Given las pruebas `server/**/*.test.js`, When se ejecuta el comando de pruebas Node del proyecto contra el servidor TypeScript compilado, Then las pruebas se cargan y ejecutan sin errores de resolución de módulos atribuibles a la migración.

### Separación de responsabilidades

#### FR2 — Enrutar solicitudes mediante módulos por dominio

El servidor deberá delegar las rutas HTTP a módulos organizados por dominio, manteniendo un punto de ensamblaje acotado y separando la selección de ruta de la lógica de los dominios.

- **Criterio de aceptación (Given/When/Then):**
  - Given una solicitud HTTP válida de cada dominio actualmente soportado, When el router la despacha, Then el módulo de dominio correspondiente procesa la solicitud y conserva el método, la ruta, el estado y el formato de respuesta existentes.
  - Given solicitudes inválidas o no autorizadas, When se procesan a través de los módulos separados, Then se mantienen las mismas decisiones de validación y autorización que en la línea base.

#### FR2.1 — Separar la integración de IA por responsabilidad

Como parte del alcance confirmado, la integración de IA deberá separar las responsabilidades actuales de configuración y secretos, selección/contexto de documentos, comunicación con proveedores, reintentos y streaming, con contratos internos explícitos entre ellas.

- **Criterio de aceptación (Given/When/Then):**
  - Given una configuración válida y una solicitud de análisis, When se ejecuta el flujo de IA, Then se mantiene el proveedor, el contexto, el comportamiento de reintentos y el formato de streaming observados en la línea base.
  - Given configuración inválida, credenciales ausentes o un error del proveedor, When se ejecuta el flujo, Then el error se comunica al llamador sin revelar secretos ni dejar la respuesta en estado de éxito.

#### FR2.2 — Separar persistencia y servicios de archivos

El servidor deberá mantener separados los accesos a persistencia y filesystem de los handlers HTTP y de la lógica de dominio, conservando los mecanismos existentes de almacenamiento y protección de rutas.

- **Criterio de aceptación (Given/When/Then):**
  - Given una lectura o escritura válida de estado o archivos, When se invoca el servicio correspondiente, Then se conservan los formatos, ubicación y semántica de persistencia actuales.
  - Given una ruta fuera del workspace permitido o un conflicto de edición, When se solicita acceso o guardado, Then se conserva el rechazo seguro y, cuando aplique, la detección de conflicto por `mtime` y la copia de seguridad.

#### FR2.3 — Separar aprobaciones y terminal

Los servicios de aprobaciones y de terminal deberán conservar responsabilidades de dominio independientes de la capa de enrutamiento, manteniendo su almacenamiento, eventos y ciclo de vida actuales.

- **Criterio de aceptación (Given/When/Then):**
  - Given una aprobación o evento de actividad nuevo, When se registra, consulta o transmite, Then se conserva el historial durable y la entrega SSE existente.
  - Given una sesión PTY iniciada, When se envían entrada, resize o stop, Then se mantiene el comportamiento FIFO, drenaje de salida y eventos observados en la implementación actual.

## Non-Functional Requirements

### Tipado y calidad

#### NFR1 — Comprobación estática de tipos

La compilación deberá comprobar tipos para todo el código de producción del servidor y no podrá depender de declaraciones incompatibles con las implementaciones.

- **Criterio de aceptación (Given/When/Then):**
  - Given una implementación cuyo valor de retorno contradice su tipo declarado, When se ejecuta la compilación, Then TypeScript informa el error.
  - Given `readBody` y sus consumidores, When se compila la migración, Then las declaraciones reflejan el valor realmente producido y consumido, sin casts que oculten esa discrepancia.

#### NFR2 — Cobertura de pruebas

El cambio deberá mantener o ampliar la cobertura y cumplir el piso de 80 % de líneas afirmado para cambios que se integren a `main`.

- **Criterio de aceptación (Given/When/Then):**
  - Given las pruebas relevantes del servidor y el reporte de cobertura configurado para medirlas, When se ejecuta la verificación de la entrega, Then la cobertura de líneas es al menos 80 % y las pruebas existentes permanecen aprobadas.

### Compatibilidad y seguridad

#### NFR3 — Compatibilidad de API y formato de errores

La migración deberá conservar los contratos externos existentes no relacionados con errores: rutas y métodos HTTP, códigos de estado de éxito, formas de respuesta de éxito, encabezados, autorización, eventos SSE, herramientas MCP, persistencia y comando de arranque local. Todas las respuestas de error de la API, tanto en rutas migradas como en las nuevas, deberán usar RFC 9457 (`application/problem+json`) en vez de conservar los formatos heredados `{ error }`. Se mantendrán los códigos HTTP y la información diagnóstica compatible, sin exponer secretos.

- **Criterio de aceptación (Given/When/Then):**
  - Given las rutas existentes y nuevas, When devuelven un error, Then el contenido usa `application/problem+json` conforme a RFC 9457 y no usa el formato heredado `{ error }`.
  - Given las pruebas de contratos de rutas exitosas, SSE, MCP, almacenamiento y arranque, When se ejecutan antes y después de la migración, Then no aparecen diferencias no solicitadas en esos contratos observables.

#### NFR4 — Seguridad de límites

La separación de módulos deberá conservar las comprobaciones actuales de origen y token, autorización de escritura, validación de rutas dentro del workspace y protección de secretos.

- **Criterio de aceptación (Given/When/Then):**
  - Given una solicitud con origen o token no permitido, una ruta fuera del workspace o una configuración con secretos, When se procesa, Then se rechaza o filtra según el comportamiento seguro existente y ningún secreto aparece en respuestas públicas ni logs de respuesta.

## Constraints

- El runtime de servidor sigue siendo Node.js y la aplicación local sigue enlazada a `127.0.0.1:5600`.
- La ejecución permanece compatible con CommonJS; la salida compilada debe poder cargarse mediante el flujo de arranque del proyecto.
- Se migra el código de producción del servidor, incluido el arranque; las pruebas del servidor pueden permanecer en JavaScript.
- No se introducen servicios alojados, contenedores ni CI/CD como parte de esta iniciativa.
- Se preservan las interfaces externas actuales salvo el cambio de formato de errores expresamente acordado: todas las respuestas de error pasan a RFC 9457.
- La regla de proyecto RFC 9457 aplica a todas las respuestas de error de API, incluidas las rutas existentes; no se conservarán los formatos heredados `{ error }`.

## Assumptions & Open Questions

- La salida compilada TypeScript se integrará con los scripts npm existentes; la ubicación exacta y estrategia incremental se decidirán en diseño funcional.
- Las pruebas JavaScript podrán importar la salida compilada del servidor sin duplicar lógica de producción.
- La inspección estática de reverse engineering identificó los comportamientos a preservar, pero la línea base de ejecución y cobertura debe medirse en las etapas de construcción.
- No se añaden objetivos de rendimiento o disponibilidad: la herramienta se ejecuta localmente y la solicitud no fijó umbrales.

## Sources

- Initial description: `convertir server en tipado ts y separacion de responsabilidades` [desc]
- Workflow-selected scope: `refactor` [scope]
- Q1: Migrar todo el código de producción del servidor, incluido el arranque, y mantener las pruebas JavaScript funcionales. [Q1]
- Q2: Separar rutas por dominio y reorganizar también la persistencia y los servicios de archivos, aprobaciones y terminal, conservando los contratos externos y la ejecución CommonJS. [Q2]
- User clarification at the Requirements Analysis gate: `r-01 forma parte del alcance confirmado\nr-02 No se conserva el legado los nuevos deben usar rfc 9457` [Q2]
- Reverse Engineering: `aidlc/spaces/default/codekb/aidlc-viewer/business-overview.md`, `architecture.md`, `code-structure.md`, `api-documentation.md`, `component-inventory.md`, `technology-stack.md`, `dependencies.md`, `code-quality-assessment.md`, `reverse-engineering-timestamp.md` [scope]
- Team testing posture: `aidlc/spaces/default/memory/team.md`, `## Testing Posture` [memory:M1]
- Team code style and API error practices: `aidlc/spaces/default/memory/team.md`, `## Code Style`; RFC 9457 correction [memory:M2]
- Local deployment constraint: `aidlc/spaces/default/memory/team.md`, `## Deployment` [memory:M3]
