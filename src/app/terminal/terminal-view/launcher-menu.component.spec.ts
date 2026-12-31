import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LauncherMenuComponent } from './launcher-menu.component';
import { TERMINAL_COPY } from './terminal-api.models';

describe('LauncherMenuComponent', () => {
  let fixture: ComponentFixture<LauncherMenuComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [LauncherMenuComponent] }).compileComponents();
    fixture = TestBed.createComponent(LauncherMenuComponent);
    page = fixture.nativeElement;
  });

  afterEach(() => fixture.destroy());

  async function render(inputs: Record<string, unknown> = {}): Promise<void> {
    fixture.componentRef.setInput('open', true);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
  }

  function items(): HTMLButtonElement[] {
    return Array.from(page.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
  }

  it('muestra solo lanzadores permitidos con roles ARIA y marca el último con check y (Último)', async () => {
    await render({
      lastLauncher: 'claude',
      launchers: [
        { id: 'opencode', label: 'opencode', icon: 'fa-code', command: 'opencode', title: 'opencode' },
        { id: 'claude', label: 'claude', icon: 'fa-robot', command: 'claude', title: 'claude' },
        { id: 'kiro-cli', label: 'kiro-cli', icon: 'fa-bolt', command: 'kiro-cli', title: 'kiro-cli' },
        { id: 'other', label: 'Otro (solo terminal)', icon: 'fa-terminal', command: '', title: 'shell' },
        { id: 'malo', label: 'malo', icon: 'fa-ban', command: 'rm -rf', title: 'malo' },
      ],
    });
    const menu = page.querySelector('[role="menu"]')!;
    expect(menu).not.toBeNull();
    expect(menu.getAttribute('aria-label')).toBe(TERMINAL_COPY.menuLabel);
    const launcherItems = items().filter((item) => item.dataset['command'] !== undefined);
    expect(launcherItems.map((item) => item.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'opencode',
      'claude (Último)',
      'kiro-cli',
      'Otro (solo terminal)',
    ]);
    expect(launcherItems[1].querySelector('.fa-check')).not.toBeNull();
    expect(launcherItems[1].querySelector('[aria-label]')?.getAttribute('aria-label')).toBe(
      TERMINAL_COPY.lastAriaPrefix + 'claude',
    );
    expect(launcherItems[0].getAttribute('aria-label')).toBe(TERMINAL_COPY.launcherStartPrefix + 'opencode');
    expect(page.textContent).not.toContain('malo');
    expect(page.textContent).not.toContain(TERMINAL_COPY.chooseLauncher);
  });

  it('con sesión activa marca los lanzadores aria-disabled con tooltip, sin disabled nativo, e ignora clic y teclado', async () => {
    await render({ sessionActive: true });
    const start = jasmine.createSpy('start');
    const close = jasmine.createSpy('close');
    fixture.componentInstance.start.subscribe(start);
    fixture.componentInstance.close.subscribe(close);
    const launcher = items().find((item) => item.dataset['command'] === 'opencode')!;
    expect(launcher.getAttribute('aria-disabled')).toBe('true');
    expect(launcher.disabled).toBeFalse();
    expect(launcher.getAttribute('title')).toBe(TERMINAL_COPY.launcherDisabledTooltip);
    launcher.click();
    const keyEvent = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    launcher.dispatchEvent(keyEvent);
    expect(keyEvent.defaultPrevented).toBeTrue();
    launcher.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    launcher.click();
    expect(start).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });

  it('activar un lanzador permitido emite start con su comando y cierra', async () => {
    await render();
    const start = jasmine.createSpy('start');
    const close = jasmine.createSpy('close');
    fixture.componentInstance.start.subscribe(start);
    fixture.componentInstance.close.subscribe(close);
    items()
      .find((item) => item.dataset['command'] === 'kiro-cli')!
      .click();
    expect(start).toHaveBeenCalledWith('kiro-cli');
    expect(close).toHaveBeenCalledTimes(1);

    items()
      .find((item) => item.dataset['command'] === '')!
      .click();
    expect(start).toHaveBeenCalledWith('');
  });

  it('muestra el historial más reciente primero, carga y vacío con role=status', async () => {
    const history = [
      { sequence: 2, command: 'echo nuevo', createdAt: '2026-01-02T00:00:00Z' },
      { sequence: 1, command: 'ls', createdAt: '2026-01-01T00:00:00Z' },
    ];
    await render({ history });
    expect(page.querySelector('[data-testid="launcher-history-heading"]')?.textContent).toContain(
      TERMINAL_COPY.historyHeading,
    );
    const entries = page.querySelectorAll<HTMLButtonElement>('[data-testid="launcher-history-entry"]');
    expect(Array.from(entries, (entry) => entry.textContent?.trim())).toEqual(['echo nuevo', 'ls']);
    expect(entries[0].getAttribute('aria-label')).toBe(TERMINAL_COPY.historyInsertPrefix + 'echo nuevo');
    entries[0].click();
    expect(page.querySelector('[data-testid="launcher-history-empty"]')).toBeNull();

    fixture.componentRef.setInput('history', []);
    fixture.componentRef.setInput('historyLoading', false);
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="launcher-history-empty"]')?.textContent).toContain(
      TERMINAL_COPY.historyEmpty,
    );

    fixture.componentRef.setInput('historyLoading', true);
    fixture.detectChanges();
    const loading = page.querySelector('[data-testid="launcher-history-loading"]')!;
    expect(loading.getAttribute('role')).toBe('status');
    expect(loading.textContent).toContain(TERMINAL_COPY.historyLoading);
    expect(page.querySelector('[data-testid="launcher-history-empty"]')).toBeNull();
  });

  it('activar una entrada del historial emite historySelect sin enviar y cierra', async () => {
    await render({ history: ['echo hola'] });
    const selected = jasmine.createSpy('selected');
    const close = jasmine.createSpy('close');
    const start = jasmine.createSpy('start');
    fixture.componentInstance.historySelect.subscribe(selected);
    fixture.componentInstance.close.subscribe(close);
    fixture.componentInstance.start.subscribe(start);
    page.querySelector<HTMLButtonElement>('[data-testid="launcher-history-entry"]')!.click();
    expect(selected).toHaveBeenCalledWith('echo hola');
    expect(close).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  it('enfoca el primer ítem al abrir, navega con flechas y cierra con Escape', async () => {
    await render({ history: ['ls'] });
    const all = items();
    expect(document.activeElement).toBe(all[0]);
    all[0].focus();
    all[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(all[1]);
    all[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(all[2]);
    all[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe(all[1]);

    const close = jasmine.createSpy('close');
    fixture.componentInstance.close.subscribe(close);
    all[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(close).toHaveBeenCalledTimes(1);
  });
});
