import { TestBed } from '@angular/core/testing';

import { ArtifactDraftService } from './artifact-draft.service';

describe('ArtifactDraftService', () => {
  let service: ArtifactDraftService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ArtifactDraftService);
  });

  it('inicializa un borrador vacío al no existir para la ruta', () => {
    expect(service.getDraft('a.md')).toBeNull();
  });

  it('aísla los borradores por ruta', () => {
    service.setDraft('a.md', 'A', 10);
    service.setDraft('b.md', 'B', 20);
    expect(service.getDraft('a.md')?.content).toBe('A');
    expect(service.getDraft('b.md')?.content).toBe('B');
  });

  it('actualiza contenido sin reemplazar la versión base', () => {
    service.setDraft('a.md', 'uno', 15);
    service.setDraft('a.md', 'dos', 15);
    expect(service.getDraft('a.md')).toEqual({ path: 'a.md', content: 'dos', baseMtime: 15, error: null });
  });

  it('rechaza rutas o versiones inválidas', () => {
    expect(() => service.setDraft('', 'texto', 1)).toThrowError();
    expect(() => service.setDraft('a.md', 'texto', -1)).toThrowError();
  });

  it('asocia el error sin perder contenido ni versión', () => {
    service.setDraft('a.md', 'borrador', 12);
    service.setDraftError('a.md', 'No autorizado');
    expect(service.getDraft('a.md')).toEqual({
      path: 'a.md',
      content: 'borrador',
      baseMtime: 12,
      error: 'No autorizado',
    });
  });

  it('limpia solo la ruta solicitada', () => {
    service.setDraft('a.md', 'A', 1);
    service.setDraft('b.md', 'B', 2);
    service.clearDraft('a.md');
    expect(service.getDraft('a.md')).toBeNull();
    expect(service.getDraft('b.md')?.content).toBe('B');
  });

  it('una instancia nueva no restaura borradores anteriores', () => {
    service.setDraft('a.md', 'temporal', 1);
    const nextSession = new ArtifactDraftService();
    expect(nextSession.getDraft('a.md')).toBeNull();
  });
});
