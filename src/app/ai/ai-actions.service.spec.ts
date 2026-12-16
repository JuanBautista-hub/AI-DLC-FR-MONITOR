import { TestBed } from '@angular/core/testing';
import { AiActionsService, FrameDeltaBuffer, summaryCanRun, validateAiStreamEvent } from './ai-actions.service';
import type { BlockAiIntent } from '../workspace/models/block-actions.models';

describe('AiActionsService', () => {
  let service: AiActionsService;
  const intent: BlockAiIntent = { kind: 'ask', path: 'record.md', blockText: '# Contexto' };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AiActionsService);
  });

  it('retains the block intent for the deferred assistant', () => {
    expect(service.request(intent)).toBeTrue();
    expect(service.pendingIntent()).toEqual(jasmine.objectContaining(intent));
    expect(service.pendingIntent()?.id).toBeTruthy();
    expect(service.pendingIntent()?.status).toBe('idle');
    expect(Object.isFrozen(service.pendingIntent())).toBeTrue();
  });

  it('rejects another pending intent instead of overwriting the active snapshot', () => {
    service.request(intent);
    expect(service.request({ ...intent, blockText: '# Otro bloque' })).toBeFalse();
    expect(service.pendingIntent()?.blockText).toBe('# Contexto');
  });

  it('clears only the matching block snapshot', () => {
    service.request(intent);
    service.clear({ ...intent, blockText: '# Distinto' });
    expect(service.pendingIntent()).toEqual(jasmine.objectContaining(intent));
    service.clear(service.pendingIntent()!);
    expect(service.pendingIntent()).toBeNull();
  });

  it('rechaza visiblemente acciones durante una petición general activa', () => {
    service.active.set(true);
    expect(service.request(intent)).toBeFalse();
    expect(service.notice()).toContain('activa');
    expect(service.pendingIntent()).toBeNull();
  });

  it('precarga consultas rápidas sin iniciar transporte y limpia solo su identificador', () => {
    expect(service.requestQuickQuery('Explica')).toBeTrue();
    const first = service.pendingIntent()!;
    service.clear(first);
    service.requestQuickQuery('Otra');
    service.clear(first);
    expect(service.pendingIntent()?.quickPrompt).toBe('Otra');
    expect(service.pendingIntent()?.id).not.toBe(first.id);
    expect(service.active()).toBeFalse();
  });

  it('waits for both authorization and provider configuration before a summary', () => {
    expect(summaryCanRun({ ...intent, kind: 'summarize' }, true, false, 'token', 'provider', 'model')).toBeFalse();
    expect(summaryCanRun({ ...intent, kind: 'summarize' }, false, true, 'token', 'provider', 'model')).toBeFalse();
    expect(summaryCanRun({ ...intent, kind: 'summarize' }, true, true, 'token', 'provider', 'model')).toBeTrue();
    expect(summaryCanRun(intent, true, true, 'token', 'provider', 'model')).toBeFalse();
  });

  it('validates the ordered SSE protocol and rejects unknown or malformed events', () => {
    const start = validateAiStreamEvent({ type: 'start', provider: 'local', model: 'm', files: [] }, false);
    expect(start.started).toBeTrue();
    expect(validateAiStreamEvent({ type: 'delta', text: 'hola' }, start.started).event.type).toBe('delta');
    const retry = { type: 'retry', attempt: 1, waitMs: 1000, status: 429, text: 'Reintentando' };
    expect(validateAiStreamEvent(retry, start.started).event.type).toBe('retry');
    expect(() => validateAiStreamEvent(retry, false)).toThrow();
    expect(() => validateAiStreamEvent({ ...retry, waitMs: -1 }, true)).toThrow();
    expect(validateAiStreamEvent({ type: 'done' }, start.started).event.type).toBe('done');
    expect(validateAiStreamEvent({ type: 'aborted' }, start.started).event.type).toBe('aborted');
    expect(validateAiStreamEvent({ type: 'error', error: 'fallo' }, start.started).event.type).toBe('error');
    expect(() => validateAiStreamEvent({ type: 'delta', text: 'x' }, false)).toThrow();
    expect(() => validateAiStreamEvent({ type: 'done' }, false)).toThrow();
    expect(() => validateAiStreamEvent({ type: 'other' }, true)).toThrow();
    expect(() => validateAiStreamEvent({ type: 'start', provider: '', model: 1, files: null }, false)).toThrow();
  });

  it('publishes 500 incoming lines at most once per animation frame and flushes the final batch', () => {
    const scheduled: Array<() => void> = [];
    const published: string[] = [];
    const buffer = new FrameDeltaBuffer(
      (text) => published.push(text),
      (callback) => {
        scheduled.push(() => callback(0));
        return scheduled.length;
      },
      () => {},
    );
    for (let line = 0; line < 500; line++) buffer.enqueue(`línea ${line}\n`);
    expect(scheduled.length).toBe(1);
    scheduled[0]();
    expect(published.length).toBe(1);
    expect(published[0].split('\n').filter(Boolean).length).toBe(500);
    buffer.enqueue('última');
    buffer.flush();
    expect(published).toHaveSize(2);
    expect(published[1]).toBe('última');
  });
});
