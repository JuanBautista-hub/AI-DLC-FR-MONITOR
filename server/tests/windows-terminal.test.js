'use strict';
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { Readable } = require('node:stream');
const { test } = require('node:test');
const { config } = require('../../dist/server/infra/config');
const { launchWindowsTerminal } = require('../../dist/server/services/windows-terminal');
const { createWindowsTerminalHandler } = require('../../dist/server/routes/windows-terminal-routes');
const { handle } = require('../../dist/server/routes/routes');

const root = 'C:\\Proyectos\\Mi proyecto';
const alias = 'C:\\Perfil local\\Microsoft\\WindowsApps\\wt.exe';

function fixture(onLaunch = (child) => child.emit('exit', 0, null)) {
  const calls = [];
  let detached = 0;
  const options = {
    platform: 'win32',
    localAppData: 'C:\\Perfil local',
    spawn: (file, args, opts) => {
      calls.push({ file, args, opts });
      const child = Object.assign(new EventEmitter(), { unref: () => detached++ });
      queueMicrotask(() => onLaunch(child));
      return child;
    },
  };
  return { options, calls, detached: () => detached };
}

test('lanza cada modo sin shell y conserva la raíz como un argumento independiente', async () => {
  const { options, calls, detached } = fixture();
  assert.equal(await launchWindowsTerminal('window', root, options), 'accepted');
  assert.equal(await launchWindowsTerminal('tab', 'D:\\Segundo proyecto', options), 'accepted');
  assert.deepEqual(calls, [
    {
      file: alias,
      args: ['-w', 'new', 'new-tab', '--startingDirectory', root],
      opts: { detached: true, stdio: 'ignore', shell: false },
    },
    {
      file: alias,
      args: ['-w', '0', 'new-tab', '--startingDirectory', 'D:\\Segundo proyecto'],
      opts: { detached: true, stdio: 'ignore', shell: false },
    },
  ]);
  assert.equal(detached(), 2);
});

test('acepta un proceso iniciado sin esperar a que cierre la sesión', { timeout: 3000 }, async () => {
  const { options, detached } = fixture((child) => child.emit('spawn'));
  assert.equal(await launchWindowsTerminal('tab', root, options), 'accepted');
  assert.equal(detached(), 1);
});

test('rechaza otra plataforma, rutas con separadores de wt y ubicaciones relativas del alias', async () => {
  const { options, calls } = fixture();
  assert.equal(await launchWindowsTerminal('tab', root, { ...options, platform: 'linux' }), 'platform');
  assert.equal(await launchWindowsTerminal('tab', `${root};otra`, options), 'directory');
  assert.equal(await launchWindowsTerminal('tab', root, { ...options, localAppData: '.\\Perfil' }), 'missing');
  assert.equal(calls.length, 0);
});

test('distingue alias ausente, errores de creación y salida inicial fallida', async () => {
  const missing = fixture((child) => child.emit('error', Object.assign(new Error('ausente'), { code: 'ENOENT' })));
  const denied = fixture((child) => child.emit('error', Object.assign(new Error('denegado'), { code: 'EACCES' })));
  const exited = fixture((child) => {
    child.emit('spawn');
    child.emit('exit', 1, null);
  });
  assert.equal(await launchWindowsTerminal('tab', root, missing.options), 'missing');
  assert.equal(await launchWindowsTerminal('tab', root, denied.options), 'launch');
  assert.equal(await launchWindowsTerminal('tab', root, exited.options), 'launch');
});

test('solo recurre a la ubicación fija de Program Files si el alias está ausente', async () => {
  let attempts = 0;
  const { options, calls } = fixture((child) => {
    if (++attempts === 1) child.emit('error', Object.assign(new Error('ausente'), { code: 'ENOENT' }));
    else child.emit('exit', 0, null);
  });
  assert.equal(await launchWindowsTerminal('tab', root, { ...options, programFiles: 'C:\\Program Files' }), 'accepted');
  assert.deepEqual(
    calls.map(({ file }) => file),
    [alias, 'C:\\Program Files\\Windows Terminal\\wt.exe'],
  );
});

async function request(handler, { headers = {}, remoteAddress = '127.0.0.1', body = '{"mode":"tab"}', url } = {}) {
  const host = `localhost:${config.port}`;
  const endpoint = url ?? '/api/windows-terminal';
  const req = Object.assign(Readable.from([body]), {
    url: endpoint,
    method: 'POST',
    headers: { host, origin: `http://${host}`, 'x-viewer-token': config.token, ...headers },
    socket: { remoteAddress },
  });
  const result = {};
  const res = {
    writeHead: (status, responseHeaders) => Object.assign(result, { status, headers: responseHeaders }),
    end: (data) => (result.body = data ? JSON.parse(data) : null),
  };
  await handler(req, res, new URL(endpoint, `http://${host}`));
  return result;
}

test('exige origen explícito, host local, token válido y conexión loopback', async () => {
  const { options, calls } = fixture();
  const handler = createWindowsTerminalHandler(() => options);
  for (const input of [
    { headers: { origin: undefined } },
    { headers: { origin: 'null' } },
    { headers: { origin: 'http://otro.example' } },
    { headers: { host: 'otro.example', origin: 'http://otro.example' } },
    { headers: { 'x-viewer-token': undefined } },
    { headers: { 'x-viewer-token': 'incorrecto' } },
    { remoteAddress: '192.0.2.5' },
  ]) {
    const { status, headers, body } = await request(handler, input);
    assert.equal(status, 403);
    assert.match(headers['Content-Type'], /^application\/problem\+json/);
    assert.equal(body.instance, '/api/windows-terminal');
  }
  assert.equal(calls.length, 0);
});

test('rechaza modo desconocido, cuerpo inválido, campos adicionales y parámetros de consulta', async () => {
  const { options, calls } = fixture();
  const handler = createWindowsTerminalHandler(() => options);
  for (const body of ['{"mode":"otro"}', '[]', 'null', '{', '{"mode":"tab","command":"x"}', '{}']) {
    assert.equal((await request(handler, { body })).status, 400);
  }
  assert.equal((await request(handler, { url: '/api/windows-terminal?directory=x' })).status, 400);
  assert.equal(calls.length, 0);
});

test('el enrutador principal registra el POST sin usar la excepción de confianza del PTY', async () => {
  const response = await request(handle, { headers: { origin: undefined } });
  assert.equal(response.status, 403);
  assert.equal(response.body.type, '/problems/windows-terminal-forbidden');
});
