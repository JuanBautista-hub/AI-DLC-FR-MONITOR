import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ApprovalView } from '../models/approval-view.models';
import { ApprovalHistoryComponent } from './approval-history.component';

function decision(
  id: string,
  value: string,
  date = '2026-12-05T10:00:00.000Z',
  intent = '',
): ApprovalView {
  return {
    id,
    stage: 'code-generation',
    title: `Decisión ${id}`,
    documentPath: '',
    decision: value,
    date,
    intent,
    workspace: intent ? 'C:\\proyectos\\visor\\aidlc' : '',
  };
}

describe('ApprovalHistoryComponent', () => {
  let fixture: ComponentFixture<ApprovalHistoryComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApprovalHistoryComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ApprovalHistoryComponent);
  });

  it('muestra el estado de carga', () => {
    fixture.componentRef.setInput('status', 'loading');
    fixture.detectChanges();

    expect(find('approval-history-loading')).not.toBeNull();
  });

  it('muestra un estado vacío claro cuando no hay decisiones', () => {
    fixture.componentRef.setInput('status', 'empty');
    fixture.detectChanges();

    expect(find('approval-history-empty')?.textContent).toContain('No hay decisiones');
  });

  it('muestra el error sin ofrecer reintento', () => {
    fixture.componentRef.setInput('status', 'error');
    fixture.componentRef.setInput('error', 'No se pudo cargar el historial');
    fixture.detectChanges();

    expect(find('approval-history-error')?.textContent).toContain('No se pudo cargar el historial');
    expect(find('approval-history-retry')).toBeNull();
  });

  it('muestra la decisión y la fecha de cada decisión', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('decisions', [
      decision('h1', 'approved'),
      decision('h2', 'rejected', '2026-12-04T09:30:00.000Z'),
    ]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-testid="approval-history-item"]');
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Aprobada');
    expect(items[0].textContent).toContain('05/12/2026');
    expect(items[1].textContent).toContain('Rechazada');
    expect(items[1].textContent).toContain('04/12/2026');
  });

  it('muestra el aviso parcial con el tramo cargado frente al total', () => {
    fixture.componentRef.setInput('status', 'partial');
    fixture.componentRef.setInput('decisions', [decision('h1', 'approved')]);
    fixture.componentRef.setInput('total', 5);
    fixture.detectChanges();

    expect(find('approval-history-partial')?.textContent).toContain('1 de 5');
    expect(fixture.nativeElement.querySelectorAll('[data-testid="approval-history-item"]').length).toBe(1);
  });

  it('ofrece "ver más" cuando queda tramo pendiente', () => {
    fixture.componentRef.setInput('status', 'partial');
    fixture.componentRef.setInput('decisions', [decision('h1', 'approved')]);
    fixture.componentRef.setInput('total', 5);
    fixture.componentRef.setInput('hasMore', true);
    fixture.detectChanges();

    const loadMore = jasmine.createSpy('loadMore');
    fixture.componentInstance.loadMore.subscribe(loadMore);
    find('approval-history-more')?.click();

    expect(loadMore).toHaveBeenCalled();
  });

  it('no ofrece "ver más" cuando el historial está completo', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('decisions', [decision('h1', 'approved')]);
    fixture.componentRef.setInput('total', 1);
    fixture.componentRef.setInput('hasMore', false);
    fixture.detectChanges();

    expect(find('approval-history-more')).toBeNull();
  });

  it('muestra el intent de origen debajo del título de cada decisión', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('decisions', [
      decision('h1', 'approved', '2026-12-05T10:00:00.000Z', '261204-adopcion-aidlc'),
    ]);
    fixture.detectChanges();

    const origin = find('approval-history-intent');
    expect(origin).not.toBeNull();
    expect(origin?.textContent).toContain('261204-adopcion-aidlc');
  });

  it('distingue las filas de trabajos distintos con su intent', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('decisions', [
      decision('h1', 'approved', '2026-12-05T10:00:00.000Z', '261204-adopcion-aidlc'),
      decision('h2', 'rejected', '2026-12-04T09:30:00.000Z', '261205-otro-intent'),
    ]);
    fixture.detectChanges();

    const origins = fixture.nativeElement.querySelectorAll('[data-testid="approval-history-intent"]');
    expect(origins.length).toBe(2);
    expect(origins[0].textContent).toContain('261204-adopcion-aidlc');
    expect(origins[1].textContent).toContain('261205-otro-intent');
  });

  it('no muestra el origen cuando la fila no lo declara', () => {
    fixture.componentRef.setInput('status', 'success');
    fixture.componentRef.setInput('decisions', [decision('h1', 'approved')]);
    fixture.detectChanges();

    expect(find('approval-history-intent')).toBeNull();
  });
});
