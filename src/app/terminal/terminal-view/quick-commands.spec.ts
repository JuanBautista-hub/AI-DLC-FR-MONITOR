import { QUICK_COMMANDS } from './quick-commands';

describe('QUICK_COMMANDS', () => {
  it('tiene identificadores y textos no vacíos sin duplicados', () => {
    const ids = QUICK_COMMANDS.map((command) => command.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const command of QUICK_COMMANDS) {
      expect(command.label.trim()).withContext(command.id).not.toBe('');
      expect(command.text).withContext(command.id).not.toBe('');
    }
  });

  it('expone como primarios los comandos frecuentes de gate, flujo y sesión', () => {
    const primary = QUICK_COMMANDS.filter((command) => command.primary).map((command) => command.id);
    expect(primary).toEqual(['approve', 'request-changes', 'looks-correct', 'continue', 'status', 'resume']);
  });

  it('incluye los verbos públicos de sesión: retomar intent y park', () => {
    const resume = QUICK_COMMANDS.find((command) => command.id === 'resume');
    const park = QUICK_COMMANDS.find((command) => command.id === 'park');
    expect(resume?.text).toBe('/aidlc --resume');
    expect(park?.text).toBe('/aidlc park');
    expect(resume?.group).toBe('session');
    expect(park?.group).toBe('session');
  });

  it('solo Request Changes inserta texto sin Enter', () => {
    const insert = QUICK_COMMANDS.filter((command) => command.mode === 'insert').map((command) => command.id);
    expect(insert).toEqual(['request-changes']);
  });
});
