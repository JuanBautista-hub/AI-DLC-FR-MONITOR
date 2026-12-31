'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const ptyPath = require.resolve('node-pty');
const sessions = [];
require.cache[ptyPath] = {
  id: ptyPath,
  filename: ptyPath,
  loaded: true,
  exports: {
    spawn(_command, _args, options) {
      const session = {
        pid: 0,
        options,
        writes: [],
        failResize: false,
        onData(fn) {
          this.data = fn;
        },
        onExit(fn) {
          this.exit = fn;
        },
        write(data) {
          this.writes.push(data);
        },
        resize(cols, rows) {
          if (this.failResize) throw new Error('resize falló');
          this.size = [cols, rows];
        },
        kill() {
          this.killed = true;
        },
      };
      sessions.push(session);
      return session;
    },
  },
};
const path = require('node:path');
const serverBuild = process.env.AIDLC_TEST_SERVER || '../../dist/server/services';
const agent = require(`${serverBuild}/agent`);
const store = require(`${serverBuild}/store`);

test('la sesión PTY conserva el orden de entrada, ajusta tamaño y registra la salida', async () => {
  const info = await agent.start({ cols: 800, rows: 0 });
  const session = sessions.at(-1);
  assert.equal(info.running, true);
  assert.equal(info.cols, 500);
  assert.equal(info.rows, 1);
  agent.write('uno');
  agent.write('dos');
  assert.deepEqual(session.writes, ['uno', 'dos']);
  assert.equal(agent.resize(80, 24).cols, 80);
  assert.deepEqual(session.size, [80, 24]);
  session.data('respuesta');
  session.exit({ exitCode: 0 });
  assert.match(agent.getBuffer(), /respuesta/);
  assert.equal(agent.info().running, false);
  assert.equal(agent.info().exitCode, 0);
});

test('detener la sesión invalida la sesión anterior y rechaza entrada posterior', async () => {
  await agent.start();
  const session = sessions.at(-1);
  const stopped = await agent.stop();
  assert.equal(stopped.running, false);
  assert.equal(session.killed, true);
  assert.throws(() => agent.write('tarde'), { status: 409 });
  assert.equal((await agent.stop()).running, false);
  await agent.shutdown();
});

test('detener drena la salida pendiente antes de informar la parada', async (t) => {
  const events = [];
  t.mock.method(store, 'publish', (event) => events.push(event));
  await agent.start();
  const session = sessions.at(-1);
  events.length = 0;
  session.data('salida pendiente');
  await agent.stop();
  const output = events.findIndex((event) => event.event === 'data' && event.data === 'salida pendiente');
  const stopped = events.findIndex((event) => event.event === 'state' && !event.info.running);
  assert.ok(output >= 0, 'la salida pendiente debe publicarse');
  assert.ok(stopped > output, 'la salida debe publicarse antes de la parada');
});

test('un fallo al redimensionar se propaga sin cambiar las dimensiones publicadas', async () => {
  await agent.start({ cols: 120, rows: 40 });
  const session = sessions.at(-1);
  session.failResize = true;
  assert.throws(() => agent.resize(90, 30), /redimensionar/);
  assert.equal(agent.info().cols, 120);
  assert.equal(agent.info().rows, 40);
  await agent.stop();
});

test('start revalida la allowlist y un lanzador rechazado no abre ni modifica la sesión previa', async () => {
  await agent.start({ command: 'opencode' });
  const session = sessions.at(-1);
  const countBefore = sessions.length;
  for (const command of ['OpenCode', 'claude; algo', ' opencode ', '   ', 42]) {
    await assert.rejects(() => agent.start({ command }), { status: 400 });
  }
  assert.equal(sessions.length, countBefore);
  assert.equal(session.killed, undefined);
  assert.equal(agent.info().running, true);
  assert.equal(agent.info().command, 'opencode');
  await agent.stop();
});

test('start con command vacío o ausente abre solo el shell sin inyectar comandos', async () => {
  await agent.start({});
  const session = sessions.at(-1);
  assert.equal(agent.info().running, true);
  assert.equal(agent.info().command, '');
  await new Promise((resolve) => setTimeout(resolve, 450));
  assert.deepEqual(session.writes, []);
  await agent.stop();
});

test('start rechaza cwd fuera de projectRoot sin abrir el PTY', async () => {
  const outside = path.resolve(process.cwd(), '..', '..');
  const countBefore = sessions.length;
  await assert.rejects(() => agent.start({ cwd: outside }), { status: 400 });
  assert.equal(sessions.length, countBefore);
});
