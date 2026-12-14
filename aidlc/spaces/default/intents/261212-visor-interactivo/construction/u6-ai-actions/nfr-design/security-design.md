# Diseño de seguridad y recuperación — U6

Fuentes: `security-requirements.md`, `functional-spec.md`, `contract-summary.md` C4/C5.

**NFR2.1.** El adaptador de una acción de bloque construye `prompt` con la pregunta escrita o instrucción fija de resumen y la instantánea de Markdown delimitada como datos. No añade más contenido del documento: la ruta es solo metadato local, `paths=[]` e `history=[]`. Las selecciones y conversación general existentes no se borran ni se envían con la acción de bloque. Reutilizar la cabecera token del asistente existente; no registrar texto o credenciales. Mostrar respuestas y errores como texto o a través del render sanitizado, nunca HTML confiado.

**NFR3.1.** Abrir el flotante lleva el foco a la consulta o al encabezado según el tipo de acción; cerrar devuelve el foco al activador si existe, o a un control estable del workspace. El estado del stream se anuncia con `role=status` y los errores con `role=alert`; no mover el foco al recibir cada fragmento. Controles nativos, foco visible y contraste ≥4,5:1. Probar el recorrido de teclado completo a 1024 px.

**NFR6.1.** Un identificador por acción protege el estado frente a respuestas tardías. Procesar `start`, `delta`, `done`, `error`, `aborted` y cierre prematuro; conservar como incompleto el texto previo al error. El botón Cancelar aborta la petición y el reintento crea un identificador y acumulador nuevos con la misma instantánea. El cierre del flotante conserva el stream y su estado. Rechazar nueva acción durante streaming con aviso; probar doble activación y respuesta tardía.

El backend propio mantiene C4 y sustituye el registro del mensaje crudo del proveedor por una categoría genérica de error en `server/services/ai.ts`; no registra la excepción, respuesta ni contenido. Una prueba del servidor inyecta un error que contiene texto marcador y credenciales ficticias y comprueba que ambos están ausentes de los registros y que el flujo informa el fallo sin exponerlos.
