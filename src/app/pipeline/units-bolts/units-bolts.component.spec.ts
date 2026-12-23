import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { UnitView } from '../../intents/models/intent-view.models';
import { UnitsBoltsComponent } from './units-bolts.component';

function unit(overrides: Partial<UnitView> & { id: string; dir: string }): UnitView {
  return {
    name: overrides.dir,
    kind: 'service',
    complexity: 'M',
    deploy: '',
    responsibilities: '',
    bolt: 'Bolt 1',
    status: 'pending',
    percent: 0,
    stages: [
      { name: 'functional-design', files: 0, done: false, active: false },
      { name: 'code-generation', files: 0, done: false, active: false },
    ],
    currentStage: 'functional-design',
    ...overrides,
  };
}

describe('UnitsBoltsComponent', () => {
  let fixture: ComponentFixture<UnitsBoltsComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UnitsBoltsComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(UnitsBoltsComponent);
  });

  it('muestra un estado vacío cuando el intent no tiene unidades', () => {
    fixture.detectChanges();

    expect(find('units-bolts-board')).not.toBeNull();
    expect(find('units-bolts-empty')?.textContent).toContain('aún no tiene unidades');
  });

  it('agrupa unidades por Bolt y las coloca en su columna de estado', () => {
    fixture.componentRef.setInput('units', [
      unit({
        id: 'U1',
        dir: 'u1-alpha',
        status: 'running',
        percent: 50,
        stages: [
          { name: 'functional-design', files: 2, done: true, active: true },
          { name: 'code-generation', files: 0, done: false, active: false },
        ],
        currentStage: 'functional-design',
      }),
      unit({ id: 'U2', dir: 'u2-beta', bolt: 'Bolt 1', kind: 'ui', complexity: 'L' }),
      unit({ id: 'U3', dir: 'u3-gamma', bolt: 'Bolt 2', status: 'completed', percent: 100 }),
    ]);
    fixture.detectChanges();

    expect(find('units-count')?.textContent).toContain('3 unidades');
    expect(find('bolts-count')?.textContent).toContain('2 bolts');
    const lanes = fixture.nativeElement.querySelectorAll('[data-testid="bolt-lane"]');
    expect(lanes.length).toBe(2);
    expect(lanes[0].textContent).toContain('Bolt 1');
    expect(lanes[0].textContent).toContain('En curso');
    expect(lanes[1].textContent).toContain('Bolt 2');
    expect(lanes[1].textContent).toContain('Completada');

    const cards = fixture.nativeElement.querySelectorAll('[data-testid="unit-card"]');
    expect(cards.length).toBe(3);
    const cardFor = (id: string): HTMLElement =>
      fixture.nativeElement.querySelector(`[data-testid="unit-card"][data-unit="${id}"]`);
    expect(cardFor('U1').textContent).toContain('u1-alpha');
    expect(cardFor('U1').textContent).toContain('1/2 · Functional Design');
    expect(fixture.nativeElement.querySelector('[data-testid="bolt-column-running"]')?.textContent).toContain(
      'u1-alpha',
    );
    expect(fixture.nativeElement.querySelector('[data-testid="bolt-column-completed"]')?.textContent).toContain(
      'u3-gamma',
    );
  });

  it('destaca la unidad en vivo según el audit', () => {
    fixture.componentRef.setInput('units', [
      unit({ id: 'U1', dir: 'u1-alpha', status: 'running', percent: 30 }),
      unit({ id: 'U2', dir: 'u2-beta', status: 'pending' }),
    ]);
    fixture.componentRef.setInput('activeUnit', 'u1-alpha');
    fixture.detectChanges();

    expect(find('unit-live')?.textContent).toContain('En vivo');
    const cardFor = (id: string): HTMLElement =>
      fixture.nativeElement.querySelector(`[data-testid="unit-card"][data-unit="${id}"]`);
    expect(cardFor('U1').classList.contains('unit-card-active')).toBeTrue();
    expect(cardFor('U2').classList.contains('unit-card-active')).toBeFalse();
  });
});
