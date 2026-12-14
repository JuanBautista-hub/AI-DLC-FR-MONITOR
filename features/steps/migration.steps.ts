import { Given, When, Then, Before, After } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { EventEmitter } from 'node:events';

// Módulos del servidor (tsx resuelve .ts desde el import .js).
import { config } from '../../server/infra/config.js';
import { saveFile } from '../../server/services/files.js';
import { mcp } from '../../server/routes/route-adapters.js';
import { createAiHandler } from '../../server/routes/ai-routes.js';
import * as http from '../../server/lib/http.js';

interface Ctx {
  root: string;
  file: string;
  baseMtime: number;
  response?: { status: number; headers: Record<string, string>; body: string };
}
const ctx: Ctx = { root: '', file: '', baseMtime: 0 };

function response() {
  return Object.assign(new EventEmitter(), {
    status: 0,
    headers: {} as Record<string, string>,
    body: '',
    headersSent: false,
    writableEnded: false,
    writeHead(status: number, headers: Record<string, string>) {
      this.status = status;
      this.headers = headers ?? {};
      this.headersSent = true;
    },
    end(payload?: string) {
      if (payload != null) this.body = String(payload);
      this.writableEnded = true;
    },
  });
}

function context() {
  const res = response();
  ctx.response = res;
  return res;
}

Before(function () {
  ctx.root = fs.mkdtempSync(path.join(__dirname, '.tmp-migration-'));
  config.root = ctx.root;
  config.backupDir = path.join(ctx.root, 'backups');
});

After(function () {
  fs.rmSync(ctx.root, { recursive: true, force: true });
});

Given(
  'un espacio de trabajo temporal con el archivo {string} y contenido {string}',
  function (relative: string, content: string) {
    ctx.file = path.join(ctx.root, relative);
    fs.mkdirSync(path.dirname(ctx.file), { recursive: true });
    fs.writeFileSync(ctx.file, content, 'utf8');
    ctx.baseMtime = fs.statSync(ctx.file).mtimeMs;
  },
);

function saveRequest(content: string, token: string) {
  const payload = JSON.stringify({ content, baseMtime: ctx.baseMtime });
  const chunks = [Buffer.from(payload)];
  return {
    headers: { host: `127.0.0.1:${config.port}`, 'x-viewer-token': token },
    on(event: string, handler: (chunk?: Buffer) => void) {
      if (event === 'data') queueMicrotask(() => chunks.forEach((c) => handler(c)));
      if (event === 'end') queueMicrotask(() => queueMicrotask(() => handler()));
      return this;
    },
    destroy() {},
  };
}

When('guardo {string} con contenido {string} y la versión vigente', async function (relative: string, content: string) {
  const res = context();
  const url = new URL(`http://localhost/api/file?path=${encodeURIComponent(relative)}`);
  // @ts-expect-error mock de petición para la prueba
  await saveFile(saveRequest(content, config.token), res, url);
  ctx.response = { status: res.status, headers: res.headers, body: res.body };
});

When(
  'guardo {string} con contenido {string} y una versión obsoleta',
  async function (relative: string, content: string) {
    ctx.baseMtime = 1;
    const res = context();
    const url = new URL(`http://localhost/api/file?path=${encodeURIComponent(relative)}`);
    // @ts-expect-error mock de petición para la prueba
    await saveFile(saveRequest(content, config.token), res, url);
    ctx.response = { status: res.status, headers: res.headers, body: res.body };
  },
);

Then('la respuesta es {int} y el archivo contiene {string}', function (status: number, content: string) {
  assert.equal(ctx.response?.status, status);
  assert.equal(fs.readFileSync(ctx.file, 'utf8'), content);
});

Then('existe una copia de seguridad con el contenido {string}', function (content: string) {
  const backups = fs.readdirSync(config.backupDir);
  assert.equal(backups.length, 1);
  assert.equal(fs.readFileSync(path.join(config.backupDir, backups[0]), 'utf8'), content);
});

function mcpRequest(body: string, host: string) {
  const req = Readable.from([Buffer.from(body)]) as unknown as {
    method: string;
    url: string;
    headers: Record<string, string>;
  };
  req.method = 'POST';
  req.url = '/mcp';
  req.headers = { host };
  return req;
}

When('MCP recibe una petición desde el host {string}', async function (host: string) {
  const res = context();
  // @ts-expect-error mock de petición para la prueba
  await mcp.handle(mcpRequest('{}', host), res);
  ctx.response = { status: res.status, headers: res.headers, body: res.body };
});

When('MCP recibe una petición con cuerpo inválido', async function () {
  const res = context();
  // @ts-expect-error mock de petición para la prueba
  await mcp.handle(mcpRequest('{', `localhost:${config.port}`), res);
  ctx.response = { status: res.status, headers: res.headers, body: res.body };
});

Then('la respuesta es {int} con tipo {string}', function (status: number, type: string) {
  assert.equal(ctx.response?.status, status);
  assert.match(String(ctx.response?.headers['Content-Type']), new RegExp(type.replace('+', '\\+')));
});

Then(
  'la respuesta es {int} con tipo {string} y código JSON-RPC {int}',
  function (status: number, type: string, code: number) {
    assert.equal(ctx.response?.status, status);
    assert.match(String(ctx.response?.headers['Content-Type']), new RegExp(type));
    assert.equal(JSON.parse(String(ctx.response?.body)).error.code, code);
  },
);

When('la ruta de IA analiza una solicitud que falla la validación', async function () {
  const handler = createAiHandler(config, http, {
    publicConfig: () => ({}),
    saveConfig: () => ({}),
    listModels: async () => ({}),
    analyzeStream: async () => {
      throw Object.assign(new Error('escribe una pregunta'), { status: 400 });
    },
  });
  const req = Readable.from([Buffer.from('{"prompt":""}')]) as unknown as {
    method: string;
    headers: Record<string, string>;
  };
  req.method = 'POST';
  req.headers = { host: `localhost:${config.port}` };
  const res = context();
  // @ts-expect-error mock de petición/respuesta para la prueba
  await handler(req, res, '/api/ai/analyze');
  ctx.response = { status: res.status, headers: res.headers, body: res.body };
});
