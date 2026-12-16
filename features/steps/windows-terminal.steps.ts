import { After, Given, Then, When } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { config } from '../../server/infra/config';

interface TerminalWorld {
  server?: Server;
  original?: { port: number; projectRoot: string };
  base: string;
  platform: NodeJS.Platform;
  failure: string;
  calls: { executable: string; args: string[]; options: unknown }[];
  response: Response;
}

const load = createRequire(__filename);

Given('un monitor en Windows con el proyecto activo {string}', async function (this: TerminalWorld, root: string) {
  const { createWindowsTerminalHandler } = load(
    '../../server/routes/windows-terminal-routes',
  ) as typeof import('../../server/routes/windows-terminal-routes');
  this.platform = 'win32';
  this.failure = '';
  this.calls = [];
  this.original = { port: config.port, projectRoot: config.projectRoot };
  config.projectRoot = root;
  const handler = createWindowsTerminalHandler(() => ({
    platform: this.platform,
    localAppData: 'C:\\Perfil local',
    spawn: (executable, args, options) => {
      this.calls.push({ executable, args, options });
      const child = Object.assign(new EventEmitter(), { unref() {} });
      queueMicrotask(() => {
        if (this.failure === 'instalación ausente') {
          child.emit('error', Object.assign(new Error('alias ausente'), { code: 'ENOENT' }));
        } else child.emit('exit', this.failure === 'fallo de inicio' ? 1 : 0, null);
      });
      return child;
    },
  }));
  this.server = createServer(async (req, res) => {
    if (!(await handler(req, res, new URL(req.url!, this.base)))) res.writeHead(404).end();
  }).listen(0, '127.0.0.1');
  await once(this.server, 'listening');
  config.port = (this.server.address() as AddressInfo).port;
  this.base = `http://127.0.0.1:${config.port}`;
});

After(async function (this: TerminalWorld) {
  if (this.original) Object.assign(config, this.original);
  if (this.server) await new Promise<void>((resolve) => this.server!.close(() => resolve()));
});

Given('que cambio el proyecto activo a {string}', (root: string) => {
  config.projectRoot = root;
});

Given('el entorno de Windows Terminal presenta {string}', function (this: TerminalWorld, failure: string) {
  this.failure = failure;
  if (failure === 'otro sistema') this.platform = 'linux';
});

async function request(world: TerminalWorld, body: object, input = '') {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Origin: world.base };
  if (input !== 'sin token') headers['x-viewer-token'] = config.token;
  if (input === 'otro origen') headers.Origin = 'http://otro.example';
  world.response = await fetch(`${world.base}/api/windows-terminal`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

When('solicito Windows Terminal en modo {string}', async function (this: TerminalWorld, mode: string) {
  await request(this, { mode });
});

When('solicito Windows Terminal con {string}', async function (this: TerminalWorld, input: string) {
  const body: Record<string, string> = { mode: 'window' };
  if (input === 'directorio adicional') body.directory = 'D:\\Otra carpeta';
  if (input === 'comando adicional') body.command = 'no permitido';
  await request(this, body, input);
});

Then(
  'el lanzador recibe el destino {string} y la raíz activa como un solo argumento',
  function (this: TerminalWorld, target: string) {
    assert.equal(this.response.status, 204);
    assert.deepEqual(this.calls.at(-1), {
      executable: 'C:\\Perfil local\\Microsoft\\WindowsApps\\wt.exe',
      args: ['-w', target, 'new-tab', '--startingDirectory', config.projectRoot],
      options: { detached: true, stdio: 'ignore', shell: false },
    });
  },
);

Then('el monitor ha solicitado dos lanzamientos independientes', function (this: TerminalWorld) {
  assert.equal(this.calls.length, 2);
  assert.notEqual(this.calls[0].args.at(-1), this.calls[1].args.at(-1));
});

Then(
  'obtengo el problema de Windows Terminal {string} con estado {int}',
  async function (this: TerminalWorld, type: string, status: number) {
    assert.equal(this.response.status, status);
    assert.match(this.response.headers.get('content-type') ?? '', /^application\/problem\+json/);
    const body = await this.response.json();
    assert.equal(body.type, `/problems/${type}`);
    assert.equal(body.status, status);
    assert.equal(body.instance, '/api/windows-terminal');
    assert.ok(body.title && body.detail);
    assert.ok(!body.detail.includes(config.projectRoot));
  },
);

Then('no se ha invocado el lanzador de Windows Terminal', function (this: TerminalWorld) {
  assert.equal(this.calls.length, 0);
});
