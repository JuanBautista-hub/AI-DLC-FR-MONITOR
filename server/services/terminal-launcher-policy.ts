'use strict';
// Política única de allowlist de lanzadores permitidos para /api/agent/start.
// La coincidencia es exacta, sensible a mayúsculas y sin recortar espacios.
export const ALLOWED_LAUNCHERS = ['', 'opencode', 'claude', 'kiro-cli'];

export function normalizeCommand(value: unknown): unknown {
  return value === undefined || value === null ? '' : value;
}

export function validateLauncher(value: unknown): { ok: boolean; command: string } {
  const command = normalizeCommand(value);
  if (typeof command !== 'string' || !ALLOWED_LAUNCHERS.includes(command)) {
    return { ok: false, command: '' };
  }
  return { ok: true, command };
}

module.exports = { ALLOWED_LAUNCHERS, normalizeCommand, validateLauncher };
