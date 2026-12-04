'use strict';
// Arranque del servidor HTTP.
const http = require('http');
const { config } = require('./config');
const { isDir } = require('./lib/fs-utils');
const { handle } = require('./routes');
const watcher = require('./watcher');
const agent = require('./agent');

function createServer() {
  return http.createServer((req, res) => { handle(req, res); });
}

function start() {
  const server = createServer();
  server.listen(config.port, config.host, () => {
    console.log(`AI-DLC Viewer: http://localhost:${config.port}`);
    console.log(`  proyecto: ${config.projectRoot}`);
    console.log(`  aidlc:    ${config.root}`);
    console.log(`  mcp:      http://localhost:${config.port}/mcp${config.mcpToken ? '  (token requerido)' : ''}`);
    if (!isDir(config.root)) {
      console.warn('  aviso: no existe la carpeta aidlc en la ruta indicada.');
      console.warn('  uso: node server.js <ruta-del-proyecto>   (la ruta debe contener aidlc/)');
    }
    watcher.start();
  });
  server.on('close', () => { watcher.stop(); agent.shutdown(); });
  return server;
}

module.exports = { createServer, start };
