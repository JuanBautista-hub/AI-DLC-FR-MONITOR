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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createServer = createServer;
exports.start = start;
// Arranque del servidor HTTP.
const node_http_1 = require("node:http");
const configModule = __importStar(require("./infra/config"));
const fs_utils_1 = require("./lib/fs-utils");
const routes_1 = require("./routes/routes");
const http_1 = require("./lib/http");
const watcher = __importStar(require("./services/watcher"));
const agent = __importStar(require("./services/agent"));
const express_1 = __importDefault(require("express"));
const config = configModule.config;
function createServer() {
    const app = (0, express_1.default)();
    app.disable('x-powered-by');
    app.use((req, res, next) => {
        Promise.resolve((0, routes_1.handle)(req, res)).catch(next);
    });
    app.use((err, _req, res, _next) => {
        if (res.headersSent)
            return;
        return (0, http_1.sendFailure)(res, 500, err, 'fallo HTTP');
    });
    return (0, node_http_1.createServer)(app);
}
function start() {
    const server = createServer();
    server.listen(config.port, config.host, () => {
        console.log(`AI-DLC Viewer: http://localhost:${config.port}`);
        console.log(`  proyecto: ${config.projectRoot}`);
        console.log(`  aidlc:    ${config.root}`);
        console.log(`  mcp:      http://localhost:${config.port}/mcp${config.mcpToken ? '  (token requerido)' : ''}`);
        if (!(0, fs_utils_1.isDir)(config.root)) {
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
module.exports = { createServer, start };
