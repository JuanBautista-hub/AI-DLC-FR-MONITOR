import { CUSTOM_ELEMENTS_SCHEMA, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AgentTerminalHeaderComponent } from './agent-terminal-header.component';
import { TERMINAL_COPY, type AidlcContext, type GatePending, type SystemMetricSample } from './terminal-api.models';

function gate(id: string, overrides: Partial<GatePending> = {}): GatePending {
  return {
    id,
    stage: id,
    artifactPath: `aidlc/spaces/default/intents/261230-demo/construction/${id}/${id}.md`,
    artifactExists: true,
    ...overrides,
  };
}

const okContext: AidlcContext = {
  intent: 'int-1',
  phase: 'CONSTRUCTION',
  stage: 'code-generation',
  status: 'Running',
  contextState: 'ok',
};

const okMetrics: SystemMetricSample = {
  cpuPct: 37,
  ramPct: 62,
  collectedAt: '2026-01-01T00:00:00Z',
  available: true,
};

@Component({
  standalone: true,
  imports: [AgentTerminalHeaderComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<app-terminal-view
    ><app-agent-terminal><app-agent-terminal-header /></app-agent-terminal
  ></app-terminal-view>`,
})
class TerminalAncestorsHostComponent {}

describe('AgentTerminalHeaderComponent', () => {
  let fixture: ComponentFixture<AgentTerminalHeaderComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AgentTerminalHeaderComponent] }).compileComponents();
    fixture = TestBed.createComponent(AgentTerminalHeaderComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function setInputs(inputs: Record<string, unknown>): void {
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  }

  it('muestra el landmark header en dos filas y un único h2 Terminal del agente', () => {
    const header = page.querySelector('header')!;
    expect(header).not.toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-header-row1"]')).not.toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-header-row2"]')).not.toBeNull();
    const titles = page.querySelectorAll('h2');
    expect(titles.length).toBe(1);
    const title = titles[0] as HTMLElement;
    expect(title.id).toBe('agent-terminal-heading');
    expect(title.textContent).toContain(TERMINAL_COPY.title);

    setInputs({ title: 'Otro título' });
    expect(page.querySelector('h2#agent-terminal-heading')?.textContent).toContain('Otro título');
  });

  it('el botón Iniciar tiene aria-label, aria-haspopup y aria-expanded según menuOpen', () => {
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(button.getAttribute('aria-label')).toBe(TERMINAL_COPY.startAriaLabel);
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.textContent).toContain(TERMINAL_COPY.startButton);
    const icon = button.querySelector('i')!;
    expect(icon.classList.contains('fa-play')).toBeTrue();
    expect(icon.getAttribute('aria-hidden')).toBe('true');

    setInputs({ menuOpen: true });
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('emite startRequested al pulsar y permanece habilitado con sesión activa', () => {
    const requested = jasmine.createSpy('startRequested');
    fixture.componentInstance.startRequested.subscribe(requested);
    setInputs({ sessionActive: true });
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(button.getAttribute('aria-disabled')).toBeNull();
    expect(button.disabled).toBeFalse();
    button.click();
    expect(requested).toHaveBeenCalledTimes(1);
  });

  it('durante la carga marca aria-disabled sin disabled nativo e ignora el clic', () => {
    const requested = jasmine.createSpy('startRequested');
    fixture.componentInstance.startRequested.subscribe(requested);
    setInputs({ loading: true });
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.hasAttribute('disabled')).toBeFalse();
    button.click();
    expect(requested).not.toHaveBeenCalled();
  });

  it('es el primer elemento enfocable, focusStartButton enfoca Iniciar y focusStatusChip enfoca el chip compacto', () => {
    setInputs({ metrics: okMetrics, widthClass: 'compact', context: okContext });
    const focusable = Array.from(page.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]'));
    const startButton = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    const chip = page.querySelector<HTMLElement>('[data-testid="system-status-chip"]')!;
    expect(focusable[0]).toBe(startButton);
    expect(focusable[1]).toBe(chip);

    fixture.componentInstance.focusStartButton();
    expect(document.activeElement).toBe(startButton);
    fixture.componentInstance.focusStatusChip();
    expect(document.activeElement).toBe(chip);

    setInputs({ widthClass: 'wide' });
    fixture.componentInstance.focusStartButton();
    fixture.componentInstance.focusStatusChip();
    expect(document.activeElement).toBe(startButton);
  });

  it('en carga muestra Conectando..., contexto cargando y Gate: ... con Revisar artefacto deshabilitado', () => {
    setInputs({
      loading: true,
      sessionActive: true,
      gates: [gate('requirements')],
      gateState: 'ok',
      context: okContext,
    });
    expect(page.querySelector('[data-testid="system-status-chip"]')?.textContent).toContain('Conectando...');
    expect(page.querySelector('[data-testid="agent-terminal-context"]')?.textContent).toContain(
      'Contexto AI-DLC: cargando...',
    );
    expect(page.querySelector('[data-testid="gate-loading"]')?.textContent?.trim()).toBe('Gate: ...');
    expect(page.querySelector('app-gate-chip-group')).toBeNull();
    const review = page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!;
    expect(review.getAttribute('aria-disabled')).toBe('true');
    expect(review.getAttribute('aria-label')).toBe(
      'Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.',
    );
  });

  it('muestra el contexto AI-DLC en estados ok, no-intent e ilegible', () => {
    setInputs({ context: okContext, contextState: 'ok' });
    const container = page.querySelector<HTMLElement>('[data-testid="agent-terminal-context"]')!;
    expect(container.getAttribute('aria-label')).toBe('Contexto AI-DLC del intent activo');
    expect(container.textContent).toContain('Contexto AI-DLC: intent int-1');
    expect(container.textContent).toContain('Fase: CONSTRUCTION  Etapa: code-generation');

    setInputs({ context: { ...okContext, contextState: 'no-intent' }, contextState: 'no-intent' });
    expect(container.textContent).toContain('Sin intent activo');
    expect(container.getAttribute('aria-label')).toBeNull();

    setInputs({ context: { ...okContext, contextState: 'unreadable' }, contextState: 'unreadable' });
    expect(container.textContent).toContain('Contexto no disponible');
    expect(container.getAttribute('aria-label')).toBeNull();
  });

  it('renderiza los chips de Gate, eleva gateSelected y calcula el Gate seleccionado para Revisar artefacto', () => {
    const selected = jasmine.createSpy('gateSelected');
    const reviewed = jasmine.createSpy('reviewRequested');
    fixture.componentInstance.gateSelected.subscribe(selected);
    fixture.componentInstance.reviewRequested.subscribe(reviewed);
    setInputs({
      sessionActive: true,
      gateState: 'ok',
      gates: [gate('rough-mockups'), gate('requirements')],
      metrics: okMetrics,
    });
    const chips = Array.from(page.querySelectorAll<HTMLButtonElement>('[data-testid="gate-chip"]'));
    expect(chips.length).toBe(2);
    expect(chips[0].getAttribute('aria-pressed')).toBe('true');

    const review = page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!;
    expect(review.getAttribute('aria-label')).toBe('Revisar artefacto de rough-mockups');

    chips[1].click();
    expect(selected).toHaveBeenCalledWith('requirements');

    setInputs({ selectedGateId: 'requirements' });
    expect(chips[1].getAttribute('aria-pressed')).toBe('true');
    expect(review.getAttribute('aria-label')).toBe('Revisar artefacto de requirements');
    review.click();
    expect(reviewed).toHaveBeenCalledOnceWith(
      'aidlc/spaces/default/intents/261230-demo/construction/requirements/requirements.md',
    );
  });

  it('sin sesión activa muestra Gate: sin gates y Revisar artefacto deshabilitado', () => {
    setInputs({
      sessionActive: false,
      gates: [gate('rough-mockups')],
      gateState: 'ok',
    });
    expect(page.querySelector('[data-testid="gate-none"]')?.textContent?.trim()).toBe('Gate: sin gates');
    expect(page.querySelectorAll('[data-testid="gate-chip"]').length).toBe(0);
    const review = page.querySelector<HTMLButtonElement>('[data-testid="review-artifact-button"]')!;
    expect(review.getAttribute('aria-disabled')).toBe('true');
    expect(review.getAttribute('aria-label')).toBe(
      'Revisar artefacto (no disponible). No hay Gate pendiente con artefacto asociado.',
    );
  });

  it('renderiza los controles de ventana reales en la fila 1 fuera de aria-hidden con etiquetas e iconos exactos', () => {
    const minimize = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!;
    const maximize = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!;
    const pip = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
    const close = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-close"]')!;
    const menu = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!;
    expect(page.querySelector('[data-testid="agent-terminal-header-controls-slot"]')).toBeNull();
    for (const control of [minimize, maximize, pip, close, menu]) {
      expect(control).not.toBeNull();
      expect(control.closest('[aria-hidden="true"]')).toBeNull();
      expect(control.hasAttribute('disabled')).toBeFalse();
    }
    expect(minimize.getAttribute('aria-label')).toBe('Minimizar ventana');
    expect(minimize.getAttribute('title')).toBe('Minimizar ventana');
    expect(minimize.querySelector('.fa-chevron-down')).not.toBeNull();
    expect(maximize.getAttribute('aria-label')).toBe('Maximizar ventana');
    expect(maximize.getAttribute('title')).toBe('Maximizar ventana');
    expect(maximize.querySelector('.fa-expand')).not.toBeNull();
    expect(pip.getAttribute('aria-label')).toBe('Abrir en Picture-in-Picture');
    expect(pip.getAttribute('title')).toBe('Abrir en Picture-in-Picture');
    expect(pip.querySelector('.fa-clone')).not.toBeNull();
    expect(close.getAttribute('aria-label')).toBe('Cerrar ventana');
    expect(close.getAttribute('title')).toBe('Cerrar ventana');
    expect(close.querySelector('.fa-xmark')).not.toBeNull();
    expect(menu.getAttribute('aria-label')).toBe('Menú de ventana');
    expect(menu.getAttribute('title')).toBe('Menú de ventana');
    expect(menu.getAttribute('aria-haspopup')).toBe('menu');
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(menu.querySelector('.fa-ellipsis-vertical')).not.toBeNull();
    for (const icon of Array.from(page.querySelectorAll('header i'))) {
      expect(icon.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('refleja los estados del botón PiP inactivo, activo y no soportado con tooltip accesible', () => {
    const pipRequested = jasmine.createSpy('togglePipRequested');
    fixture.componentInstance.togglePipRequested.subscribe(pipRequested);

    setInputs({ pipAvailable: false, pipActive: false });
    let pip = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
    expect(pip.getAttribute('aria-disabled')).toBe('true');
    expect(pip.hasAttribute('disabled')).toBeFalse();
    expect(pip.getAttribute('aria-pressed')).toBeNull();
    const describedBy = pip.getAttribute('aria-describedby')!;
    expect(describedBy).toBe('agent-terminal-pip-tooltip');
    expect(page.querySelector('#agent-terminal-pip-tooltip')?.textContent?.trim()).toBe(
      'Picture-in-Picture no está disponible en este navegador.',
    );
    pip.click();
    expect(pipRequested).not.toHaveBeenCalled();

    setInputs({ pipAvailable: true, pipActive: false });
    pip = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
    expect(pip.getAttribute('aria-disabled')).toBeNull();
    expect(pip.getAttribute('aria-pressed')).toBe('false');
    expect(pip.getAttribute('aria-label')).toBe('Abrir en Picture-in-Picture');
    expect(pip.getAttribute('title')).toBe('Abrir en Picture-in-Picture');
    expect(pip.querySelector('.fa-clone')).not.toBeNull();
    expect(pip.getAttribute('aria-describedby')).toBeNull();
    expect(page.querySelector('#agent-terminal-pip-tooltip')).toBeNull();
    pip.click();
    expect(pipRequested).toHaveBeenCalledTimes(1);

    setInputs({ pipActive: true });
    pip = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!;
    expect(pip.getAttribute('aria-pressed')).toBe('true');
    expect(pip.getAttribute('aria-label')).toBe('Cerrar Picture-in-Picture');
    expect(pip.getAttribute('title')).toBe('Cerrar Picture-in-Picture');
    expect(pip.querySelector('.fa-window-restore')).not.toBeNull();
    pip.click();
    expect(pipRequested).toHaveBeenCalledTimes(2);
  });

  it('maximized cambia el glifo y la etiqueta de maximizar/restaurar tamaño', () => {
    const maximizeRequested = jasmine.createSpy('toggleMaximizeRequested');
    fixture.componentInstance.toggleMaximizeRequested.subscribe(maximizeRequested);
    setInputs({ maximized: true });
    const button = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!;
    expect(button.getAttribute('aria-label')).toBe('Restaurar tamaño');
    expect(button.getAttribute('title')).toBe('Restaurar tamaño');
    expect(button.querySelector('.fa-compress')).not.toBeNull();
    button.click();
    expect(maximizeRequested).toHaveBeenCalledTimes(1);

    setInputs({ maximized: false });
    const restored = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!;
    expect(restored.getAttribute('aria-label')).toBe('Maximizar ventana');
    expect(restored.querySelector('.fa-expand')).not.toBeNull();
  });

  it('minimized renderiza solo la barra compacta con título, chip, Gate compacto y [^]', () => {
    setInputs({
      minimized: true,
      sessionActive: true,
      gates: [gate('rough-mockups')],
      gateState: 'ok',
      metrics: okMetrics,
      widthClass: 'wide',
    });
    const compact = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header-compact"]')!;
    expect(compact).not.toBeNull();
    expect(page.querySelectorAll('h2').length).toBe(1);
    expect(page.querySelector('h2#agent-terminal-heading')?.textContent).toContain(TERMINAL_COPY.title);
    expect(page.querySelector('[data-testid="system-status-chip"]')?.textContent).toContain('CPU 37%  RAM 62%');
    expect(page.querySelector('[data-testid="compact-gate-indicator"]')?.textContent?.trim()).toBe(
      'Gate: rough-mockups',
    );
    const restore = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-restore"]')!;
    expect(restore).not.toBeNull();
    expect(restore.getAttribute('aria-label')).toBe('Restaurar ventana');
    expect(restore.getAttribute('title')).toBe('Restaurar ventana');
    expect(restore.querySelector('.fa-chevron-up')).not.toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-start"]')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-header-row2"]')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-minimize"]')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-maximize"]')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-pip"]')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-close"]')).toBeNull();
    expect(page.querySelector('[data-testid="agent-terminal-window-menu"]')).toBeNull();
    expect(page.querySelector('[data-testid="gate-chip"]')).toBeNull();
    expect(page.querySelector('[data-testid="review-artifact-button"]')).toBeNull();
  });

  it('el indicador compacto de Gate muestra el copy exacto en todos los estados', () => {
    setInputs({ minimized: true, sessionActive: false, gates: [gate('rough-mockups')], gateState: 'ok' });
    expect(page.querySelector('[data-testid="compact-gate-indicator"]')?.textContent?.trim()).toBe('Gate: sin gates');
    setInputs({ sessionActive: true, gates: [], gateState: 'ok' });
    expect(page.querySelector('[data-testid="compact-gate-indicator"]')?.textContent?.trim()).toBe('Gate: sin gates');
    setInputs({ gates: [gate('rough-mockups')], gateState: 'ok' });
    expect(page.querySelector('[data-testid="compact-gate-indicator"]')?.textContent?.trim()).toBe(
      'Gate: rough-mockups',
    );
    setInputs({ gates: [gate('rough-mockups'), gate('requirements')], gateState: 'ok' });
    expect(page.querySelector('[data-testid="compact-gate-indicator"]')?.textContent?.trim()).toBe(
      'Gate: 2 pendientes',
    );
    setInputs({ gates: [], gateState: 'manual' });
    expect(page.querySelector('[data-testid="compact-gate-indicator"]')?.textContent?.trim()).toBe('Gate no detectado');
    setInputs({ gates: [], gateState: 'unreadable' });
    expect(page.querySelector('[data-testid="compact-gate-indicator"]')?.textContent?.trim()).toBe('Gate: error');
  });

  it('emite las salidas de extensión de controles y refleja windowMenuOpen en aria-expanded', () => {
    const minimize = jasmine.createSpy('minimizeRequested');
    const maximize = jasmine.createSpy('toggleMaximizeRequested');
    const pip = jasmine.createSpy('togglePipRequested');
    const close = jasmine.createSpy('closeRequested');
    const menu = jasmine.createSpy('menuRequested');
    fixture.componentInstance.minimizeRequested.subscribe(minimize);
    fixture.componentInstance.toggleMaximizeRequested.subscribe(maximize);
    fixture.componentInstance.togglePipRequested.subscribe(pip);
    fixture.componentInstance.closeRequested.subscribe(close);
    fixture.componentInstance.menuRequested.subscribe(menu);
    setInputs({ pipAvailable: true, windowMenuOpen: true });

    expect(page.querySelector('[data-testid="agent-terminal-window-menu"]')?.getAttribute('aria-expanded')).toBe(
      'true',
    );
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-minimize"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-maximize"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-pip"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-close"]')!.click();
    page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-window-menu"]')!.click();
    expect(minimize).toHaveBeenCalledTimes(1);
    expect(maximize).toHaveBeenCalledTimes(1);
    expect(pip).toHaveBeenCalledTimes(1);
    expect(close).toHaveBeenCalledTimes(1);
    expect(menu).toHaveBeenCalledTimes(1);

    setInputs({ minimized: true });
    const restore = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-restore"]')!;
    restore.click();
    expect(minimize).toHaveBeenCalledTimes(2);
  });

  it('expone métodos de foco para minimizar, restaurar, maximizar, menú y cierre', () => {
    fixture.componentInstance.focusMinimizeButton();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-minimize"]'));
    fixture.componentInstance.focusMaximizeButton();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-maximize"]'));
    fixture.componentInstance.focusMenuButton();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-window-menu"]'));
    fixture.componentInstance.focusCloseButton();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-close"]'));

    setInputs({ minimized: true });
    fixture.componentInstance.focusRestoreButton();
    expect(document.activeElement).toBe(page.querySelector('[data-testid="agent-terminal-restore"]'));
  });

  it('mantiene el orden de tabulación de la fila 1 antes de la fila 2', () => {
    setInputs({ metrics: okMetrics, widthClass: 'compact', context: okContext, pipAvailable: true });
    const focusable = Array.from(page.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]'));
    const expected = [
      page.querySelector<HTMLElement>('[data-testid="agent-terminal-start"]')!,
      page.querySelector<HTMLElement>('[data-testid="system-status-chip"]')!,
      page.querySelector<HTMLElement>('[data-testid="agent-terminal-minimize"]')!,
      page.querySelector<HTMLElement>('[data-testid="agent-terminal-maximize"]')!,
      page.querySelector<HTMLElement>('[data-testid="agent-terminal-pip"]')!,
      page.querySelector<HTMLElement>('[data-testid="agent-terminal-close"]')!,
      page.querySelector<HTMLElement>('[data-testid="agent-terminal-window-menu"]')!,
    ];
    expected.forEach((control, index) => expect(focusable[index]).toBe(control));
  });

  it('aplica el rediseño de 2 filas: contenedor sin altura fija, fila 1 oscura y fila 2 clara con contraste', () => {
    setInputs({
      metrics: okMetrics,
      context: okContext,
      contextState: 'ok',
      sessionActive: true,
      gates: [gate('rough-mockups')],
      gateState: 'ok',
      pipAvailable: true,
    });
    const header = page.querySelector<HTMLElement>('header')!;
    expect(header.classList.contains('flex')).toBeTrue();
    expect(header.classList.contains('flex-col')).toBeTrue();
    expect(header.classList.contains('w-full')).toBeTrue();
    expect(header.classList.contains('h-auto')).toBeTrue();
    const heightClasses = Array.from(header.classList).filter((name) => /^(max-)?h-/.test(name));
    expect(heightClasses).toEqual(['h-auto']);
    const headerStyle = getComputedStyle(header);
    expect(headerStyle.height).not.toBe('56px');
    expect(parseFloat(headerStyle.height)).toBeGreaterThan(56);
    expect(headerStyle.maxHeight).toBe('none');

    const row1 = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header-row1"]')!;
    for (const name of ['bg-[#1e1b4b]', 'min-h-11', 'flex', 'items-center', 'justify-between', 'gap-3']) {
      expect(row1.classList.contains(name)).withContext(`row1.${name}`).toBeTrue();
    }
    const row1Style = getComputedStyle(row1);
    expect(row1Style.backgroundColor).toBe('rgb(30, 27, 75)');
    expect(row1Style.minHeight).toBe('44px');

    const row1Left = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header-row1-left"]')!;
    expect(row1Left.classList.contains('flex')).toBeTrue();
    expect(row1Left.classList.contains('items-center')).toBeTrue();
    expect(row1Left.classList.contains('gap-2.5')).toBeTrue();
    expect(row1Left.classList.contains('min-w-0')).toBeTrue();
    const title = row1Left.querySelector<HTMLElement>('h2')!;
    for (const name of ['text-white', 'whitespace-nowrap', 'shrink-0']) {
      expect(title.classList.contains(name)).withContext(`title.${name}`).toBeTrue();
    }
    expect(getComputedStyle(title).color).toBe('rgb(255, 255, 255)');
    const start = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(row1Left.contains(start)).toBeTrue();
    expect(start.classList.contains('shrink-0')).toBeTrue();
    expect(start.classList.contains('is-start')).toBeTrue();
    expect(start.classList.contains('absolute')).toBeFalse();
    expect(Array.from(start.classList).some((name) => name.startsWith('-'))).toBeFalse();
    expect(getComputedStyle(start).position).not.toBe('absolute');

    const row1Right = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header-row1-right"]')!;
    for (const name of ['flex', 'items-center', 'gap-2', 'shrink-0']) {
      expect(row1Right.classList.contains(name)).withContext(`row1Right.${name}`).toBeTrue();
    }
    expect(getComputedStyle(row1Right).flexShrink).toBe('0');
    const chipHost = row1Right.querySelector<HTMLElement>('app-system-status-chip')!;
    expect(chipHost).not.toBeNull();
    expect(chipHost.classList.contains('shrink-0')).toBeTrue();
    expect(chipHost.classList.contains('whitespace-nowrap')).toBeTrue();
    const chip = chipHost.querySelector<HTMLElement>('[data-testid="system-status-chip"]')!;
    expect(getComputedStyle(chip).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(chip).color).toBe('rgb(16, 24, 40)');
    for (const id of [
      'agent-terminal-minimize',
      'agent-terminal-maximize',
      'agent-terminal-pip',
      'agent-terminal-close',
      'agent-terminal-window-menu',
    ]) {
      const control = row1Right.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
      expect(row1Right.contains(control)).withContext(id).toBeTrue();
      expect(getComputedStyle(control).position).not.toBe('absolute');
    }

    const row2 = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header-row2"]')!;
    for (const name of [
      'bg-slate-50',
      'border-b',
      'border-slate-200',
      'flex',
      'items-center',
      'justify-between',
      'gap-3',
    ]) {
      expect(row2.classList.contains(name)).withContext(`row2.${name}`).toBeTrue();
    }
    expect(['rgb(248, 250, 252)', 'oklch(0.984 0.003 247.858)']).toContain(getComputedStyle(row2).backgroundColor);
    const row2Left = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header-row2-left"]')!;
    for (const name of ['flex', 'flex-col', 'min-w-0']) {
      expect(row2Left.classList.contains(name)).withContext(`row2Left.${name}`).toBeTrue();
    }
    const primary = row2Left.querySelector<HTMLElement>('[data-testid="agent-terminal-context-primary"]')!;
    expect(primary.classList.contains('text-xs')).toBeTrue();
    expect(primary.classList.contains('font-medium')).toBeTrue();
    expect(primary.classList.contains('text-slate-800')).toBeTrue();
    expect(primary.classList.contains('truncate')).toBeTrue();
    expect(getComputedStyle(primary).color).toBe('rgb(30, 41, 59)');
    const secondary = row2Left.querySelector<HTMLElement>('[data-testid="agent-terminal-context-secondary"]')!;
    expect(secondary.classList.contains('text-xs')).toBeTrue();
    expect(secondary.classList.contains('text-slate-600')).toBeTrue();
    expect(secondary.classList.contains('truncate')).toBeTrue();
    expect(getComputedStyle(secondary).color).toBe('rgb(71, 85, 105)');

    const row2Right = page.querySelector<HTMLElement>('[data-testid="agent-terminal-header-row2-right"]')!;
    for (const name of ['flex', 'items-center', 'gap-2', 'shrink-0']) {
      expect(row2Right.classList.contains(name)).withContext(`row2Right.${name}`).toBeTrue();
    }
    const gateChip = row2Right.querySelector<HTMLElement>('[data-testid="gate-chip"]')!;
    expect(gateChip).not.toBeNull();
    expect(gateChip.classList.contains('border-brand')).toBeTrue();
    expect(getComputedStyle(gateChip).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(gateChip).borderTopColor).toBe('rgb(79, 70, 229)');
    expect(getComputedStyle(gateChip).color).toBe('rgb(51, 65, 85)');
    const review = row2Right.querySelector<HTMLElement>('[data-testid="review-artifact-button"]')!;
    expect(getComputedStyle(review).backgroundColor).toBe('rgb(255, 255, 255)');
    expect(getComputedStyle(review).borderTopColor).toBe('rgb(203, 213, 225)');
    expect(getComputedStyle(review).color).toBe('rgb(51, 65, 85)');
  });

  it('conserva los colores de estado de Gate y el border-brand del chip seleccionado en la fila 2', () => {
    setInputs({ sessionActive: true, gates: [gate('rough-mockups'), gate('requirements')], gateState: 'ok' });
    const chips = Array.from(page.querySelectorAll<HTMLElement>('[data-testid="gate-chip"]'));
    expect(chips.length).toBe(2);
    expect(chips[0].classList.contains('border-brand')).toBeTrue();
    expect(getComputedStyle(chips[0]).borderTopColor).toBe('rgb(79, 70, 229)');
    expect(chips[1].classList.contains('border-brand')).toBeFalse();
    expect(getComputedStyle(chips[1]).borderTopColor).toBe('rgb(203, 213, 225)');
    expect(getComputedStyle(chips[1]).color).toBe('rgb(51, 65, 85)');

    setInputs({ gateState: 'manual', gates: [] });
    const manual = page.querySelector<HTMLElement>('[data-testid="gate-manual"]')!;
    expect(getComputedStyle(manual).color).toBe('rgb(234, 88, 12)');
    expect(getComputedStyle(manual).borderTopColor).toBe('rgb(234, 88, 12)');
    expect(getComputedStyle(manual).backgroundColor).toBe('rgb(255, 247, 237)');

    setInputs({ gateState: 'unreadable', gates: [] });
    const error = page.querySelector<HTMLElement>('[data-testid="gate-error"]')!;
    expect(getComputedStyle(error).color).toBe('rgb(220, 38, 38)');
    expect(getComputedStyle(error).borderTopColor).toBe('rgb(220, 38, 38)');
    expect(getComputedStyle(error).backgroundColor).toBe('rgb(254, 243, 242)');
  });
});

describe('AgentTerminalHeaderComponent en la cadena real de ancestros', () => {
  let fixture: ComponentFixture<TerminalAncestorsHostComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TerminalAncestorsHostComponent] }).compileComponents();
    fixture = TestBed.createComponent(TerminalAncestorsHostComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  it('el botón Iniciar no hereda el ancho fijo de 28 px de app-terminal-view app-agent-terminal y no desborda', () => {
    const start = page.querySelector<HTMLButtonElement>('[data-testid="agent-terminal-start"]')!;
    expect(start).not.toBeNull();
    const agentTerminal = start.closest('app-agent-terminal');
    expect(agentTerminal).not.toBeNull();
    expect(agentTerminal!.closest('app-terminal-view')).not.toBeNull();
    const style = getComputedStyle(start);
    expect(style.width).not.toBe('28px');
    expect(parseFloat(style.width)).toBeGreaterThan(28);
    expect(style.position).not.toBe('absolute');
    expect(start.getBoundingClientRect().width).toBeGreaterThan(28);
    expect(start.scrollWidth).toBeLessThanOrEqual(Math.ceil(start.clientWidth) + 1);
  });
});
