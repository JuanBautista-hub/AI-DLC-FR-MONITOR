import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { ArtifactHistory, calculateDiff } from '../models/artifact-history.models';
import { DiffEngine } from './diff-engine.service';
import { VersionHistoryClient } from './version-history-client.service';

describe('DiffEngine', () => {
  const base = { path: 'aidlc/base.md', version: 'a' };
  const target = { path: 'aidlc/target.md', version: 'b' };
  const history = (path: string, id: string): ArtifactHistory => ({
    meta: { path, intent: '', stage: '', unit: null, branch: null },
    branch: null,
    versions: [{ id, revision: id, commit: id }],
  });
  const histories = new Map([
    [base.path, history(base.path, 'a')],
    [target.path, history(target.path, 'b')],
  ]);
  let client: jasmine.SpyObj<VersionHistoryClient>;
  let engine: DiffEngine;

  beforeEach(() => {
    client = jasmine.createSpyObj<VersionHistoryClient>('VersionHistoryClient', ['content']);
    TestBed.configureTestingModule({ providers: [{ provide: VersionHistoryClient, useValue: client }] });
    engine = TestBed.inject(DiffEngine);
  });

  it('obtiene cada blob con el path y revisión de su propio historial', () => {
    client.content.and.returnValues(of({ content: 'base', revision: 'a' }), of({ content: 'objetivo', revision: 'b' }));
    const next = jasmine.createSpy();
    engine.compare(base, target, histories).subscribe(next);
    expect(client.content.calls.allArgs()).toEqual([
      [base.path, 'a'],
      [target.path, 'b'],
    ]);
    expect(next.calls.mostRecent().args[0].hunks).toEqual([
      { type: 'remove', lines: ['base'] },
      { type: 'add', lines: ['objetivo'] },
    ]);
  });

  it('rechaza versiones de otro path sin recuperar ningún blob', () => {
    const error = jasmine.createSpy();
    engine.compare(base, { ...target, version: 'a' }, histories).subscribe({ error });
    expect(error).toHaveBeenCalled();
    expect(client.content).not.toHaveBeenCalled();
  });

  it('omite lecturas si coinciden ruta y revisión válidas', () => {
    const next = jasmine.createSpy();
    engine.compare(base, base, histories).subscribe(next);
    expect(next.calls.mostRecent().args[0].hunks).toEqual([]);
    expect(client.content).not.toHaveBeenCalled();
  });

  it('no emite un resultado parcial ante un 404 de revisión', () => {
    client.content.and.returnValues(
      of({ content: 'base', revision: 'a' }),
      throwError(() => ({ status: 404 })),
    );
    const next = jasmine.createSpy();
    const error = jasmine.createSpy();
    engine.compare(base, target, histories).subscribe({ next, error });
    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledOnceWith({ status: 404 });
    expect(client.content).toHaveBeenCalledTimes(2);
  });

  it('expone las 1.000 líneas sin truncar y no agrega una línea por el LF final', () => {
    const result = calculateDiff('', 'línea\n'.repeat(1000), 'a', 'b');
    expect(result.totalLines).toBe(1000);
    expect(result.truncated).toBeFalse();
    expect(result.hunks[0].lines.length).toBe(1000);
  });

  it('recorta el último hunk visible y descarta el contexto fuera del límite', () => {
    const common = 'igual\n'.repeat(998);
    const result = calculateDiff(common + 'antes\ncola', common + 'después\ncola', 'a', 'b');
    expect(result.totalLines).toBe(1001);
    expect(result.truncated).toBeTrue();
    expect(result.hunks.map(({ type, lines }) => [type, lines.length])).toEqual([
      ['context', 998],
      ['remove', 1],
      ['add', 1],
    ]);
    const cut = calculateDiff(common + 'cola', common + 'a\nb\nc\ncola', 'a', 'b');
    expect(cut.hunks.at(-1)?.lines).toEqual(['a', 'b']);
    expect(cut.totalLines).toBe(1002);
  });
});
