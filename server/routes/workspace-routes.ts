'use strict';
import { edits, editContext } from '../services/session-edits';
import { gitEditedFiles } from '../services/git-edited-files';
import { pluginConfig } from '../adapters/pty-adapter';
import { relative, sep } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';
import { extname } from 'node:path';
import { isSpaceError, resolveSpace, spaceFromQuery } from '../services/spaces';

export function createWorkspaceHandler(deps: {
  config: { root: string; projectRoot: string; token: string; maxFile: number; textExt: Set<string> };
  http: HttpPort;
  filesystem: {
    isDir(file: string): boolean;
    listDir(file: string): { name: string; isDirectory(): boolean }[];
    resolveSafe(file: string): string | null;
    statSafe(file: string): { isFile(): boolean; size: number; mtimeMs: number } | null;
    readText(file: string): string;
  };
  aidlc: {
    spaceDir(space?: unknown): { space: string };
    listIntents(space?: unknown): unknown;
    intentDetail(name: string, space?: unknown): unknown;
    stageFiles(intent: string, phase: string, stage: string, space?: unknown): unknown;
  };
  project: {
    getProjectInfo(space?: unknown): unknown;
    browseData(path: string): unknown;
    listWorkspaces(): unknown;
    applyProjectRoot(path: unknown): unknown;
  };
  files: {
    isEditable(file: string): boolean;
    serveRaw(req: IncomingMessage, res: ServerResponse, path: string): void;
    saveFile(req: IncomingMessage, res: ServerResponse, url: URL): Promise<void>;
  };
}) {
  const { config, aidlc, project, files } = deps;
  const { isDir, listDir, resolveSafe, statSafe, readText } = deps.filesystem;
  const { send, sendProblem, sameOrigin, readBody, PROBLEMS } = deps.http;

  function spaceProblem(res: ServerResponse, url: URL, error: unknown): void {
    const status = isSpaceError(error) ? error.status : 400;
    sendProblem(res, status, {
      type: status === 404 ? '/problems/not-found' : PROBLEMS.invalidRequest.type,
      title: status === 404 ? 'No encontrado' : PROBLEMS.invalidRequest.title,
      detail: isError(error) ? error.message : 'El espacio indicado no es válido.',
      instance: url.pathname,
    });
  }

  function isError(error: unknown): error is Error {
    return error instanceof Error;
  }

  function selectedSpace(url: URL): { space: string; dir: string } | null {
    return resolveSpace(spaceFromQuery(url));
  }

  function pathInsideSpace(full: string, space: string): boolean {
    const rel = relative(config.root, full).split(sep).join('/');
    return rel === `spaces/${space}` || rel.startsWith(`spaces/${space}/`);
  }

  return async function handleWorkspace(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
    const p = url.pathname;
    if (p.startsWith('/raw/')) {
      files.serveRaw(req, res, p);
      return true;
    }
    if (p === '/api/overview') {
      let selected;
      try {
        selected = selectedSpace(url);
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      const local = sameOrigin(req);
      const projectAtRequest = config.projectRoot;
      const changed =
        local && req.method === 'GET' && url.searchParams.get('edited') === '1'
          ? await gitEditedFiles(projectAtRequest, config.maxFile)
          : undefined;
      send(res, 200, {
        root: config.root,
        project: config.projectRoot,
        documentRoot: relative(config.projectRoot, config.root).split(sep).join('/'),
        editedFiles: local ? edits.list(config.projectRoot) : [],
        ...(changed && { gitEditedFiles: config.projectRoot === projectAtRequest ? changed : [] }),
        editContext: editContext(),
        editConfigInvalid: pluginConfig(process.env.OPENCODE_CONFIG_CONTENT, 'visor') === null,
        space: selected.space,
        exists: isDir(config.root),
        intents: aidlc.listIntents(selected.space),
        token: sameOrigin(req) ? config.token : null,
      });
      return true;
    }
    if (p === '/api/intent') {
      let selected;
      try {
        selected = selectedSpace(url);
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      const data = aidlc.intentDetail(url.searchParams.get('name'), selected.space);
      data ? send(res, 200, data) : send(res, 404, { error: 'intent no encontrado' });
      return true;
    }
    if (p === '/api/stage') {
      let selected;
      try {
        selected = selectedSpace(url);
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      const list = aidlc.stageFiles(
        url.searchParams.get('intent'),
        url.searchParams.get('phase'),
        url.searchParams.get('stage'),
        selected.space,
      );
      list ? send(res, 200, { files: list }) : send(res, 404, { error: 'etapa no encontrada' });
      return true;
    }
    if (p === '/api/ls') {
      let selected = null;
      try {
        selected = spaceFromQuery(url) ? selectedSpace(url) : null;
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      const full = resolveSafe(url.searchParams.get('path') || '');
      if (!full || !isDir(full)) send(res, 404, { error: 'ruta inválida' });
      else if (selected && !pathInsideSpace(full, selected.space))
        sendProblem(res, 400, { ...PROBLEMS.invalidRequest, detail: 'La ruta no pertenece al espacio indicado.' });
      else {
        const items = listDir(full)
          .filter((e) => !e.name.startsWith('.'))
          .map((e) => ({ name: e.name, dir: e.isDirectory() }))
          .sort((a, b) => Number(b.dir) - Number(a.dir) || a.name.localeCompare(b.name));
        send(res, 200, { items });
      }
      return true;
    }
    if (p === '/api/file' && req.method === 'GET') {
      let selected = null;
      try {
        selected = spaceFromQuery(url) ? selectedSpace(url) : null;
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      const full = resolveSafe(url.searchParams.get('path') || '');
      if (selected && full && !pathInsideSpace(full, selected.space)) {
        sendProblem(res, 400, { ...PROBLEMS.invalidRequest, detail: 'La ruta no pertenece al espacio indicado.' });
        return true;
      }
      if (!full || !config.textExt.has(extname(full).toLowerCase())) {
        sendProblem(res, 400, { ...PROBLEMS.invalidRequest, detail: 'El archivo solicitado no está permitido.' });
      } else {
        const st = statSafe(full);
        if (!st || !st.isFile() || st.size > config.maxFile)
          sendProblem(res, 400, {
            ...PROBLEMS.invalidRequest,
            detail: 'El archivo solicitado no existe o excede el tamaño máximo.',
          });
        else
          send(res, 200, {
            content: readText(full),
            mtimeMs: st.mtimeMs,
            editable: files.isEditable(full),
          });
      }
      return true;
    }
    if (p === '/api/file' && req.method === 'PUT') {
      let selected = null;
      try {
        selected = spaceFromQuery(url) ? selectedSpace(url) : null;
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      const full = selected ? resolveSafe(url.searchParams.get('path') || '') : null;
      if (selected && full && !pathInsideSpace(full, selected.space)) {
        sendProblem(res, 400, { ...PROBLEMS.invalidRequest, detail: 'La ruta no pertenece al espacio indicado.' });
        return true;
      }
      await files.saveFile(req, res, url);
      return true;
    }
    if (p === '/api/project') {
      let selected;
      try {
        selected = selectedSpace(url);
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      const info = project.getProjectInfo(selected.space) as Record<string, unknown>;
      send(res, 200, { ...info, space: selected.space });
      return true;
    }
    if (p === '/api/workspaces' && req.method === 'GET') {
      if (!sameOrigin(req)) {
        sendProblem(res, 403, PROBLEMS.origin);
        return true;
      }
      const workspaces = project.listWorkspaces() as Array<Record<string, unknown> & { current?: boolean }>;
      const active = workspaces.find((item) => item.current) ?? null;
      let space = 'default';
      if (active) {
        try {
          space = selectedSpace(url).space;
        } catch (error) {
          if (spaceFromQuery(url)) {
            spaceProblem(res, url, error);
            return true;
          }
          space = 'default';
        }
      }
      send(res, 200, {
        project: active ? config.projectRoot : null,
        root: active ? config.root : null,
        space,
        active,
        workspaces,
      });
      return true;
    }
    if (p === '/api/workspaces/activate' && req.method === 'POST') {
      if (!sameOrigin(req)) {
        sendProblem(res, 403, PROBLEMS.origin);
        return true;
      }
      if (req.headers['x-viewer-token'] !== config.token) {
        sendProblem(res, 403, {
          type: '/problems/unauthorized',
          title: 'No autorizado',
          detail: 'Token del visor requerido.',
        });
        return true;
      }
      let body;
      try {
        body = JSON.parse(await readBody(req, 64 * 1024));
      } catch {
        sendProblem(res, 400, { ...PROBLEMS.invalidRequest, detail: 'JSON inválido' });
        return true;
      }
      try {
        const result = project.applyProjectRoot(body && body.path) as Record<string, unknown>;
        edits.reset();
        const workspaces = project.listWorkspaces() as Array<Record<string, unknown> & { current?: boolean }>;
        const active = workspaces.find((item) => item.current) ?? null;
        send(res, 200, { ...result, active, workspaces });
      } catch (e) {
        send(res, e.status || 500, { error: String(e.message || e) });
      }
      return true;
    }
    if (p === '/api/fs') {
      if (!sameOrigin(req)) send(res, 403, { error: 'origen no permitido' });
      else {
        try {
          send(res, 200, project.browseData(url.searchParams.get('path') || ''));
        } catch (e) {
          send(res, e.status || 500, { error: String(e.message || e) });
        }
      }
      return true;
    }
    if (p === '/api/root' && req.method === 'POST') {
      if (!sameOrigin(req) || req.headers['x-viewer-token'] !== config.token) {
        send(res, 403, { error: 'no autorizado' });
        return true;
      }
      let body;
      try {
        body = JSON.parse(await readBody(req, 64 * 1024));
      } catch {
        send(res, 400, { error: 'JSON inválido' });
        return true;
      }
      try {
        const result = project.applyProjectRoot(body && body.path);
        edits.reset();
        send(res, 200, result);
      } catch (e) {
        send(res, e.status || 500, { error: String(e.message || e) });
      }
      return true;
    }
    return false;
  };
}
