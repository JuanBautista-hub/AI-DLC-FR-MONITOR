export interface CommandHistoryEntry {
  readonly sequence: number;
  readonly command: string;
  readonly createdAt: string;
}

export interface TerminalPreferences {
  readonly lastLauncher: string | null;
  readonly updatedAt: string | null;
  readonly history: readonly CommandHistoryEntry[];
}

export const ALLOWED_LAUNCHER_COMMANDS = ['', 'opencode', 'claude', 'kiro-cli'] as const;
export const MAX_HISTORY = 20;

function sanitizeSegment(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function sanitizeProjectKey(value: unknown): string {
  return sanitizeSegment(value, 'default');
}

export function sanitizeSpace(value: unknown): string {
  return sanitizeSegment(value, 'default');
}

export function buildStorageKey(space: unknown, project: unknown): string {
  return `aidlc-viewer:terminal:${sanitizeSpace(space)}:${sanitizeProjectKey(project)}`;
}

export function isAllowedLauncher(value: unknown): value is string {
  return typeof value === 'string' && (ALLOWED_LAUNCHER_COMMANDS as readonly string[]).includes(value);
}

export function emptyPreferences(): TerminalPreferences {
  return { lastLauncher: null, updatedAt: null, history: [] };
}

function validHistoryEntries(value: unknown): CommandHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: CommandHistoryEntry[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const sequence = record['sequence'];
    const command = record['command'];
    const createdAt = record['createdAt'];
    if (typeof sequence !== 'number' || !Number.isFinite(sequence)) continue;
    if (typeof command !== 'string' || command.trim() === '') continue;
    if (typeof createdAt !== 'string') continue;
    entries.push({ sequence, command, createdAt });
  }
  return entries;
}

function normalizeHistory(value: unknown): CommandHistoryEntry[] {
  return validHistoryEntries(value)
    .slice()
    .sort((a, b) => b.sequence - a.sequence)
    .slice(0, MAX_HISTORY);
}

export function parsePreferences(raw: string | null | undefined): TerminalPreferences {
  if (typeof raw !== 'string' || !raw.trim()) return emptyPreferences();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return emptyPreferences();
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return emptyPreferences();
  const record = data as Record<string, unknown>;
  const lastLauncher = isAllowedLauncher(record['lastLauncher']) ? record['lastLauncher'] : null;
  const updatedAt = typeof record['updatedAt'] === 'string' ? record['updatedAt'] : null;
  return { lastLauncher, updatedAt, history: normalizeHistory(record['history']) };
}

export function serializePreferences(preferences: TerminalPreferences): string {
  const source = preferences && typeof preferences === 'object' ? preferences : emptyPreferences();
  const lastLauncher = isAllowedLauncher(source.lastLauncher) ? source.lastLauncher : null;
  const updatedAt = typeof source.updatedAt === 'string' ? source.updatedAt : null;
  const history = normalizeHistory(source.history).map(({ sequence, command, createdAt }) => ({
    sequence,
    command,
    createdAt,
  }));
  return JSON.stringify({ lastLauncher, updatedAt, history });
}

export function setLastLauncher(
  preferences: TerminalPreferences,
  launcher: unknown,
  updatedAt: string = new Date().toISOString(),
): TerminalPreferences {
  const base = preferences && typeof preferences === 'object' ? preferences : emptyPreferences();
  if (!isAllowedLauncher(launcher)) return base;
  return {
    lastLauncher: launcher,
    updatedAt,
    history: normalizeHistory(base.history),
  };
}

export function addHistoryEntry(
  history: readonly CommandHistoryEntry[],
  command: unknown,
  createdAt: string = new Date().toISOString(),
): CommandHistoryEntry[] {
  const list = normalizeHistory(history);
  if (typeof command !== 'string' || command.trim() === '') return list;
  const nextSequence = list.reduce((max, entry) => Math.max(max, entry.sequence), -1) + 1;
  return [{ sequence: nextSequence, command, createdAt }, ...list].slice(0, MAX_HISTORY);
}
