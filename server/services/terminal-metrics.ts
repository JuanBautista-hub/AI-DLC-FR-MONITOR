'use strict';
// Proveedor de métricas del sistema (CPU/RAM) con el módulo os, consultado en el
// mismo ciclo de estado de GET /api/agent. Nunca lanza hacia el exterior.
const os = require('os');

function clampPercent(value: number): number {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  return Math.max(0, Math.min(100, rounded));
}

export function createSystemMetricsProvider(
  deps: {
    cpus?: () => unknown;
    totalmem?: () => unknown;
    freemem?: () => unknown;
    now?: () => Date;
  } = {},
) {
  const readCpus = typeof deps.cpus === 'function' ? deps.cpus : () => os.cpus();
  const readTotal = typeof deps.totalmem === 'function' ? deps.totalmem : () => os.totalmem();
  const readFree = typeof deps.freemem === 'function' ? deps.freemem : () => os.freemem();
  const readNow = typeof deps.now === 'function' ? deps.now : () => new Date();

  let previous: { total: number; idle: number } | null = null;

  function collectedAt(): string {
    try {
      const date = readNow();
      return date instanceof Date && Number.isFinite(date.getTime()) ? date.toISOString() : new Date().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }

  function sample() {
    const timestamp = collectedAt();
    let ramPct: number | null = null;
    let cpuPct: number | null = null;
    try {
      const total = Number(readTotal());
      const free = Number(readFree());
      if (Number.isFinite(total) && total > 0 && Number.isFinite(free)) {
        ramPct = clampPercent((1 - free / total) * 100);
      }
    } catch {
      ramPct = null;
    }
    try {
      const list = readCpus();
      if (Array.isArray(list) && list.length > 0) {
        let total = 0;
        let idle = 0;
        let valid = true;
        for (const cpu of list as Array<{ times?: Record<string, unknown> }>) {
          const times = cpu && cpu.times;
          if (!times || typeof times !== 'object') {
            valid = false;
            break;
          }
          const fields = ['user', 'nice', 'sys', 'idle', 'irq', 'steal'];
          const values: number[] = [];
          for (const field of fields) {
            if (times[field] === undefined) {
              values.push(0);
              continue;
            }
            const numeric = Number(times[field]);
            if (!Number.isFinite(numeric)) {
              valid = false;
              break;
            }
            values.push(numeric);
          }
          if (!valid) break;
          const cpuTotal = values.reduce((sum, value) => sum + value, 0);
          total += cpuTotal;
          idle += values[3];
        }
        if (valid && total > 0) {
          if (previous && total > previous.total) {
            const deltaTotal = total - previous.total;
            const deltaIdle = idle - previous.idle;
            cpuPct = clampPercent((1 - deltaIdle / deltaTotal) * 100);
          }
          previous = { total, idle };
        } else if (!valid) {
          cpuPct = null;
        }
      }
    } catch {
      cpuPct = null;
    }
    const available = ramPct !== null || cpuPct !== null;
    return { cpuPct, ramPct, collectedAt: timestamp, available };
  }

  return { sample };
}

module.exports = { createSystemMetricsProvider };
