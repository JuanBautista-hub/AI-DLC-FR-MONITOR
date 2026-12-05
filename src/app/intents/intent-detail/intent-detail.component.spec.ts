import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { adaptIntentDetail, type IntentDetail, type ViewStatus } from '../models/intent-view.models';
import { ViewerStateService } from '../services/viewer-state.service';
import { IntentDetailComponent } from './intent-detail.component';

class StateStub {
  readonly selected = signal<IntentDetail | null>(null);
  readonly detailStatus = signal<ViewStatus>('idle');
  readonly detailError = signal<string | null>(null);
  readonly refresh = jasmine.createSpy('refresh');
}

describe('IntentDetailComponent', () => {
  let state: StateStub;
  let fixture: ComponentFixture<IntentDetailComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    state = new StateStub();
    await TestBed.configureTestingModule({
      imports: [IntentDetailComponent],
      providers: [{ provide: ViewerStateService, useValue: state }],
    }).compileComponents();
    fixture = TestBed.createComponent(IntentDetailComponent);
  });

  it('invita a seleccionar un intent cuando no hay selección', () => {
    fixture.detectChanges();
    expect(find('detail-idle')?.textContent).toContain('Selecciona un intent');
  });

  it('muestra el estado de carga del detalle', () => {
    state.detailStatus.set('loading');
    fixture.detectChanges();
    expect(find('detail-loading')).not.toBeNull();
  });

  it('muestra el error y permite reintentar', () => {
    state.detailStatus.set('error');
    state.detailError.set('No se pudo cargar el intent');
    fixture.detectChanges();

    expect(find('detail-error')?.textContent).toContain('No se pudo cargar el intent');
    find('detail-retry')?.click();
    expect(state.refresh).toHaveBeenCalled();
  });

  it('muestra el progreso por etapa con su estado', () => {
    state.selected.set(
      adaptIntentDetail({
        dirName: '261204-adopcion-aidlc',
        title: 'Adopcion aidlc',
        current: 'code-generation',
        stages: {
          inception: [{ name: 'requirements-analysis', status: 'completed' }],
          construction: [{ name: 'code-generation', status: 'running' }],
        },
        live: { stage: 'code-generation' },
        progress: { done: 1, total: 2 },
      }),
    );
    state.detailStatus.set('success');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('[data-testid="phase-item"]').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('[data-testid="stage-item"]').length).toBe(2);
    expect(find('intent-detail')?.textContent).toContain('Completada');
    expect(find('intent-detail')?.textContent).toContain('En curso');
    expect(find('detail-progress')?.textContent).toContain('50%');
  });

  it('resalta la etapa activa real', () => {
    state.selected.set(
      adaptIntentDetail({
        dirName: '261204-adopcion-aidlc',
        current: 'code-generation',
        stages: { construction: [{ name: 'code-generation', status: 'running' }] },
        live: { stage: 'code-generation' },
      }),
    );
    state.detailStatus.set('success');
    fixture.detectChanges();

    const active = find('stage-active');
    expect(active).not.toBeNull();
    expect(active?.closest('[data-testid="stage-item"]')?.textContent).toContain('code-generation');
  });

  it('muestra un estado vacío explicativo cuando el intent no tiene etapas', () => {
    state.selected.set(adaptIntentDetail({ dirName: '261204-adopcion-aidlc', stages: {} }));
    state.detailStatus.set('empty');
    fixture.detectChanges();

    expect(find('detail-empty')?.textContent).toContain('no tiene etapas');
  });

  it('señala la discrepancia estado/audit', () => {
    state.selected.set(
      adaptIntentDetail({
        dirName: '261204-adopcion-aidlc',
        current: 'code-generation',
        stages: {
          construction: [
            { name: 'domain-design', status: 'running' },
            { name: 'code-generation', status: 'declared' },
          ],
        },
        live: { stage: 'domain-design', mismatch: true },
      }),
    );
    state.detailStatus.set('success');
    fixture.detectChanges();

    expect(find('detail-mismatch')?.textContent).toContain('audit');
  });

  it('señala el estado parcial del detalle', () => {
    state.selected.set(adaptIntentDetail({ stages: { construction: [{ name: 'x', status: 'raro' }] } }));
    state.detailStatus.set('partial');
    fixture.detectChanges();

    expect(find('detail-partial')).not.toBeNull();
    expect(find('intent-detail')?.textContent).toContain('Desconocida');
  });
});
