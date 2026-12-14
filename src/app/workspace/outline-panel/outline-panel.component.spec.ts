import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { Section } from '../models/workspace.models';
import { OutlinePanelComponent } from './outline-panel.component';

describe('OutlinePanelComponent', () => {
  let fixture: ComponentFixture<OutlinePanelComponent>;

  const sections: Section[] = [
    { id: 'uno', title: 'Uno', level: 1, line: 1 },
    { id: 'dos', title: 'Dos', level: 2, line: 3 },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [OutlinePanelComponent] }).compileComponents();
    fixture = TestBed.createComponent(OutlinePanelComponent);
  });

  it('muestra un estado vacío sin secciones', () => {
    fixture.componentRef.setInput('sections', []);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="outline-empty"]')).toBeTruthy();
  });

  it('lista una entrada por encabezado', () => {
    fixture.componentRef.setInput('sections', sections);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(2);
    expect(fixture.nativeElement.querySelector('[data-testid="outline-item-dos"]').textContent).toContain('Dos');
  });

  it('emite jumpTo al pulsar un encabezado', () => {
    fixture.componentRef.setInput('sections', sections);
    fixture.detectChanges();
    let emitted: Section | undefined;
    fixture.componentInstance.jumpTo.subscribe((value) => (emitted = value));
    fixture.nativeElement.querySelector('[data-testid="outline-item-uno"]').click();
    expect(emitted?.id).toBe('uno');
  });

  it('muestra el contador de invariantes con cero y con valor positivo', () => {
    fixture.componentRef.setInput('invariantCount', 0);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="invariant-count"]').textContent).toContain('0');
    fixture.componentRef.setInput('invariantCount', 12);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="invariant-count"]').textContent).toContain('12');
  });

  it('expone filtros con nombre accesible y estado aria-pressed', () => {
    fixture.detectChanges();
    const pending = fixture.nativeElement.querySelector('[data-testid="filter-pending-tasks"]');
    const invariants = fixture.nativeElement.querySelector('[data-testid="filter-invariants"]');
    expect(pending.getAttribute('aria-label')).toContain('Tareas pendientes');
    expect(pending.getAttribute('aria-pressed')).toBe('false');
    expect(invariants.getAttribute('aria-pressed')).toBe('false');
  });

  it('emite cambios independientes al activar cada filtro', () => {
    fixture.detectChanges();
    let pendingToggled = 0;
    let invariantsToggled = 0;
    fixture.componentInstance.togglePendingTasks.subscribe(() => pendingToggled++);
    fixture.componentInstance.toggleInvariants.subscribe(() => invariantsToggled++);
    fixture.nativeElement.querySelector('[data-testid="filter-pending-tasks"]').click();
    fixture.nativeElement.querySelector('[data-testid="filter-invariants"]').click();
    expect(pendingToggled).toBe(1);
    expect(invariantsToggled).toBe(1);
  });

  it('anuncia la cantidad de líneas resaltadas cuando hay coincidencias', () => {
    fixture.componentRef.setInput('filterMatchesCount', 3);
    fixture.componentRef.setInput('filtersActive', true);
    fixture.componentRef.setInput('filterHasMatches', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="filter-results"]').textContent).toContain('3');
    expect(fixture.nativeElement.querySelector('[data-testid="filter-results"]').getAttribute('aria-live')).toBe(
      'polite',
    );
  });

  it('presenta un estado vacío cuando los filtros activos no coinciden', () => {
    fixture.componentRef.setInput('filtersActive', true);
    fixture.componentRef.setInput('filterHasMatches', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="filter-empty"]')).toBeTruthy();
  });
});
