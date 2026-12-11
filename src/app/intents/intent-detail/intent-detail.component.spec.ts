import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';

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
      providers: [provideRouter([]), { provide: ViewerStateService, useValue: state }],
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

  it('muestra el resumen del intent y remite a Intents sin duplicar sus fases', () => {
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

    expect(fixture.nativeElement.querySelectorAll('[data-testid="phase-item"]').length).toBe(0);
    expect(fixture.nativeElement.querySelectorAll('[data-testid="stage-item"]').length).toBe(0);
    expect(find('intent-detail')?.textContent).toContain('Adopcion aidlc');
    expect(find('detail-progress')?.textContent).toContain('50%');
    expect(find('intent-open-intents')).not.toBeNull();
  });

  it('mantiene el acceso a Intents cuando el intent todavía no tiene etapas', () => {
    state.selected.set(adaptIntentDetail({ dirName: '261204-adopcion-aidlc', stages: {} }));
    state.detailStatus.set('empty');
    fixture.detectChanges();

    expect(find('intent-open-intents')).not.toBeNull();
    expect(find('stage-item')).toBeNull();
  });
});
