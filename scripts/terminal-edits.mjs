// OpenCode, solo para procesos iniciados dentro de la terminal del visor.
export default async function terminalEdits(
  _input,
  { key = process.env.VIEWER_EDIT_SESSION, port = Number(process.env.VIEWER_EDIT_PORT) } = {},
) {
  if (!key || !Number.isInteger(port)) return {};
  return {
    async event({ event }) {
      if (event.type !== 'file.edited' || !event.properties?.file) return;
      try {
        const response = await fetch(`http://127.0.0.1:${port}/api/agent/edited`, {
          method: 'POST',
          headers: { 'x-edit-session': key, 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: event.properties.file }),
          redirect: 'error',
          signal: AbortSignal.timeout(900),
        });
        if (!response.ok && response.status !== 403) console.warn('No se registró la edición en el visor.');
      } catch {
        console.warn('El visor no está disponible.');
      }
    },
  };
}
