'use strict';
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMcpAdapter = createMcpAdapter;
// Servidor MCP (Streamable HTTP) expuesto en /mcp para que opencode u otros clientes interactúen.
const crypto = require('crypto');
const { config } = require('../infra/config');
const { send, readBody } = require('../lib/http');
let sdkPromise = null;
function loadSdk() {
    if (!sdkPromise) {
        sdkPromise = (async () => {
            const { Server } = await Promise.resolve().then(() => __importStar(require('@modelcontextprotocol/sdk/server/index.js')));
            const { StreamableHTTPServerTransport } = await Promise.resolve().then(() => __importStar(require('@modelcontextprotocol/sdk/server/streamableHttp.js')));
            const types = await Promise.resolve().then(() => __importStar(require('@modelcontextprotocol/sdk/types.js')));
            return { Server, StreamableHTTPServerTransport, ...types };
        })();
    }
    return sdkPromise;
}
const TOOLS = [
    {
        name: 'notify',
        description: 'Envía un aviso a la interfaz del AI-DLC Viewer (aparece como toast/log).',
        inputSchema: {
            type: 'object',
            properties: {
                message: { type: 'string', description: 'Texto del aviso.' },
                level: { type: 'string', enum: ['info', 'warning', 'error'], description: 'Severidad.' },
                intent: { type: 'string', description: 'Intent relacionado (opcional).' },
            },
            required: ['message'],
        },
    },
    {
        name: 'request_approval',
        description: 'Solicita aprobación humana. Si waitSeconds > 0 espera la decisión; si no, devuelve el id en estado pending.',
        inputSchema: {
            type: 'object',
            properties: {
                title: { type: 'string', description: 'Título corto de la aprobación.' },
                detail: { type: 'string', description: 'Detalle o motivo.' },
                intent: { type: 'string', description: 'Intent relacionado.' },
                stage: { type: 'string', description: 'Etapa relacionada.' },
                waitSeconds: { type: 'number', description: 'Segundos a esperar la decisión (0 = no esperar).' },
            },
            required: ['title'],
        },
    },
    {
        name: 'list_pending',
        description: 'Lista las aprobaciones pendientes.',
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'list_approvals',
        description: 'Lista aprobaciones, opcionalmente filtrando por estado.',
        inputSchema: {
            type: 'object',
            properties: { status: { type: 'string', enum: ['pending', 'approved', 'rejected'] } },
        },
    },
    {
        name: 'resolve_approval',
        description: 'Resuelve una aprobación de forma programática.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string' },
                decision: { type: 'string', enum: ['approved', 'rejected'] },
                comment: { type: 'string' },
            },
            required: ['id', 'decision'],
        },
    },
    {
        name: 'wait_for_decision',
        description: 'Espera la decisión de una aprobación pendiente (long-poll).',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string' },
                waitSeconds: { type: 'number', description: 'Segundos máximos a esperar (por defecto 120).' },
            },
            required: ['id'],
        },
    },
    {
        name: 'list_intents',
        description: 'Lista los intents del espacio AI-DLC activo.',
        inputSchema: { type: 'object', properties: {} },
    },
    {
        name: 'get_intent',
        description: 'Devuelve el detalle de un intent (fases, unidades, logs).',
        inputSchema: {
            type: 'object',
            properties: { name: { type: 'string', description: 'dirName del intent.' } },
            required: ['name'],
        },
    },
    {
        name: 'read_file',
        description: 'Lee un archivo de la raíz AI-DLC (por ruta relativa).',
        inputSchema: {
            type: 'object',
            properties: { path: { type: 'string', description: 'Ruta relativa dentro de aidlc/.' } },
            required: ['path'],
        },
    },
];
const textResult = (value) => ({
    content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }],
});
const errorResult = (message) => ({ isError: true, content: [{ type: 'text', text: String(message) }] });
function createMcpAdapter(deps) {
    const { store, aidlc, filesystem: { readText, resolveSafe, isFile }, } = deps;
    async function callTool(name, args) {
        const a = args || {};
        switch (name) {
            case 'notify':
                return textResult({ ok: true, notification: store.addNotification(a) });
            case 'request_approval': {
                const approval = store.requestApproval(a);
                const seconds = Number(a.waitSeconds) || 0;
                if (seconds > 0)
                    return textResult({ approval: await store.waitForDecision(approval.id, Math.min(seconds, 3600) * 1000) });
                return textResult({
                    approval: store.getApproval(approval.id),
                    hint: 'Usa list_pending o wait_for_decision con el id.',
                });
            }
            case 'list_pending':
                return textResult({ approvals: store.listApprovals('pending') });
            case 'list_approvals':
                return textResult({ approvals: store.listApprovals(a.status) });
            case 'resolve_approval': {
                const approval = store.resolveApproval(a.id, a.decision, a.comment, 'agent');
                return approval ? textResult({ approval }) : errorResult('aprobación no encontrada');
            }
            case 'wait_for_decision':
                return textResult({
                    approval: await store.waitForDecision(a.id, Math.min(Number(a.waitSeconds) || 120, 3600) * 1000),
                });
            case 'list_intents':
                return textResult({ intents: aidlc.listIntents() });
            case 'get_intent': {
                const detail = aidlc.intentDetail(a.name);
                return detail ? textResult(detail) : errorResult('intent no encontrado');
            }
            case 'read_file': {
                const full = resolveSafe(a.path || '');
                if (!full || !isFile(full))
                    return errorResult('archivo no válido');
                return textResult(readText(full) || '');
            }
            default:
                return errorResult(`herramienta desconocida: ${name}`);
        }
    }
    function buildServer(sdk) {
        const server = new sdk.Server({ name: 'aidlc-viewer', version: '1.0.0' }, { capabilities: { tools: {} } });
        server.setRequestHandler(sdk.ListToolsRequestSchema, async () => ({ tools: TOOLS }));
        server.setRequestHandler(sdk.CallToolRequestSchema, async (req) => {
            try {
                return await callTool(req.params.name, req.params.arguments);
            }
            catch (e) {
                return errorResult(e.message || String(e));
            }
        });
        return server;
    }
    const transports = new Map();
    function authorized(req) {
        const host = req.headers.host || '';
        if (host !== `localhost:${config.port}` && host !== `127.0.0.1:${config.port}`)
            return false;
        if (!config.mcpToken)
            return true;
        const auth = req.headers.authorization || '';
        const token = auth.startsWith('Bearer ') ? auth.slice(7) : req.headers['x-mcp-token'] || '';
        return token === config.mcpToken;
    }
    const DEBUG = !!process.env.AIDLC_MCP_DEBUG;
    function logReq(tag, req) {
        if (!DEBUG)
            return;
        console.log(`[mcp] ${tag} ${req.method} ${req.url}`, JSON.stringify({
            host: req.headers.host,
            accept: req.headers.accept,
            ct: req.headers['content-type'],
            session: req.headers['mcp-session-id'],
            auth: !!req.headers.authorization,
        }));
    }
    // MCP habla JSON-RPC 2.0 en `application/json`; el visor rechaza con
    // `application/problem+json`. Ambas respuestas se emiten por rutas distintas.
    function sendJsonRpc(res, status, code, message) {
        res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({ jsonrpc: '2.0', error: { code, message }, id: null }));
    }
    async function handle(req, res) {
        logReq('in', req);
        if (!authorized(req)) {
            if (DEBUG)
                console.log('[mcp] no autorizado', req.headers.host);
            return send(res, config.mcpToken ? 401 : 403, { error: 'no autorizado' });
        }
        const sdk = await loadSdk();
        let body;
        if (req.method === 'POST') {
            try {
                const raw = await readBody(req, 4 * 1024 * 1024);
                body = raw ? JSON.parse(raw) : undefined;
            }
            catch {
                return sendJsonRpc(res, 400, -32700, 'JSON inválido');
            }
        }
        const sessionId = req.headers['mcp-session-id'];
        let transport = sessionId ? transports.get(sessionId) : undefined;
        if (!transport) {
            if (sessionId) {
                return sendJsonRpc(res, 404, -32000, 'sesión MCP no encontrada');
            }
            const server = buildServer(sdk);
            transport = new sdk.StreamableHTTPServerTransport({
                sessionIdGenerator: () => crypto.randomUUID(),
                enableJsonResponse: true,
                onsessioninitialized: (sid) => {
                    transports.set(sid, transport);
                },
            });
            transport.onclose = () => {
                if (transport.sessionId)
                    transports.delete(transport.sessionId);
            };
            await server.connect(transport);
        }
        try {
            await transport.handleRequest(req, res, body);
        }
        catch (e) {
            if (DEBUG)
                console.log('[mcp] handleRequest error', e && e.message);
            throw e;
        }
        finally {
            if (DEBUG)
                console.log('[mcp] status', res.statusCode);
        }
    }
    return { handle, TOOLS };
}
