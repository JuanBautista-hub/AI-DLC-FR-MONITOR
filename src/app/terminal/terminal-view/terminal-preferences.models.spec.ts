import {
  ALLOWED_LAUNCHER_COMMANDS,
  MAX_HISTORY,
  addHistoryEntry,
  buildStorageKey,
  emptyPreferences,
  isAllowedLauncher,
  parsePreferences,
  sanitizeProjectKey,
  sanitizeSpace,
  serializePreferences,
  setLastLauncher,
  type CommandHistoryEntry,
} from './terminal-preferences.models';

describe('terminal-preferences.models', () => {
  it('construye la clave namespaced por space y proyecto saneado', () => {
    expect(buildStorageKey('default', 'C:\\Proyectos\\Mi Visor')).toBe(
      'aidlc-viewer:terminal:default:C-Proyectos-Mi-Visor',
    );
    expect(buildStorageKey(undefined, null)).toBe('aidlc-viewer:terminal:default:default');
    expect(buildStorageKey('', '')).toBe('aidlc-viewer:terminal:default:default');
    expect(buildStorageKey('otro space', '--a//b--')).toBe('aidlc-viewer:terminal:otro-space:a-b');
  });

  it('sanea projectKey y space colapsando guiones y usando default cuando queda vacío', () => {
    expect(sanitizeProjectKey('C:\\Users\\dios_\\OneDrive\\Proyecto 1')).toBe('C-Users-dios_-OneDrive-Proyecto-1');
    expect(sanitizeProjectKey('///')).toBe('default');
    expect(sanitizeProjectKey(123)).toBe('default');
    expect(sanitizeSpace('default')).toBe('default');
    expect(sanitizeSpace('  my space  ')).toBe('my-space');
    expect(sanitizeSpace(null)).toBe('default');
  });

  it('parsea JSON corrupto, vacío o con forma inválida como estado vacío', () => {
    for (const raw of [null, undefined, '', '   ', '{no-json', '[]', '"texto"', '42']) {
      expect(parsePreferences(raw as string | null | undefined)).toEqual(emptyPreferences());
    }
  });

  it('descarta lanzadores e historial inválidos y ordena más reciente primero con tope 20', () => {
    const history = Array.from({ length: 25 }, (_, index) => ({
      sequence: index,
      command: `cmd-${index}`,
      createdAt: '2026-01-01T00:00:00Z',
    }));
    const parsed = parsePreferences(
      JSON.stringify({
        lastLauncher: 'rm -rf',
        updatedAt: '2026-01-01T00:00:00Z',
        history: [
          ...history,
          { sequence: 30, command: '   ', createdAt: '2026-01-01T00:00:00Z' },
          { sequence: 'x', command: 'invalido', createdAt: '2026-01-01T00:00:00Z' },
          'no-es-objeto',
        ],
      }),
    );
    expect(parsed.lastLauncher).toBeNull();
    expect(parsed.history.length).toBe(MAX_HISTORY);
    expect(parsed.history[0].command).toBe('cmd-24');
    expect(parsed.history[19].command).toBe('cmd-5');
  });

  it('acepta la cadena vacía como lanzador válido distinguible de null', () => {
    expect(isAllowedLauncher('')).toBeTrue();
    expect(isAllowedLauncher('opencode')).toBeTrue();
    expect(isAllowedLauncher('OpenCode')).toBeFalse();
    expect(isAllowedLauncher(null)).toBeFalse();
    const parsed = parsePreferences(JSON.stringify({ lastLauncher: '', updatedAt: null, history: [] }));
    expect(parsed.lastLauncher).toBe('');
    expect(parsePreferences(JSON.stringify({ lastLauncher: null })).lastLauncher).toBeNull();
    expect(ALLOWED_LAUNCHER_COMMANDS).toEqual(['', 'opencode', 'claude', 'kiro-cli']);
  });

  it('añade comandos al historial más reciente primero con tope 20 y descarta líneas vacías', () => {
    let history: CommandHistoryEntry[] = [];
    for (let index = 1; index <= 20; index += 1) {
      history = addHistoryEntry(history, `comando-${index}`, `2026-01-01T00:00:${String(index).padStart(2, '0')}Z`);
    }
    history = addHistoryEntry(history, 'comando-21', '2026-01-01T01:00:00Z');
    expect(history.length).toBe(20);
    expect(history[0]).toEqual({ sequence: 20, command: 'comando-21', createdAt: '2026-01-01T01:00:00Z' });
    expect(history[19].command).toBe('comando-2');
    expect(addHistoryEntry(history, '   ', '2026-01-01T02:00:00Z')).toEqual(history);
    expect(addHistoryEntry(history, '', '2026-01-01T02:00:00Z')).toEqual(history);
    const untrimmed = addHistoryEntry(history, '  echo hola  ', '2026-01-01T02:00:00Z');
    expect(untrimmed[0].command).toBe('  echo hola  ');
    expect(untrimmed.length).toBe(20);
  });

  it('setLastLauncher solo guarda lanzadores permitidos y conserva el historial', () => {
    const base = addHistoryEntry([], 'ls', '2026-01-01T00:00:00Z');
    const withLauncher = setLastLauncher({ ...emptyPreferences(), history: base }, 'claude', '2026-01-02T00:00:00Z');
    expect(withLauncher.lastLauncher).toBe('claude');
    expect(withLauncher.updatedAt).toBe('2026-01-02T00:00:00Z');
    expect(withLauncher.history).toEqual(base);
    const withShell = setLastLauncher(withLauncher, '', '2026-01-03T00:00:00Z');
    expect(withShell.lastLauncher).toBe('');
    const rejected = setLastLauncher(withLauncher, 'claude; algo', '2026-01-03T00:00:00Z');
    expect(rejected.lastLauncher).toBe('claude');
    expect(rejected.updatedAt).toBe('2026-01-02T00:00:00Z');
  });

  it('serializa solo lastLauncher, updatedAt e historial sin salida, archivos ni secretos', () => {
    const preferences = {
      ...setLastLauncher(emptyPreferences(), 'opencode', '2026-01-01T00:00:00Z'),
      history: addHistoryEntry([], 'echo hola', '2026-01-01T00:00:00Z'),
      output: 'salida-secreta',
      files: ['archivo.md'],
      secret: 'token-123',
    } as unknown as ReturnType<typeof emptyPreferences>;
    const serialized = serializePreferences(preferences);
    expect(serialized).not.toContain('salida-secreta');
    expect(serialized).not.toContain('archivo.md');
    expect(serialized).not.toContain('token-123');
    const parsed = JSON.parse(serialized) as Record<string, unknown>;
    expect(Object.keys(parsed).sort()).toEqual(['history', 'lastLauncher', 'updatedAt']);
    expect(parsePreferences(serialized).history[0].command).toBe('echo hola');
  });
});
