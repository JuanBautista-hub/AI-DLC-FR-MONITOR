import { Injectable, signal } from '@angular/core';
import type { BlockAiIntent } from '../workspace/models/block-actions.models';
import type { AiAction } from './ai-action.models';

export type AiSource = { path: string; origin: 'manual' | 'automatic' };

export type AiStreamEvent =
  | {
      type: 'start';
      provider: string;
      model: string;
      files: unknown[];
      sources?: AiSource[];
      noProjectSources?: boolean;
    }
  | { type: 'delta'; text: string }
  | { type: 'retry'; attempt: number; waitMs: number; text: string; status?: number }
  | { type: 'done' }
  | { type: 'notice'; text: string }
  | { type: 'usage'; usage: object }
  | { type: 'aborted' }
  | { type: 'error'; error: string };

export function validateAiStreamEvent(value: unknown, started: boolean): { event: AiStreamEvent; started: boolean } {
  if (!value || typeof value !== 'object' || !('type' in value)) throw new Error('Evento SSE inválido.');
  const event = value as Record<string, unknown>;
  if (
    event['type'] === 'start' &&
    !started &&
    typeof event['provider'] === 'string' &&
    typeof event['model'] === 'string' &&
    Array.isArray(event['files']) &&
    (event['sources'] === undefined ||
      (Array.isArray(event['sources']) &&
        event['sources'].every(
          (source) => source && typeof source.path === 'string' && ['manual', 'automatic'].includes(source.origin),
        ))) &&
    (event['noProjectSources'] === undefined || typeof event['noProjectSources'] === 'boolean')
  ) {
    return { event: value as AiStreamEvent, started: true };
  }
  if (event['type'] === 'delta' && started && typeof event['text'] === 'string')
    return { event: value as AiStreamEvent, started };
  if (
    event['type'] === 'retry' &&
    started &&
    Number.isInteger(event['attempt']) &&
    typeof event['attempt'] === 'number' &&
    event['attempt'] > 0 &&
    typeof event['waitMs'] === 'number' &&
    Number.isFinite(event['waitMs']) &&
    event['waitMs'] >= 0 &&
    typeof event['text'] === 'string' &&
    (event['status'] === undefined || (typeof event['status'] === 'number' && Number.isInteger(event['status'])))
  )
    return { event: value as AiStreamEvent, started };
  if (event['type'] === 'done' && started) return { event: value as AiStreamEvent, started };
  if (
    started &&
    ((event['type'] === 'notice' && typeof event['text'] === 'string') ||
      (event['type'] === 'usage' && event['usage'] && typeof event['usage'] === 'object'))
  )
    return { event: value as AiStreamEvent, started };
  if (event['type'] === 'aborted' && started) return { event: value as AiStreamEvent, started };
  if (event['type'] === 'error' && started && typeof event['error'] === 'string' && event['error'])
    return { event: value as AiStreamEvent, started };
  throw new Error(`Evento SSE inválido o fuera de secuencia: ${String(event['type'])}.`);
}

export function summaryCanRun(
  intent: BlockAiIntent | null,
  configLoaded: boolean,
  tokenLoaded: boolean,
  token: string,
  provider: string,
  model: string,
): boolean {
  return intent?.kind === 'summarize' && configLoaded && tokenLoaded && !!token && !!provider && !!model;
}

export class FrameDeltaBuffer {
  private queued = '';
  private frameId: number | null = null;

  constructor(
    private readonly publish: (text: string) => void,
    private readonly requestFrame = requestAnimationFrame,
    private readonly cancelFrame = cancelAnimationFrame,
  ) {}

  enqueue(text: string): void {
    this.queued += text;
    if (this.frameId === null) this.frameId = this.requestFrame(() => this.flush());
  }

  flush(): void {
    if (this.frameId !== null) this.cancelFrame(this.frameId);
    this.frameId = null;
    if (!this.queued) return;
    const text = this.queued;
    this.queued = '';
    this.publish(text);
  }

  clear(): void {
    if (this.frameId !== null) this.cancelFrame(this.frameId);
    this.frameId = null;
    this.queued = '';
  }
}

@Injectable({ providedIn: 'root' })
export class AiActionsService {
  readonly pendingIntent = signal<AiAction | null>(null);
  readonly active = signal(false);
  readonly notice = signal('');
  trigger: HTMLElement | null = null;

  request(intent: BlockAiIntent & { quickPrompt?: string }, trigger?: HTMLElement | null): boolean {
    if (this.active() || this.pendingIntent()?.status === 'idle') {
      this.notice.set('Espera: hay una solicitud activa o una consulta pendiente en el asistente.');
      return false;
    }
    this.notice.set('');
    this.trigger = trigger ?? (typeof document !== 'undefined' ? (document.activeElement as HTMLElement) : null);
    this.pendingIntent.set(Object.freeze({ ...intent, id: crypto.randomUUID(), status: 'idle' }));
    return true;
  }

  requestQuickQuery(prompt: string, trigger?: HTMLElement | null): boolean {
    if (!prompt.trim()) {
      this.notice.set('Escribe una consulta para abrir el asistente.');
      return false;
    }
    return this.request({ kind: 'ask', path: '', blockText: '', quickPrompt: prompt }, trigger);
  }

  update(id: string, status: AiAction['status']): void {
    const current = this.pendingIntent();
    if (current?.id === id) this.pendingIntent.set(Object.freeze({ ...current, status }));
  }

  clear(intent: BlockAiIntent & { id?: string }): void {
    const current = this.pendingIntent();
    if (current?.id === intent.id) this.pendingIntent.set(null);
  }
}
