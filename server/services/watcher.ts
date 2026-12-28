'use strict';
export {};
import { scheduleEdits, stopEditObserver } from './edit-observer';
import * as liveFs from './live-fs';
// Vigila todos los spaces de aidlc/spaces/ y avisa por SSE con el space que cambió.
const fs = require('fs');
const { config } = require('../infra/config');
const store = require('./store');
const { listSpaces, resolveSpace } = require('./spaces');
const approvals = require('./approvals');
const activity = require('./activity');

const DEBOUNCE_MS = Number(process.env.AIDLC_WATCH_DEBOUNCE_MS) || 600;
// Carpetas/archivos ruidosos que no afectan a lo que muestra la UI.
const IGNORE = [
  '.aidlc-sessions',
  '.aidlc-codekb-transactions',
  '.aidlc-request-text',
  '.aidlc-engine',
  'active-memory',
  'node_modules',
  '.viewer-tmp',
];

let rootWatcher: any = null;
let planWatcher: any = null;
const spaceWatchers = new Map<string, any>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const approvalTimers = new Map<string, ReturnType<typeof setTimeout>>();
const activityTimers = new Map<string, ReturnType<typeof setTimeout>>();

function ignored(filename) {
  if (!filename) return false;
  return String(filename)
    .split(/[\\/]/)
    .some((seg) => IGNORE.some((ig) => seg.includes(ig)));
}

function schedule(space?: string) {
  scheduleEdits();
  const key = space || '';
  const current = timers.get(key);
  if (current) clearTimeout(current);
  timers.set(
    key,
    setTimeout(() => {
      timers.delete(key);
      store.publish({
        type: 'change',
        time: new Date().toISOString(),
        ...(space ? { space } : {}),
      });
    }, DEBOUNCE_MS),
  );
}

function spaceNames(space?: string): string[] {
  if (space) return [space];
  return listSpaces().spaces.map((entry) => entry.name);
}

function scheduleApprovals(space?: string) {
  for (const name of spaceNames(space)) {
    const current = approvalTimers.get(name);
    if (current) clearTimeout(current);
    approvalTimers.set(
      name,
      setTimeout(() => {
        approvalTimers.delete(name);
        try {
          approvals.sync(name);
        } catch {
          /* ignore */
        }
      }, DEBOUNCE_MS),
    );
  }
}

function scheduleActivity(space?: string) {
  for (const name of spaceNames(space)) {
    const current = activityTimers.get(name);
    if (current) clearTimeout(current);
    activityTimers.set(
      name,
      setTimeout(() => {
        activityTimers.delete(name);
        try {
          activity.sync(name);
        } catch {
          /* ignore */
        }
      }, DEBOUNCE_MS),
    );
  }
}

function closeWatcher(w) {
  if (!w) return null;
  try {
    w.close();
  } catch {
    /* ignore */
  }
  return null;
}

function watchRoot() {
  try {
    rootWatcher = fs.watch(config.root, { recursive: false }, (_event, filename) => {
      const name = filename ? String(filename) : '';
      if (name === 'active-space' || name === 'spaces') {
        restart();
        return;
      }
      if (ignored(filename)) return;
      schedule();
    });
    rootWatcher.on('error', () => {
      rootWatcher = closeWatcher(rootWatcher);
    });
  } catch {
    rootWatcher = null;
  }
}

function watchSpaces() {
  for (const name of listSpaces().spaces.map((entry) => entry.name)) {
    let dir: string;
    try {
      dir = resolveSpace(name).dir;
    } catch {
      continue;
    }
    try {
      const watcher = fs.watch(dir, { recursive: true }, (_event, filename) => {
        if (ignored(filename)) return;
        schedule(name);
        scheduleActivity(name);
        scheduleApprovals(name);
      });
      watcher.on('error', () => {
        spaceWatchers.delete(name);
        closeWatcher(watcher);
      });
      spaceWatchers.set(name, watcher);
    } catch {
      /* un space ilegible no impide vigilar los demás */
    }
  }
}

// Vigila el ledger de preguntas abiertas / plan approvals del motor.
function watchPlan() {
  let dir;
  try {
    dir = approvals.planDir();
  } catch {
    return;
  }
  try {
    planWatcher = fs.watch(dir, { recursive: false }, () => {
      schedule();
      scheduleApprovals();
    });
    planWatcher.on('error', () => {
      planWatcher = closeWatcher(planWatcher);
    });
  } catch {
    planWatcher = null;
  }
}

function stopWatchers() {
  stopEditObserver();
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  for (const timer of approvalTimers.values()) clearTimeout(timer);
  approvalTimers.clear();
  for (const timer of activityTimers.values()) clearTimeout(timer);
  activityTimers.clear();
  rootWatcher = closeWatcher(rootWatcher);
  for (const watcher of spaceWatchers.values()) closeWatcher(watcher);
  spaceWatchers.clear();
  planWatcher = closeWatcher(planWatcher);
}

function stop() {
  stopWatchers();
  liveFs.stop();
}

function start() {
  stopWatchers();
  for (const name of listSpaces().spaces.map((entry) => entry.name)) {
    try {
      activity.sync(name);
    } catch {
      /* inicializa sin toasts */
    }
    try {
      approvals.sync(name);
    } catch {
      /* ignore */
    }
  }
  if (!config.watchEnabled) return;
  watchRoot();
  watchSpaces();
  watchPlan();
}

// Reinicia al cambiar de proyecto/space.
function restart() {
  start();
  scheduleEdits();
  liveFs.restartIfActive();
}

export { start, stop, restart };
module.exports = { start, stop, restart };
