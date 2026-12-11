import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';

import { AppShellComponent } from './app-shell.component';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';

describe('AppShellComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<AppShellComponent>>;
  const pending = signal<readonly unknown[]>([]);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [provideRouter([]), { provide: ApprovalsStateService, useValue: { pending, load: () => {} } }],
    }).compileComponents();
    fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
  });

  it('renderiza Intents, Aprobaciones y Actividad como enlaces navegables', () => {
    const tabs = fixture.nativeElement.querySelectorAll('[data-testid^="tab-"]');
    expect(tabs.length).toBe(3);

    const intents = fixture.nativeElement.querySelector('[data-testid="tab-intents"]') as HTMLElement;
    expect(intents.textContent).toContain('Intents');
    expect(intents.getAttribute('aria-disabled')).toBeNull();

    expect(fixture.nativeElement.querySelector('[data-testid="tab-pipeline"]')).toBeNull();

    const approvals = fixture.nativeElement.querySelector('[data-testid="tab-approvals"]') as HTMLElement;
    expect(approvals.tagName.toLowerCase()).toBe('a');
    expect(approvals.getAttribute('aria-disabled')).toBeNull();

    const activity = fixture.nativeElement.querySelector('[data-testid="tab-activity"]') as HTMLElement;
    expect(activity.tagName.toLowerCase()).toBe('a');
    expect(activity.getAttribute('aria-disabled')).toBeNull();
  });

  it('incluye el router-outlet para las vistas', () => {
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });

  it('muestra el número de aprobaciones pendientes en el menú', () => {
    pending.set([{}, {}]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="approvals-count"]')?.textContent).toContain('2');
    pending.set([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="approvals-count"]')).toBeNull();
  });
});
