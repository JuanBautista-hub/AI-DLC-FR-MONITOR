'use strict';
Object.defineProperty(exports, "__esModule", { value: true });
exports.start = start;
exports.stop = stop;
exports.restart = restart;
// Vigila solo el space activo y avisa por SSE cuando cambia (sin polling).
// Más barato que vigilar todo aidlc/: ignora sesiones, transacciones y memoria temporal.
const fs = require('fs');
const { config } = require('../infra/config');
const store = require('./store');
const { spaceDir } = require('./aidlc');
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
let rootWatcher = null;
let spaceWatcher = null;
let planWatcher = null;
let timer = null;
let approvalTimer = null;
let activityTimer = null;
function ignored(filename) {
    if (!filename)
        return false;
    return String(filename)
        .split(/[\\/]/)
        .some((seg) => IGNORE.some((ig) => seg.includes(ig)));
}
function schedule() {
    if (timer)
        clearTimeout(timer);
    timer = setTimeout(() => {
        timer = null;
        store.publish({ type: 'change', time: new Date().toISOString() });
    }, DEBOUNCE_MS);
}
function scheduleApprovals() {
    if (approvalTimer)
        clearTimeout(approvalTimer);
    approvalTimer = setTimeout(() => {
        approvalTimer = null;
        try {
            approvals.sync();
        }
        catch {
            /* ignore */
        }
    }, DEBOUNCE_MS);
}
function scheduleActivity() {
    if (activityTimer)
        clearTimeout(activityTimer);
    activityTimer = setTimeout(() => {
        activityTimer = null;
        try {
            activity.sync();
        }
        catch {
            /* ignore */
        }
    }, DEBOUNCE_MS);
}
function closeWatcher(w) {
    if (!w)
        return null;
    try {
        w.close();
    }
    catch {
        /* ignore */
    }
    return null;
}
function watchRoot() {
    // Solo nivel raíz: detecta cambios en active-space (para reenganchar el watcher del space).
    try {
        rootWatcher = fs.watch(config.root, { recursive: false }, (_event, filename) => {
            if (filename && String(filename).includes('active-space')) {
                restart();
                return;
            }
            if (ignored(filename))
                return;
            schedule();
        });
        rootWatcher.on('error', () => {
            rootWatcher = closeWatcher(rootWatcher);
        });
    }
    catch {
        rootWatcher = null;
    }
}
function watchSpace() {
    let dir;
    try {
        dir = spaceDir().dir;
    }
    catch {
        return;
    }
    try {
        spaceWatcher = fs.watch(dir, { recursive: true }, (_event, filename) => {
            if (ignored(filename))
                return;
            schedule();
            scheduleActivity();
        });
        spaceWatcher.on('error', () => {
            spaceWatcher = closeWatcher(spaceWatcher);
        });
    }
    catch {
        spaceWatcher = null;
    }
}
// Vigila el ledger de preguntas abiertas / plan approvals del motor.
function watchPlan() {
    let dir;
    try {
        dir = approvals.planDir();
    }
    catch {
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
    }
    catch {
        planWatcher = null;
    }
}
function stop() {
    if (timer) {
        clearTimeout(timer);
        timer = null;
    }
    if (approvalTimer) {
        clearTimeout(approvalTimer);
        approvalTimer = null;
    }
    if (activityTimer) {
        clearTimeout(activityTimer);
        activityTimer = null;
    }
    rootWatcher = closeWatcher(rootWatcher);
    spaceWatcher = closeWatcher(spaceWatcher);
    planWatcher = closeWatcher(planWatcher);
}
function start() {
    stop();
    try {
        activity.sync();
    }
    catch {
        /* inicializa sin toasts */
    }
    try {
        approvals.sync();
    }
    catch {
        /* ignore */
    }
    if (!config.watchEnabled)
        return;
    watchRoot();
    watchSpace();
    watchPlan();
}
// Reinicia al cambiar de proyecto/space.
function restart() {
    start();
}
module.exports = { start, stop, restart };
