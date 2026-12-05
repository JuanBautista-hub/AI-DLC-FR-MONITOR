import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import type { IntentDetail, IntentView, ViewStatus } from '../models/intent-view.models';
import { ViewerStateService } from '../services/viewer-state.service';
import { IntentsViewComponent } from './intents-view.component';

class StateStub {
  readonly intents = signal<readonly IntentView[]>([]);
  readonly selected = signal<IntentDetail | null>(null);
  readonly selectedId = signal<string | null>(null);
  readonly status = signal<ViewStatus>('idle');
  readonly detailStatus = signal<ViewStatus>('idle');
  readonly error = signal<string | null>(null);
  readonly detailError = signal<string | null>(null);
  readonly load = jasmine.createSpy('load');
  readonly refresh = jasmine.createSpy('refresh');
  readonly selections: string[] = [];

  select(id: string): void {
    this.selections.push(id);
    this.selectedId.set(id);
  }

  connectEvents(): void {
    // No-op en la prueba.
  }
}

function intent(id: string, active = false): IntentView {
  return {
    id,
    slug: id,
    title: id,
    status: 'running',
    active,
    current: '',
    scope: '',
    progress: { done: 0, total: 0, percent: 0 },
    available: true,
  };
}

describe('IntentsViewComponent', () => {
  let state: StateStub;
  let fixture: ComponentFixture<IntentsViewComponent>;

  beforeEach(async () => {
    state = new StateStub();
    await TestBed.configureTestingModule({
      imports: [IntentsViewComponent],
      providers: [{ provide: ViewerStateService, useValue: state }],
    }).compileComponents();
    fixture = TestBed.createComponent(IntentsViewComponent);
  });

  it('carga el estado al iniciar', () => {
    fixture.detectChanges();
    expect(state.load).toHaveBeenCalled();
  });

  it('selecciona automáticamente el intent activo', () => {
    state.intents.set([intent('261204-otro'), intent('261204-adopcion-aidlc', true)]);
    fixture.detectChanges();
    expect(state.selections).toEqual(['261204-adopcion-aidlc']);
  });
});
