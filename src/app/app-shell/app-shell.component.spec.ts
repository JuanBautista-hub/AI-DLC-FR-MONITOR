import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<AppShellComponent>>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
  });

  it('renderiza las cuatro pestañas con Intents y Pipeline habilitadas', () => {
    const tabs = fixture.nativeElement.querySelectorAll('[data-testid^="tab-"]');
    expect(tabs.length).toBe(4);

    const intents = fixture.nativeElement.querySelector('[data-testid="tab-intents"]') as HTMLElement;
    expect(intents.textContent).toContain('Intents');
    expect(intents.getAttribute('aria-disabled')).toBeNull();

    const pipeline = fixture.nativeElement.querySelector('[data-testid="tab-pipeline"]') as HTMLElement;
    expect(pipeline.getAttribute('aria-disabled')).toBeNull();

    const approvals = fixture.nativeElement.querySelector('[data-testid="tab-approvals"]') as HTMLElement;
    expect(approvals.getAttribute('aria-disabled')).toBe('true');
  });

  it('incluye el router-outlet para las vistas', () => {
    expect(fixture.nativeElement.querySelector('router-outlet')).not.toBeNull();
  });
});
