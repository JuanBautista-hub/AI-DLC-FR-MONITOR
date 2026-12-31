import { Injectable, signal } from '@angular/core';
import {
  addHistoryEntry,
  buildStorageKey,
  emptyPreferences,
  isAllowedLauncher,
  parsePreferences,
  serializePreferences,
  setLastLauncher,
  type CommandHistoryEntry,
  type TerminalPreferences,
} from './terminal-preferences.models';

/**
 * Único acceso a localStorage para preferencias de la terminal.
 * Guarda solo último lanzador e historial bajo la clave namespaced y degrada
 * a estado vacío ante almacenamiento no disponible, corrupto o cuota agotada.
 */
@Injectable({ providedIn: 'root' })
export class TerminalPreferencesStore {
  private readonly lastLauncherSignal = signal<string | null>(null);
  private readonly updatedAtSignal = signal<string | null>(null);
  private readonly historySignal = signal<readonly CommandHistoryEntry[]>([]);
  private storageKey = buildStorageKey('default', 'default');

  readonly lastLauncher = this.lastLauncherSignal.asReadonly();
  readonly updatedAt = this.updatedAtSignal.asReadonly();
  readonly history = this.historySignal.asReadonly();

  get key(): string {
    return this.storageKey;
  }

  configure(space: unknown, project: unknown): void {
    this.storageKey = buildStorageKey(space, project);
    this.reload();
  }

  reload(): void {
    const storage = this.storage();
    if (!storage) return;
    let raw: string | null;
    try {
      raw = storage.getItem(this.storageKey);
    } catch {
      return;
    }
    if (raw === null) {
      this.apply(emptyPreferences());
      return;
    }
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      // JSON corrupto: no se borra el último lanzador válido en memoria.
      this.historySignal.set([]);
      return;
    }
    if (!parsedJson || typeof parsedJson !== 'object' || Array.isArray(parsedJson)) {
      this.historySignal.set([]);
      return;
    }
    this.apply(parsePreferences(raw));
  }

  setLastLauncher(launcher: unknown): void {
    if (!isAllowedLauncher(launcher)) return;
    const current = this.current();
    const next = setLastLauncher(current, launcher, new Date().toISOString());
    this.apply(next);
    this.write(next);
  }

  addHistoryCommand(command: unknown): void {
    if (typeof command !== 'string' || command.trim() === '') return;
    const previous = this.current();
    const nextHistory = addHistoryEntry(previous.history, command, new Date().toISOString());
    const next: TerminalPreferences = {
      lastLauncher: previous.lastLauncher,
      updatedAt: previous.updatedAt,
      history: nextHistory,
    };
    this.historySignal.set(next.history);
    if (this.write(next)) return;
    // Cuota agotada: conservar el último lanzador válido con un payload reducido.
    const withoutNewHistory: TerminalPreferences = {
      lastLauncher: next.lastLauncher,
      updatedAt: next.updatedAt,
      history: previous.history,
    };
    if (this.write(withoutNewHistory)) return;
    this.write({ lastLauncher: next.lastLauncher, updatedAt: next.updatedAt, history: [] });
  }

  private current(): TerminalPreferences {
    return {
      lastLauncher: this.lastLauncherSignal(),
      updatedAt: this.updatedAtSignal(),
      history: this.historySignal(),
    };
  }

  private apply(preferences: TerminalPreferences): void {
    this.lastLauncherSignal.set(preferences.lastLauncher);
    this.updatedAtSignal.set(preferences.updatedAt);
    this.historySignal.set(preferences.history);
  }

  private storage(): Storage | null {
    try {
      return globalThis.localStorage ?? null;
    } catch {
      return null;
    }
  }

  private write(preferences: TerminalPreferences): boolean {
    const storage = this.storage();
    if (!storage) return false;
    try {
      storage.setItem(this.storageKey, serializePreferences(preferences));
      return true;
    } catch {
      return false;
    }
  }
}
