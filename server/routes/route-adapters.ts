'use strict';

import { readFileSync } from 'node:fs';
import { createAiHandler } from './ai-routes';
import { createApprovalHandler } from './approval-routes';
import { createTerminalHandler } from './terminal-routes';
import { createCliHandler } from './cli-routes';
import { createWorkspaceHandler } from './workspace-routes';
import { createSpacesHandler } from './spaces-routes';
import { createPreConstructionHandler } from './pre-construction-routes';
import { createCodekbHandler } from './codekb-routes';
import { createLiveHandler } from './live-routes';
import { createMcpAdapter } from '../adapters/mcp';
import * as http from '../lib/http';
import * as configModule from '../infra/config';
import * as store from '../services/store';
import * as aidlc from '../services/aidlc';
import * as filesystem from '../lib/fs-utils';
import * as ai from '../services/ai';
import * as agent from '../services/agent';
import * as terminalPolicy from '../services/terminal-launcher-policy';
import { createSystemMetricsProvider } from '../services/terminal-metrics';
import { createTerminalContextProvider } from '../services/terminal-context';
import * as approvals from '../services/approvals';
import * as approvalHistory from '../services/approval-history';
import * as activity from '../services/activity';
import * as project from '../services/project';
import * as files from '../services/files';
import * as preConstructionReminders from '../services/pre-construction-reminders';
import * as preConstructionDesign from '../services/pre-construction-design';
import * as codekb from '../services/codekb';
import * as spaces from '../services/spaces';
import * as commandCatalog from '../services/command-catalog';
import * as live from '../services/live';
import * as liveFs from '../services/live-fs';

const config = configModule.config;

export const handleAi = createAiHandler(config, http, ai);
export const handleTerminal = createTerminalHandler({
  config,
  http,
  terminal: agent,
  policy: terminalPolicy,
  metrics: createSystemMetricsProvider(),
  context: createTerminalContextProvider({ root: config.root, projectRoot: config.projectRoot }),
});
export const handleCli = createCliHandler({
  config,
  http,
  agent,
  catalog: { list: commandCatalog.listRunners, build: commandCatalog.buildLaunchCommand },
});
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
export const handleSpaces = createSpacesHandler({ http, spaces });
export const handlePreConstruction = createPreConstructionHandler({
  config,
  http,
  reminders: preConstructionReminders,
  design: preConstructionDesign,
  activeIntent: (space?: string) => aidlc.activeIntentName(space),
});
export const handleCodekb = createCodekbHandler({ http, codekb });
export const handleLive = createLiveHandler({ config, http, live, liveFs });
export const mcp = createMcpAdapter({ store, aidlc, filesystem });
