'use strict';

import type { IncomingMessage, ServerResponse } from 'node:http';
import { config } from '../infra/config';
import { PROBLEMS, sameOrigin, send, sendProblem } from '../lib/http';
import { ArtifactHistoryHandler, ArtifactProblem, canonicalArtifact } from '../services/artifact-history';
import { isSpaceError, resolveSpace, spaceFromQuery } from '../services/spaces';

export async function handleArtifactHistory(req: IncomingMessage, res: ServerResponse, url: URL) {
  const instance = url.pathname;
  if (req.method !== 'GET' || (instance !== '/api/artifact/history' && instance !== '/api/artifact/content'))
    return false;
  if (!sameOrigin(req)) {
    sendProblem(res, 403, { ...PROBLEMS.origin, instance });
    return true;
  }
  const settings = { projectRoot: config.projectRoot, root: config.root, maxFile: config.maxFile };
  const handler = new ArtifactHistoryHandler(settings);
  let artifact: string | undefined;
  try {
    let selectedSpace: string | undefined;
    if (spaceFromQuery(url) !== undefined) selectedSpace = resolveSpace(spaceFromQuery(url)).space;
    const resolved = await canonicalArtifact(settings.projectRoot, settings.root, url.searchParams.get('path'));
    artifact = resolved.publicPath;
    if (selectedSpace && !artifact.startsWith(`aidlc/spaces/${selectedSpace}/`)) {
      sendProblem(res, 400, {
        ...PROBLEMS.invalidRequest,
        detail: 'La ruta no pertenece al espacio indicado.',
        instance,
      });
      return true;
    }
    const result = instance.endsWith('/history')
      ? await handler.history(resolved)
      : await handler.content(resolved.gitPath, url.searchParams.get('revision'));
    send(res, 200, result);
  } catch (error) {
    if (error instanceof ArtifactProblem) {
      sendProblem(res, error.status, {
        type: 'about:blank',
        title: error.status === 400 ? 'Solicitud no válida' : 'No encontrado',
        detail: error.message,
        instance,
      });
    } else if (isSpaceError(error)) {
      sendProblem(res, error.status, {
        type: error.status === 404 ? '/problems/not-found' : PROBLEMS.invalidRequest.type,
        title: error.status === 404 ? 'No encontrado' : PROBLEMS.invalidRequest.title,
        detail: error.message,
        instance,
      });
    } else {
      console.error('[api] historial de artefacto', { status: 500, category: 'lectura-historial', path: artifact });
      sendProblem(res, 500, { ...PROBLEMS.internal, instance });
    }
  }
  return true;
}
