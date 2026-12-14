'use strict';
// Arranque del servidor HTTP.
import { createServer as createHttpServer } from 'node:http';
import * as configModule from './infra/config';
import { isDir } from './lib/fs-utils';
import { handle } from './routes/routes';
import { sendFailure } from './lib/http';
import * as watcher from './services/watcher';
import * as agent from './services/agent';

import express from 'express';
import type { NextFunction, Request, Response } from 'express';
const config = configModule.config;

function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handle(req, res)).catch(next);
  });
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    return sendFailure(res, 500, err, 'fallo HTTP');
  });
  return createHttpServer(app);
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
  server.on('close', () => {
    watcher.stop();
    void agent.shutdown();
  });
  return server;
}

export { createServer, start };
module.exports = { createServer, start };
