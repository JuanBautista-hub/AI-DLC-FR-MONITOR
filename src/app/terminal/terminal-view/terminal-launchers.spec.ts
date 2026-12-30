import { TERMINAL_LAUNCHERS } from './terminal-launchers';

describe('TERMINAL_LAUNCHERS', () => {
  it('define opencode, claude, kiro-cli y la terminal sola', () => {
    expect(TERMINAL_LAUNCHERS.map((launcher) => [launcher.id, launcher.label, launcher.command])).toEqual([
      ['opencode', 'opencode', 'opencode'],
      ['claude', 'claude', 'claude'],
      ['kiro-cli', 'kiro-cli', 'kiro-cli'],
      ['other', 'Otro (solo terminal)', ''],
    ]);
  });

  it('tiene identificadores únicos y un título por opción', () => {
    const ids = TERMINAL_LAUNCHERS.map((launcher) => launcher.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const launcher of TERMINAL_LAUNCHERS) {
      expect(launcher.title.trim()).withContext(launcher.id).not.toBe('');
    }
  });
});
