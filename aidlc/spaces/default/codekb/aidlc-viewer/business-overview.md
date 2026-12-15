# Panorama de negocio

Visor local de espacios AI-DLC: presenta intents, pipeline, artefactos, actividad y aprobaciones; permite consultar documentos, editar Markdown permitido, usar un asistente de IA y ejecutar una terminal de agente. Evidencia: `README.md`, `src/app/app-shell/app-shell.component.ts`, `server/routes/routes.ts`.

La iniciativa pretende mostrar sobre la terminal el archivo seleccionado o modificado por la IA y permitir elegir, editar y guardar sin sobrescritura silenciosa. La implementación actual de detección PTY identifica menciones de rutas, no demuestra modificaciones; el servicio de archivos solo admite escritura de Markdown autorizado bajo la raíz AI-DLC.

Este candidato se basa en una inspección parcial; las áreas superficiales figuran en `reverse-engineering-timestamp.md` y en el handoff.
