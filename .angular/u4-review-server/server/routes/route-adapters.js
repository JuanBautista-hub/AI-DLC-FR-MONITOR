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
exports.mcp = exports.handleWorkspace = exports.handleApprovals = exports.handleTerminal = exports.handleAi = void 0;
const node_fs_1 = require("node:fs");
const ai_routes_1 = require("./ai-routes");
const approval_routes_1 = require("./approval-routes");
const terminal_routes_1 = require("./terminal-routes");
const workspace_routes_1 = require("./workspace-routes");
const mcp_1 = require("../adapters/mcp");
const http = __importStar(require("../lib/http"));
const configModule = __importStar(require("../infra/config"));
const store = __importStar(require("../services/store"));
const aidlc = __importStar(require("../services/aidlc"));
const filesystem = __importStar(require("../lib/fs-utils"));
const ai = __importStar(require("../services/ai"));
const agent = __importStar(require("../services/agent"));
const approvals = __importStar(require("../services/approvals"));
const approvalHistory = __importStar(require("../services/approval-history"));
const activity = __importStar(require("../services/activity"));
const project = __importStar(require("../services/project"));
const files = __importStar(require("../services/files"));
const config = configModule.config;
exports.handleAi = (0, ai_routes_1.createAiHandler)(config, http, ai);
exports.handleTerminal = (0, terminal_routes_1.createTerminalHandler)({ config, http, terminal: agent });
exports.handleApprovals = (0, approval_routes_1.createApprovalHandler)({
    config,
    http,
    store,
    approvals,
    approvalHistory,
    activity,
});
exports.handleWorkspace = (0, workspace_routes_1.createWorkspaceHandler)({
    config,
    http,
    filesystem: { ...filesystem, readText: (file) => (0, node_fs_1.readFileSync)(file, 'utf8') },
    aidlc,
    project,
    files,
});
exports.mcp = (0, mcp_1.createMcpAdapter)({ store, aidlc, filesystem });
