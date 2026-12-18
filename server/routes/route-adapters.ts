'use strict';

import { readFileSync } from 'node:fs';
import { createAiHandler } from './ai-routes';
import { createApprovalHandler } from './approval-routes';
import { createTerminalHandler } from './terminal-routes';
import { createWorkspaceHandler } from './workspace-routes';
import { createPreConstructionHandler } from './pre-construction-routes';
import { createMcpAdapter } from '../adapters/mcp';
import * as http from '../lib/http';
import * as configModule from '../infra/config';
import * as store from '../services/store';
import * as aidlc from '../services/aidlc';
import * as filesystem from '../lib/fs-utils';
import * as ai from '../services/ai';
import * as agent from '../services/agent';
import * as approvals from '../services/approvals';
import * as approvalHistory from '../services/approval-history';
import * as activity from '../services/activity';
import * as project from '../services/project';
import * as files from '../services/files';
import * as preConstructionReminders from '../services/pre-construction-reminders';
import * as preConstructionDesign from '../services/pre-construction-design';

const config = configModule.config;

export const handleAi = createAiHandler(config, http, ai);
export const handleTerminal = createTerminalHandler({ config, http, terminal: agent });
export const handleApprovals = createApprovalHandler({
  config,
  http,
  store,
  approvals,
  approvalHistory,
  activity,
});
export const handleWorkspace = createWorkspaceHandler({
  config,
  http,
  filesystem: { ...filesystem, readText: (file: string) => readFileSync(file, 'utf8') },
  aidlc,
  project,
  files,
});
export const handlePreConstruction = createPreConstructionHandler({
  config,
  http,
  reminders: preConstructionReminders,
  design: preConstructionDesign,
  activeIntent: () => aidlc.activeIntentName(),
});
export const mcp = createMcpAdapter({ store, aidlc, filesystem });
