export type RunnerKind = 'scope' | 'compose';

export interface LaunchRunner {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly kind: RunnerKind;
}

export interface RawRunner {
  readonly id?: unknown;
  readonly label?: unknown;
  readonly description?: unknown;
  readonly kind?: unknown;
}

export interface RawRunners {
  readonly runners?: ReadonlyArray<RawRunner | null> | null;
}

export interface LaunchResponse {
  readonly ok: boolean;
  readonly command: string;
  readonly sent: boolean;
  readonly runner: LaunchRunner;
}

export interface TerminalInfo {
  readonly available: boolean;
  readonly running: boolean;
  readonly cwd: string;
  readonly ptyError: string;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function adaptRunners(raw: RawRunners | null | undefined): LaunchRunner[] {
  const list = Array.isArray(raw?.runners) ? raw.runners : [];
  const runners: LaunchRunner[] = [];
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const id = text(item.id).trim();
    if (!id) continue;
    const kind = item.kind === 'compose' ? 'compose' : 'scope';
    runners.push({
      id,
      label: text(item.label) || id,
      description: text(item.description),
      kind,
    });
  }
  return runners;
}

export function adaptTerminalInfo(raw: unknown): TerminalInfo {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    available: source['available'] !== false,
    running: source['running'] === true,
    cwd: text(source['cwd']),
    ptyError: text(source['ptyError']),
  };
}
