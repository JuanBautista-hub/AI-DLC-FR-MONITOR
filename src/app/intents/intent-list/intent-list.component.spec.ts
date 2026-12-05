import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import type { IntentView, ViewStatus } from '../models/intent-view.models';
import { ViewerStateService } from '../services/viewer-state.service';
import { IntentListComponent } from './intent-list.component';

class StateStub {
  readonly intents = signal<readonly IntentView[]>([]);
  readonly status = signal<ViewStatus>('idle');
  readonly error = signal<string | null>(null);
  readonly selectedId = signal<string | null>(null);
  readonly refresh = jasmine.createSpy('refresh');
  readonly select = jasmine.createSpy('select');
}

function intent(id: string, title: string, available = true, current = ''): IntentView {
  return {
    id,
    slug: id,
    title,
    status: 'running',
    active: false,
    current,
    scope: 'workshop',
    progress: { done: 5, total: 10, percent: 50 },
    available,
  };
}

describe('IntentListComponent', () => {
  let state: StateStub;
  let fixture: ComponentFixture<IntentListComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    state = new StateStub();
    await TestBed.configureTestingModule({
      imports: [IntentListComponent],
      providers: [{ provide: ViewerStateService, useValue: state }],
    }).compileComponents();
    fixture = TestBed.createComponent(IntentListComponent);
  });

  it('muestra el estado de carga', () => {
    state.status.set('loading');
    fixture.detectChanges();
    expect(find('intents-loading')).not.toBeNull();
    expect(find('intents-empty')).toBeNull();
  });

  it('muestra el estado vacío con un mensaje claro', () => {
    state.status.set('empty');
    fixture.detectChanges();
    expect(find('intents-empty')?.textContent).toContain('No hay intents');
    expect(find('intents-loading')).toBeNull();
  });

  it('muestra el error y permite reintentar', () => {
    state.status.set('error');
    state.error.set('No se pudo conectar con la API');
    fixture.detectChanges();

    expect(find('intents-error')?.textContent).toContain('No se pudo conectar con la API');

    const retry = find('intents-retry');
    expect(retry).not.toBeNull();
    retry?.click();
    expect(state.refresh).toHaveBeenCalled();
  });

  it('renderiza cada intent con su estado real y progreso', () => {
    state.status.set('success');
    state.intents.set([intent('261204-adopcion-aidlc', 'Adopcion aidlc', true, 'code-generation')]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-testid="intent-item"]');
    expect(items.length).toBe(1);
    expect(items[0].textContent).toContain('Adopcion aidlc');
    expect(items[0].textContent).toContain('code-generation');
    expect(items[0].textContent).toContain('50%');
  });

  it('selecciona un intent al hacer clic', () => {
    state.status.set('success');
    state.intents.set([intent('261204-adopcion-aidlc', 'Adopcion aidlc')]);
    fixture.detectChanges();

    find('intent-item')?.click();
    expect(state.select).toHaveBeenCalledWith('261204-adopcion-aidlc');
  });

  it('muestra el estado parcial con la marca de no disponible', () => {
    state.status.set('partial');
    state.intents.set([
      intent('261204-adopcion-aidlc', 'Adopcion aidlc'),
      intent('261204-roto', 'Roto', false),
    ]);
    fixture.detectChanges();

    expect(find('intents-partial')).not.toBeNull();
    const items = fixture.nativeElement.querySelectorAll('[data-testid="intent-item"]');
    expect(items.length).toBe(2);
    expect(find('intent-unavailable')?.textContent).toContain('No disponible');
  });

  it('filtra la lista por la búsqueda recortando espacios', () => {
    state.status.set('success');
    state.intents.set([
      intent('261204-adopcion-aidlc', 'Adopcion aidlc'),
      intent('261205-otro', 'Otro intent'),
    ]);
    fixture.detectChanges();

    const search = find('intents-search') as HTMLInputElement;
    search.value = '  adopcion  ';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('[data-testid="intent-item"]');
    expect(items.length).toBe(1);
    expect(items[0].textContent).toContain('Adopcion aidlc');
  });

  it('muestra "sin resultados" cuando la búsqueda no coincide', () => {
    state.status.set('success');
    state.intents.set([intent('261204-adopcion-aidlc', 'Adopcion aidlc')]);
    fixture.detectChanges();

    const search = find('intents-search') as HTMLInputElement;
    search.value = 'zzz';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(find('intents-no-results')).not.toBeNull();
  });
});
