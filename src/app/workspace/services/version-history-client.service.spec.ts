import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { VersionHistoryClient } from './version-history-client.service';

describe('VersionHistoryClient', () => {
  let client: VersionHistoryClient;
  let http: HttpTestingController;
  const path = 'aidlc/etapa/nota & otra.md';

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    client = TestBed.inject(VersionHistoryClient);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carga el historial vacío sin cambiar la ruta', () => {
    const history = { meta: { path, intent: '', stage: '', unit: null, branch: null }, branch: null, versions: [] };
    const result = jasmine.createSpy();
    client.history(path).subscribe(result);
    const req = http.expectOne((r) => r.url === '/api/artifact/history' && r.params.get('path') === path);
    expect(req.request.method).toBe('GET');
    req.flush(history);
    expect(result).toHaveBeenCalledOnceWith(history);
  });

  it('entrega el documento histórico completo para el par exacto', () => {
    const revision = 'a'.repeat(40);
    const result = jasmine.createSpy();
    client.content(path, revision).subscribe(result);
    const req = http.expectOne((r) => r.url === '/api/artifact/content' && r.params.get('path') === path);
    expect(req.request.params.get('revision')).toBe(revision);
    req.flush({ content: '# Histórico\n', revision });
    expect(result).toHaveBeenCalledOnceWith({ content: '# Histórico\n', revision });
  });

  for (const status of [400, 404, 500]) {
    it(`propaga ${status} y no solicita el archivo actual`, () => {
      const error = jasmine.createSpy();
      client.content(path, 'a'.repeat(40)).subscribe({ error });
      http
        .expectOne((r) => r.url === '/api/artifact/content')
        .flush({ type: 'about:blank', title: 'Problema', status }, { status, statusText: 'Problema' });
      expect(error.calls.mostRecent().args[0].status).toBe(status);
      http.expectNone((r) => r.url === '/api/file');
    });
  }
});
