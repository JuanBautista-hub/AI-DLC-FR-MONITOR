'use strict';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { HttpPort } from '../adapters/ports';
import { isSpaceError, resolveSpace, spaceFromQuery } from '../services/spaces';

function readCount(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function createApprovalHandler(deps: {
  config: { token: string; approvalHistoryLimit: number; approvalHistoryMaxLimit: number };
  http: HttpPort;
  store: {
    subscribe(res: ServerResponse, space?: string): void;
    recentNotifications(limit: number, space?: string): unknown;
    listApprovals(status?: string, space?: string): unknown;
    addNotification(input: object): unknown;
    requestApproval(input: object): unknown;
    resolveApproval(id: string, decision: string, comment?: string, by?: string): unknown;
  };
  approvals: { sync(space?: string): unknown; listPending(scope?: string, space?: string): unknown };
  approvalHistory: { listApprovalHistory(limit: number, offset: number, space?: string): unknown };
  activity: { listActivity(limit?: number, space?: string): unknown };
}) {
  const { config, store, approvals, approvalHistory, activity } = deps;
  const { send, sendProblem, sendFailure, sameOrigin, trustedLocal, readBody, PROBLEMS } = deps.http;

  function spaceProblem(res: ServerResponse, url: URL, error: unknown): void {
    const status = isSpaceError(error) ? error.status : 400;
    sendProblem(res, status, {
      type: status === 404 ? '/problems/not-found' : PROBLEMS.invalidRequest.type,
      title: status === 404 ? 'No encontrado' : PROBLEMS.invalidRequest.title,
      detail: error instanceof Error ? error.message : 'El espacio indicado no es válido.',
      instance: url.pathname,
    });
  }

  return async function handleApprovals(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean> {
    const p = url.pathname;
    const match = p.match(/^\/api\/approvals\/([^/]+)$/);
    const get =
      req.method === 'GET' &&
      [
        '/api/events',
        '/api/notifications',
        '/api/activity',
        '/api/approvals',
        '/api/aidlc-approvals',
        '/api/approvals/history',
      ].includes(p);
    const post = req.method === 'POST' && (p === '/api/notify' || p === '/api/approvals' || !!match);
    if (!get && !post) return false;
    if (get && !sameOrigin(req)) {
      if (p === '/api/activity' || p === '/api/approvals' || p === '/api/approvals/history')
        sendProblem(res, 403, PROBLEMS.origin);
      else send(res, 403, { error: 'origen no permitido' });
      return true;
    }
    if (post && !(trustedLocal(req) || (sameOrigin(req) && req.headers['x-viewer-token'] === config.token))) {
      send(res, 403, { error: 'no autorizado' });
      return true;
    }
    if (get) {
      let selectedSpace;
      try {
        selectedSpace = resolveSpace(spaceFromQuery(url)).space;
      } catch (error) {
        spaceProblem(res, url, error);
        return true;
      }
      if (p === '/api/events') store.subscribe(res, selectedSpace);
      else if (p === '/api/notifications')
        send(res, 200, { notifications: store.recentNotifications(50, selectedSpace) });
      else if (p === '/api/activity') {
        try {
          send(res, 200, activity.listActivity(undefined, selectedSpace));
        } catch (e) {
          console.error('[api] no se pudo leer la actividad:', String((e && e.message) || e));
          sendProblem(res, 500, PROBLEMS.internal);
        }
      } else if (p === '/api/approvals') {
        try {
          approvals.sync(selectedSpace);
        } catch {
          /* la consulta local continúa */
        }
        try {
          send(res, 200, {
            approvals: store.listApprovals(url.searchParams.get('status') || undefined, selectedSpace),
          });
        } catch (e) {
          sendFailure(res, 500, e, 'no se pudieron listar las aprobaciones');
        }
      } else if (p === '/api/aidlc-approvals')
        send(res, 200, { approvals: approvals.listPending(undefined, selectedSpace) });
      else {
        const limit = Math.min(
          readCount(url.searchParams.get('limit'), config.approvalHistoryLimit),
          config.approvalHistoryMaxLimit,
        );
        const offset = readCount(url.searchParams.get('offset'), 0);
        try {
          send(res, 200, approvalHistory.listApprovalHistory(limit, offset, selectedSpace));
        } catch (e) {
          sendFailure(res, 500, e, 'no se pudo leer el historial de aprobaciones');
        }
      }
      return true;
    }
    let body;
    try {
      body = JSON.parse(await readBody(req, match ? 16 * 1024 : 32 * 1024));
    } catch {
      send(res, 400, { error: 'JSON inválido' });
      return true;
    }
    if (!body || typeof body !== 'object') {
      send(res, 400, { error: 'JSON inválido' });
    } else if (p === '/api/notify') {
      if (typeof body.message !== 'string' || !body.message.trim()) send(res, 400, { error: 'mensaje requerido' });
      else send(res, 200, { ok: true, notification: store.addNotification(body) });
    } else if (p === '/api/approvals') {
      if (typeof body.title !== 'string' || !body.title.trim()) send(res, 400, { error: 'title requerido' });
      else send(res, 200, { ok: true, approval: store.requestApproval(body) });
    } else if (body.decision !== 'approved' && body.decision !== 'rejected')
      send(res, 400, { error: 'decisión inválida' });
    else {
      let id;
      try {
        id = decodeURIComponent(match[1]);
      } catch {
        id = match[1];
      }
      const approval = store.resolveApproval(id, body.decision, body.comment, body.by || 'human');
      approval ? send(res, 200, { ok: true, approval }) : send(res, 404, { error: 'aprobación no encontrada' });
    }
    return true;
  };
}
