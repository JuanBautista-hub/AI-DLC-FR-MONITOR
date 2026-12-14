'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { URLSearchParams } = require('node:url');

const base = 'aidlc/spaces/default/intents/demo/construction/u4/functional-design/base.md';
const target = 'aidlc/spaces/default/intents/demo/construction/u4/code-generation/target.md';

function fixture(cleanup, withGit = true) {
  const root = fs.mkdtempSync(path.join(__dirname, '.history-'));
  cleanup(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const write = (relative, text) => {
    const full = path.join(root, relative);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, text);
  };
  const commit = (message, stage = true) => {
    if (stage) git('add', 'aidlc');
    git(
      '-c',
      'user.name=Pruebas',
      '-c',
      'user.email=tests@example.invalid',
      '-c',
      'commit.gpgsign=false',
      'commit',
      '-m',
      message,
    );
    return git('rev-parse', 'HEAD');
  };
  write(base, 'base\n');
  let first, second, third;
  if (withGit) {
    git('init', '-b', 'principal');
    git('config', 'core.autocrlf', 'false');
    first = commit('Primera versión');
    write(target, 'objetivo\n');
    second = commit('Agrega objetivo');
    write(base, 'nueva\n');
    third = commit('Actualiza base');
  }
  write('aidlc/sin-historial.md', 'local');
  return { root, write, git, commit, first, second, third };
}

async function serve(handle, config, root, cleanup, rootName = 'aidlc') {
  const previous = { root: config.root, projectRoot: config.projectRoot, port: config.port };
  const server = http.createServer(handle);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  Object.assign(config, { root: path.join(root, rootName), projectRoot: root, port });
  cleanup(async () => {
    Object.assign(config, previous);
    await new Promise((resolve) => server.close(resolve));
  });
  return (endpoint, params) =>
    fetch(`http://127.0.0.1:${port}/api/artifact/${endpoint}?${new URLSearchParams(params)}`);
}

module.exports = { fixture, serve, base, target };
