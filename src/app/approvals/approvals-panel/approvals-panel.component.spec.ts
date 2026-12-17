import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ApprovalView } from '../models/approval-view.models';
import { ApprovalsPanelComponent } from './approvals-panel.component';

function approval(id: string, documentPath = 'aidlc/plan.md'): ApprovalView {
  return {
    id,
    stage: 'code-generation',
    title: `Aprobación ${id}`,
    documentPath,
    decision: '',
    date: '',
    intent: '261204-adopcion-aidlc',
    workspace: 'C:\\proyectos\\visor\\aidlc',
  };
}

describe('ApprovalsPanelComponent', () => {
  let fixture: ComponentFixture<ApprovalsPanelComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApprovalsPanelComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ApprovalsPanelComponent);
  });

  it('muestra el estado de carga', () => {
    fixture.componentRef.setInput('status', 'loading');
    fixture.detectChanges();

    expect(find('approvals-panel-loading')).not.toBeNull();
  });

  it('muestra un estado vacío claro cuando no hay pendientes', () => {
    fixture.componentRef.setInput('status', 'empty');
    fixture.detectChanges();

    expect(find('approvals-panel-empty')?.textContent).toContain('No hay aprobaciones pendientes');
  });

  it('muestra el error y permite reintentar', () => {
    fixture.componentRef.setInput('status', 'error');
    fixture.componentRef.setInput('error', 'No se pudieron cargar las aprobaciones');
    fixture.detectChanges();

    expect(find('approvals-panel-error')?.textContent).toContain('No se pudieron cargar las aprobaciones');

    const retry = jasmine.createSpy('retry');
    fixture.componentInstance.retry.subscribe(retry);
    find('approvals-panel-retry')?.click();
    expect(retry).toHaveBeenCalled();
  });

  it('muestra título, etapa y documento de cada pendiente', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('approvals', [approval('a1')]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-testid="approvals-panel-item"]');
    expect(items.length).toBe(1);
    expect(find('approvals-panel-title')?.textContent).toContain('Aprobación a1');
    expect(find('approvals-panel-stage')?.textContent).toContain('code-generation');
    expect(find('approvals-panel-intent')?.textContent).toContain('261204-adopcion-aidlc');
    expect(find('approvals-panel-view-document')?.textContent).toContain('plan.md');
  });

  it('muestra todos los documentos y opciones de la aprobación', () => {
    const item = {
      ...approval('a1'),
      choices: ['Approve', 'Request Changes'],
      documents: [
        { name: 'plan.md', label: 'Plan', path: 'aidlc/plan.md', unit: '' },
        { name: 'questions.md', label: 'Preguntas', path: 'aidlc/questions.md', unit: '' },
        { name: 'summary.md', label: 'Resumen', path: 'aidlc/summary.md', unit: '' },
      ],
    } as unknown as ApprovalView;
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('approvals', [item]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="approvals-panel-view-document"]').length).toBe(3);
    expect(fixture.nativeElement.querySelectorAll('[data-testid="approvals-panel-option"]').length).toBe(2);
    const opened: string[] = [];
    fixture.componentInstance.openDocument.subscribe((path: string) => opened.push(path));
    const buttons = fixture.nativeElement.querySelectorAll('[data-testid="approvals-panel-view-document"]');
    (buttons[1] as HTMLButtonElement).click();
    expect(opened).toEqual(['aidlc/questions.md']);
  });

  it('avisa cuando la aprobación no trae documento sin bloquear el resto', () => {
    fixture.componentRef.setInput('status', 'partial');
    fixture.componentRef.setInput('approvals', [approval('a1', ''), approval('a2')]);
    fixture.detectChanges();

    expect(find('approvals-panel-partial')).not.toBeNull();
    expect(find('approvals-panel-no-document')?.textContent).toContain('Documento no disponible');
    expect(fixture.nativeElement.querySelectorAll('[data-testid="approvals-panel-item"]').length).toBe(2);
  });

  it('emite la ruta del documento al pulsar "Ver documento"', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('approvals', [approval('a1', 'aidlc/spaces/default/x/plan.md')]);
    fixture.detectChanges();

    const opened: string[] = [];
    fixture.componentInstance.openDocument.subscribe((path: string) => opened.push(path));
    find('approvals-panel-view-document')?.click();

    expect(opened).toEqual(['aidlc/spaces/default/x/plan.md']);
  });

  it('no ofrece "Ver documento" en una aprobación sin documento', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('approvals', [approval('a1', '')]);
    fixture.detectChanges();

    expect(find('approvals-panel-view-document')).toBeNull();
    expect(find('approvals-panel-no-document')).not.toBeNull();
  });
});
