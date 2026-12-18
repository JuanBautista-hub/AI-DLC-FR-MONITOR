# Requisitos — Recordatorios opcionales de Pre-Construction

## Análisis de intención

El objetivo es que el AI-DLC Viewer recuerde al usuario, de forma opcional y sugerida, que antes de pasar a Construction puede pedir a la IA el diseño lógico de la base de datos (ERD con Mermaid) y los mockups refinados (Penpot, Figma, HTML Prototype o Excalidraw), sin bloquear nunca el avance, y que ofrezca una vista/pestaña de Diseño (Pre-Construction) para consultar esos artefactos. [intent-statement] [scope-document]

Contexto del visor existente: es una aplicación local Angular 20 + servidor Node/Express con API HTTP y SSE, persistencia local en `data/` (SQLite o JSON de respaldo), protección de archivos de solo lectura (`memory.md`, `aidlc-state.md`, `audit/`) y errores HTTP con RFC 9457; el árbol `aidlc/` es la fuente de verdad del estado del intent. [business-overview] [architecture] [code-structure]

## Requisitos funcionales

### FR1 — Configuración de recordatorios opcionales de Pre-Construction

- **FR1:** El visor debe mantener a nivel de proyecto la configuración `optionalPreConstructionReminders` con dos recordatorios: `database` y `uiMockups`. [scope-document] [Q1=A]
  - **FR1.1:** `database` debe incluir `enabled` (booleano), `mode` (`"optional"`), `artifact` (`"database-schema.md"`), `format` (`"mermaid-er"`) y `status` con valores permitidos `"pending"`, `"drafted"`, `"approved"` o `"skipped"`. [intent-statement] [Q1=A]
  - **FR1.2:** `uiMockups` debe incluir `enabled` (booleano), `mode` (`"optional"`), `tool` con valores permitidos `"penpot"`, `"figma"`, `"html-prototype"` o `"excalidraw"`, `artifact` (`"ui-mockups.md"`), `externalUrl` (cadena, puede estar vacía) y `status` con los mismos cuatro valores permitidos. [intent-statement] [Q1=A]
  - **FR1.3:** En el primer uso, si el proyecto no tiene configuración guardada, el visor debe aplicar los valores por defecto: ambos recordatorios con `enabled: true`, `mode: "optional"`, `status: "pending"`, `artifact` `database-schema.md` y `ui-mockups.md`, `format: "mermaid-er"`, `tool: "penpot"` y `externalUrl: ""`. [Q1=A]
  - **FR1.4:** El visor debe rechazar o normalizar valores no permitidos de `status`, `tool` y `enabled` sin corromper la configuración existente; los errores de la API deben devolverse como `application/problem+json` (RFC 9457). [intent-statement] [architecture]
  - **FR1.5:** La configuración debe persistirse en el almacén local de configuración del proyecto sin editar los archivos de solo lectura del intent (`memory.md`, `aidlc-state.md`, `audit/`). [scope-document] [intent-statement] [business-overview]

### FR2 — Transición Inception → Construction y banner no bloqueante

- **FR2:** Al producirse la transición de Inception a Construction en el estado AI-DLC del intent, el visor debe evaluar los recordatorios y mostrar el banner cuando corresponda, sin bloquear nunca la transición. [intent-statement] [Q2]
  - **FR2.1:** La detección debe apoyarse en el estado que el archivo AI-DLC del intent va marcando y anunciando cuando cambia; el visor debe mostrar el banner cuando detecta ese cambio hacia Construction. [Q2] [business-overview]
  - **FR2.2:** Si algún recordatorio tiene `enabled: true` y `status: "pending"`, el visor debe mostrar un banner ligero o popover no intrusivo con la etiqueta «Opcional / Sugerido». [intent-statement]
  - **FR2.3:** Si `database` y `uiMockups` están ambos con `enabled: true` y `status: "pending"`, un mismo banner debe agrupar los dos recordatorios, con acciones individuales de copiar prompt y una acción común «Continuar a Construction» que marca `skipped` ambos pendientes. [Q4=A]
  - **FR2.4:** La transición a Construction nunca debe bloquearse por un recordatorio; el visor debe permitir avanzar de inmediato. [intent-statement] [Q4=A]
  - **FR2.5:** Si todos los recordatorios tienen `enabled: false` o `status` es `"approved"` o `"skipped"`, la transición debe ocurrir limpia sin mostrar avisos. [intent-statement]

