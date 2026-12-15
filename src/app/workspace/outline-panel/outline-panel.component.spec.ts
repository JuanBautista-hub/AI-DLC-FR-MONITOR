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

  describe('jerarquía visual del índice', () => {
    const nested: Section[] = [
      { id: 'a', title: 'A', level: 1, line: 1 },
      { id: 'b', title: 'B', level: 2, line: 2 },
      { id: 'c', title: 'C', level: 3, line: 3 },
    ];

    it('no lleva la clase outline, que Tailwind v4 convierte en contorno', () => {
      fixture.detectChanges();
      const nav: HTMLElement = fixture.nativeElement.querySelector('nav');
      expect(nav.classList.contains('outline')).toBeFalse();
      expect(nav.classList.contains('workspace-outline')).toBeTrue();
    });

    it('muestra el encabezado visible «Índice»', () => {
      fixture.componentRef.setInput('sections', nested);
      fixture.detectChanges();
      const heading: HTMLElement = fixture.nativeElement.querySelector('[data-testid="outline-heading"]');
      expect(heading.textContent?.trim()).toBe('Índice');
      expect(heading.classList.contains('uppercase')).toBeTrue();
    });

    it('diferencia niveles por peso, color y sangría', () => {
      fixture.componentRef.setInput('sections', nested);
      fixture.detectChanges();
      const h1: HTMLElement = fixture.nativeElement.querySelector('[data-testid="outline-item-a"]');
      const h2: HTMLElement = fixture.nativeElement.querySelector('[data-testid="outline-item-b"]');
      const h3: HTMLElement = fixture.nativeElement.querySelector('[data-testid="outline-item-c"]');
      expect(h1.classList.contains('font-semibold')).toBeTrue();
      expect(h2.classList.contains('font-semibold')).toBeFalse();
      expect(h2.classList.contains('text-dim')).toBeFalse();
      expect(h3.classList.contains('text-dim')).toBeTrue();
      const pad = (el: HTMLElement) => (el.closest('li') as HTMLElement).style.paddingLeft;
      expect(pad(h1)).toBe('0px');
      expect(pad(h2)).toBe('12px');
      expect(pad(h3)).toBe('24px');
    });

    it('marca la entrada activa recibida por entrada con aria-current y estilos de marca', () => {
      fixture.componentRef.setInput('sections', nested);
      fixture.componentRef.setInput('activeSectionId', 'b');
      fixture.detectChanges();
      const active: HTMLElement = fixture.nativeElement.querySelector('[data-testid="outline-item-b"]');
      const other: HTMLElement = fixture.nativeElement.querySelector('[data-testid="outline-item-a"]');
      expect(active.getAttribute('aria-current')).toBe('true');
      expect(active.classList.contains('bg-brand-soft')).toBeTrue();
      expect(active.classList.contains('text-brand')).toBeTrue();
      expect(other.hasAttribute('aria-current')).toBeFalse();
    });

    it('marca como activa la última entrada a la que se saltó', () => {
      fixture.componentRef.setInput('sections', nested);
      fixture.detectChanges();
      fixture.nativeElement.querySelector('[data-testid="outline-item-c"]').click();
      fixture.detectChanges();
      const active: HTMLElement = fixture.nativeElement.querySelector('[data-testid="outline-item-c"]');
      expect(active.getAttribute('aria-current')).toBe('true');
      expect(active.classList.contains('bg-brand-soft')).toBeTrue();
    });

    it('los filtros rápidos usan el mismo chip con contador', () => {
      fixture.componentRef.setInput('invariantCount', 4);
      fixture.componentRef.setInput('pendingTasksCount', 2);
      fixture.detectChanges();
      const pending: HTMLElement = fixture.nativeElement.querySelector('[data-testid="filter-pending-tasks"]');
      const inv: HTMLElement = fixture.nativeElement.querySelector('[data-testid="filter-invariants"]');
      expect(pending.classList.contains('rounded-lg')).toBeTrue();
      expect(inv.classList.contains('rounded-lg')).toBeTrue();
      expect(inv.textContent).toContain('4');
    });
  });

  it('presenta un estado vacío cuando los filtros activos no coinciden', () => {
    fixture.componentRef.setInput('filtersActive', true);
    fixture.componentRef.setInput('filterHasMatches', false);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="filter-empty"]')).toBeTruthy();
  });
});
