import { TestBed } from '@angular/core/testing';
import { TerminalPreferencesStore } from './terminal-preferences.store';
import { buildStorageKey } from './terminal-preferences.models';

describe('TerminalPreferencesStore', () => {
  const keysToClean = new Set<string>();
  const projectA = 'C:\\Proyectos\\Alfa';
  const projectB = 'C:\\Proyectos\\Beta';
  const keyA = buildStorageKey('default', projectA);
  const keyB = buildStorageKey('default', projectB);

  function store(): TerminalPreferencesStore {
    const instance = TestBed.inject(TerminalPreferencesStore);
    instance.configure('default', 'pendiente');
    return instance;
  }

  beforeEach(() => {
    keysToClean.add(keyA).add(keyB);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    for (const key of keysToClean) localStorage.removeItem(key);
  });

  it('guarda el último lanzador bajo la clave namespaced y lo relee al configurar', () => {
    const first = TestBed.inject(TerminalPreferencesStore);
    first.configure('default', projectA);
    expect(first.lastLauncher()).toBeNull();
    first.setLastLauncher('opencode');
    expect(first.lastLauncher()).toBe('opencode');
    const raw = localStorage.getItem(keyA);
    expect(raw).not.toBeNull();
    const persisted = JSON.parse(raw!) as { lastLauncher: string; updatedAt: string };
    expect(persisted.lastLauncher).toBe('opencode');
    expect(typeof persisted.updatedAt).toBe('string');

    const second = TestBed.inject(TerminalPreferencesStore);
    second.configure('default', projectA);
    expect(second.lastLauncher()).toBe('opencode');
  });

  it('aísla las preferencias por proyecto y space', () => {
    const instance = store();
    instance.configure('default', projectA);
    instance.setLastLauncher('claude');
    expect(instance.lastLauncher()).toBe('claude');

    instance.configure('default', projectB);
    expect(instance.lastLauncher()).toBeNull();
    instance.setLastLauncher('');
    expect(instance.lastLauncher()).toBe('');

    instance.configure('default', projectA);
    expect(instance.lastLauncher()).toBe('claude');
  });

  it('añade comandos al historial más reciente primero con tope 20 e ignora líneas vacías', () => {
    const instance = store();
    instance.configure('default', projectA);
    for (let index = 1; index <= 21; index += 1) instance.addHistoryCommand(`comando-${index}`);
    instance.addHistoryCommand('   ');
    instance.addHistoryCommand('');
    expect(instance.history().length).toBe(20);
    expect(instance.history()[0].command).toBe('comando-21');
    expect(instance.history()[19].command).toBe('comando-2');
    const persisted = JSON.parse(localStorage.getItem(keyA)!) as {
      history: Array<{ sequence: number; command: string; createdAt: string }>;
    };
    expect(persisted.history.length).toBe(20);
    expect(persisted.history[0].command).toBe('comando-21');
    const storedKeys = Object.keys(persisted);
    expect(storedKeys).toContain('lastLauncher');
    expect(storedKeys).toContain('updatedAt');
    expect(storedKeys).toContain('history');
    expect(JSON.stringify(persisted)).not.toContain('output');
  });

  it('degrada a estado vacío con JSON corrupto sin lanzar y conserva el último lanzador válido en memoria', () => {
    const instance = store();
    instance.configure('default', projectA);
    instance.setLastLauncher('claude');
    instance.addHistoryCommand('ls');
    localStorage.setItem(keyA, '{no-json');
    expect(() => instance.reload()).not.toThrow();
    expect(instance.lastLauncher()).toBe('claude');
    expect(instance.history()).toEqual([]);
  });

  it('con JSON corrupto en la primera carga devuelve estado vacío sin lanzar', () => {
    localStorage.setItem(keyA, '{no-json');
    const fresh = TestBed.inject(TerminalPreferencesStore);
    expect(() => fresh.configure('default', projectA)).not.toThrow();
    expect(fresh.lastLauncher()).toBeNull();
    expect(fresh.history()).toEqual([]);
  });

  it('tolera localStorage no disponible sin bloquear el inicio y conserva el estado en memoria', () => {
    const instance = store();
    spyOn(Storage.prototype, 'getItem').and.callFake(() => {
      throw new Error('SecurityError');
    });
    spyOn(Storage.prototype, 'setItem').and.callFake(() => {
      throw new Error('SecurityError');
    });
    expect(() => instance.configure('default', projectA)).not.toThrow();
    expect(instance.lastLauncher()).toBeNull();
    expect(instance.history()).toEqual([]);
    expect(() => instance.setLastLauncher('kiro-cli')).not.toThrow();
    expect(instance.lastLauncher()).toBe('kiro-cli');
    expect(() => instance.addHistoryCommand('echo hola')).not.toThrow();
    expect(instance.history()[0].command).toBe('echo hola');
  });

  it('ante cuota agotada al escribir historial no borra el último lanzador válido', () => {
    const instance = store();
    instance.configure('default', projectA);
    instance.setLastLauncher('claude');
    const originalStored = localStorage.getItem(keyA)!;
    spyOn(Storage.prototype, 'setItem').and.callFake((key: string, value: string) => {
      if (key === keyA && value.includes('comando-nuevo')) throw new Error('QuotaExceededError');
      return undefined as unknown as void;
    });
    expect(() => instance.addHistoryCommand('comando-nuevo')).not.toThrow();
    expect(instance.lastLauncher()).toBe('claude');
    expect(instance.history()[0].command).toBe('comando-nuevo');
    const stored = JSON.parse(localStorage.getItem(keyA) ?? originalStored) as { lastLauncher: string | null };
    expect(stored.lastLauncher).toBe('claude');
  });

  it('ignora lanzadores no permitidos sin sobrescribir el último válido', () => {
    const instance = store();
    instance.configure('default', projectA);
    instance.setLastLauncher('opencode');
    instance.setLastLauncher('opencode --peligro');
    instance.setLastLauncher('OpenCode');
    expect(instance.lastLauncher()).toBe('opencode');
    const persisted = JSON.parse(localStorage.getItem(keyA)!) as { lastLauncher: string };
    expect(persisted.lastLauncher).toBe('opencode');
  });
});