### FR3 — Acciones del banner y prompts autogenerados

- **FR3:** El banner debe ofrecer acciones en un clic y prompts autogenerados para pedir los artefactos a la IA. [intent-statement]
  - **FR3.1:** «Copiar prompt para la IA» debe copiar el prompt correspondiente al portapapeles, mostrar una confirmación y mantener el `status` del recordatorio en `"pending"`. [Q3=A]
  - **FR3.2:** «Continuar a Construction» debe permitir avanzar de inmediato y marcar `status: "skipped"` en los recordatorios pendientes mostrados. [intent-statement] [Q4=A]
  - **FR3.3:** «No volver a recordar en este intent» debe cambiar `enabled: false` en la configuración del recordatorio. [intent-statement]
  - **FR3.4:** Los prompts autogenerados deben ser exactamente:
    - `database`: «(Opcional) Antes de escribir código o migraciones en Construction, genera el diseño lógico de la base de datos en database-schema.md con un diagrama mermaid erDiagram y el diccionario de datos (tablas, columnas, PK/FK y relaciones).» [intent-statement]
    - `uiMockups` con `tool` `penpot` o `figma`: «(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en [tool].», sustituyendo `[tool]` por `penpot` o `figma` según corresponda. [intent-statement]
    - `uiMockups` con `tool` `html-prototype`: «(Opcional) Antes de pasar al código definitivo, genera un prototipo navegable (HTML/CSS) con las pantallas principales y sus estados.» [intent-statement]
    - `uiMockups` con `tool` `excalidraw`: «(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en Excalidraw.» [Q8=A]

### FR4 — Vista/pestaña opcional Diseño (Pre-Construction)

- **FR4:** El visor debe ofrecer una vista o pestaña opcional de Diseño (Pre-Construction) para consultar el ERD y los mockups del intent. [scope-document] [Q1=A]
  - **FR4.1:** La vista debe renderizar los bloques `mermaid` como SVG con zoom/pan; si un bloque es inválido o no es `erDiagram`, debe mostrar su código fuente como fallback sin romper la vista. [intent-statement] [Q6=A]
  - **FR4.2:** La vista debe mostrar `ui-mockups.md` y, cuando `externalUrl` no esté vacío, un enlace externo al recurso correspondiente. [intent-statement] [Q5=A]
  - **FR4.3:** Si falta `database-schema.md`, falta `ui-mockups.md` o `externalUrl` está vacío, la vista debe mostrar estados vacíos claros por sección (sin datos / pendiente) y mantener el resto de secciones funcionando si un archivo no se puede leer. [Q5=A]
  - **FR4.4:** Al detectarse `database-schema.md` o `ui-mockups.md` en el intent seleccionado, el recordatorio correspondiente debe pasar a `drafted`; en la vista de Diseño el usuario debe poder pulsar para marcarlo como `approved`; si el artefacto desaparece en el intent seleccionado, solo `drafted` vuelve a `pending` y nunca se modifican `approved`/`skipped`/`enabled: false`; cambiar de intent seleccionado no modifica el estado persistido. [Q7=A] [feedback R-01]
  - **FR4.5:** Cuando un recordatorio no aplique al intent seleccionado (por ejemplo, está `enabled: false`, su `status` es `skipped`, o está `approved` sin artefacto en ese intent), la vista de Diseño debe mostrar explícitamente «No aplica» en su sección, sin modificar el estado persistido del proyecto ni el de otros intents. [feedback R-01]

## Requisitos no funcionales

- **NFR1 — No bloqueo:** la comprobación de recordatorios y el renderizado de la vista de Diseño no deben impedir ni retrasar la transición a Construction ni bloquear la interfaz; un fallo en la vista de Diseño no debe afectar al resto del visor. [intent-statement] [Q5=A]
- **NFR2 — Accesibilidad:** todas las acciones del banner y de la vista de Diseño deben ser operables por teclado, con foco visible, y el estado de los recordatorios no debe comunicarse solo por color. [architecture]
- **NFR3 — Seguridad:** la configuración y las rutas que la modifican deben respetar la protección de `memory.md`, `aidlc-state.md` y `audit/`, la comprobación de mismo origen/token del visor y rutas confinadas; `externalUrl` solo debe renderizarse como enlace si es una URL válida `http`/`https`, abierta con `noopener noreferrer`. [intent-statement] [architecture] [business-overview]
- **NFR4 — Errores HTTP:** las respuestas de error de la API de configuración y estados deben usar RFC 9457 (`application/problem+json`) con `type/title/status/detail/instance`. [architecture]
- **NFR5 — Compatibilidad:** la UI nueva debe construirse como Angular 20 con componentes standalone y signals; el visor debe seguir ejecutándose con `npm start` en `127.0.0.1:5600` y la UI heredada de `public/` debe seguir funcionando sin recibir funcionalidad nueva. [architecture] [business-overview]
- **NFR6 — Calidad:** el cambio debe cumplir el piso de 80 % de cobertura de líneas en la app Angular y en el servidor y pasar ESLint + Prettier antes de integrarse a `main`. [business-overview] [code-structure]

## Restricciones

- La configuración de `optionalPreConstructionReminders` vive solo a nivel de proyecto en esta primera versión, sin override por intent. [scope-document]
- Queda fuera editar la configuración desde la interfaz, la autenticación y el multiusuario. [scope-document]
- No se generan automáticamente el ERD ni los mockups: solo se copia el prompt para que el usuario lo pida a la IA. [scope-document]
- Las únicas herramientas de mockups permitidas son `penpot`, `figma`, `html-prototype` y `excalidraw`. [scope-document]
- El backend es Express/TypeScript compilado a CommonJS y la persistencia local del visor es SQLite (`node:sqlite`) con respaldo JSON en `data/`; el árbol `aidlc/` sigue siendo la fuente de verdad del estado. [architecture] [code-structure]
- Antes de modificar código, presentar a la persona el plan de componentes y cambios de estado para su validación. [desc]

## Supuestos

- La configuración se persistirá en el almacén local de configuración del proyecto (`data/viewer.db` o `data/viewer.json`), consistente con la arquitectura existente del visor, y no como un archivo nuevo dentro del intent. [architecture]
- La detección del cambio a Construction usa el estado que el archivo AI-DLC va marcando y que el visor ya anuncia cuando cambia, tal como se respondió en Q2. [Q2]
- Aunque el texto de la acción diga «en este intent», al ser la configuración solo por proyecto, pulsar «No volver a recordar en este intent» aplica `enabled: false` a la configuración del proyecto. [scope-document] [Q3.3]

## Fuera de alcance

- Editar la configuración desde la interfaz, autenticación y multiusuario. [scope-document]
- Editar los archivos de solo lectura del intent (`memory.md`, `aidlc-state.md`, `audit/`). [scope-document]
- Generar automáticamente el ERD o los mockups. [scope-document]
- Herramientas de mockups distintas de `penpot`, `figma`, `html-prototype` y `excalidraw`. [scope-document]

## Preguntas abiertas

- El texto «No volver a recordar en este intent» frente a una configuración solo por proyecto: confirmar si se mantiene la etiqueta literal o si conviene reflejar el ámbito de proyecto en diseño. [scope-document]
- Confirmar en diseño de dominio la ubicación exacta de persistencia dentro del almacén local del visor (`data/`), sin editar archivos de solo lectura del intent. [architecture]
