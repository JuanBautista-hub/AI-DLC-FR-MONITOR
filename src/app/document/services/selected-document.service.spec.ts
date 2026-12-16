import { TestBed } from '@angular/core/testing';
import { SelectedDocumentService } from './selected-document.service';

describe('SelectedDocumentService', () => {
  let service: SelectedDocumentService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SelectedDocumentService);
  });

  it('inicia sin documento', () => expect(service.path()).toBe(''));
  it('recuerda el documento seleccionado', () => {
    service.select('aidlc/plan.md');
    expect(service.path()).toBe('aidlc/plan.md');
  });
  it('ignora una selección vacía', () => {
    service.select('aidlc/plan.md');
    service.select('  ');
    expect(service.path()).toBe('aidlc/plan.md');
  });
});
