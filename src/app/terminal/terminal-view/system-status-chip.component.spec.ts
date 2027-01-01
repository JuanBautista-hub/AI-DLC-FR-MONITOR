import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SystemStatusChipComponent } from './system-status-chip.component';
import type { SystemMetricSample } from './terminal-api.models';

const okMetrics: SystemMetricSample = {
  cpuPct: 37,
  ramPct: 62,
  collectedAt: '2026-01-01T00:00:00Z',
  available: true,
};

describe('SystemStatusChipComponent', () => {
  let fixture: ComponentFixture<SystemStatusChipComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SystemStatusChipComponent] }).compileComponents();
    fixture = TestBed.createComponent(SystemStatusChipComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => fixture.destroy());

  function chip(): HTMLElement {
    return page.querySelector<HTMLElement>('[data-testid="system-status-chip"]')!;
  }

  function setInputs(inputs: {
    loading?: boolean;
    metrics?: SystemMetricSample | null;
    widthClass?: 'compact' | 'wide';
  }): void {
    if (inputs.loading !== undefined) fixture.componentRef.setInput('loading', inputs.loading);
    if (inputs.metrics !== undefined) fixture.componentRef.setInput('metrics', inputs.metrics);
    if (inputs.widthClass !== undefined) fixture.componentRef.setInput('widthClass', inputs.widthClass);
    fixture.detectChanges();
  }

  it('muestra Conectando... como región de estado en carga y sin tooltip', () => {
    setInputs({ loading: true });
    const element = chip();
    expect(element.getAttribute('role')).toBe('status');
    expect(element.getAttribute('aria-live')).toBe('polite');
    expect(element.getAttribute('aria-label')).toBe('Conectando con el servidor local');
    expect(element.textContent).toContain('Conectando...');
    expect(element.getAttribute('tabindex')).toBeNull();
    expect(element.getAttribute('aria-describedby')).toBeNull();
    expect(page.querySelector('[data-testid="system-status-chip-tooltip"]')).toBeNull();
    expect(element.querySelector('i')?.classList.contains('fa-spinner')).toBeTrue();
  });

  it('en ancho amplio muestra CPU y RAM completos con aria-label y sin ser interactivo', () => {
    setInputs({ loading: false, metrics: okMetrics, widthClass: 'wide' });
    const element = chip();
    expect(element.textContent).toContain('CPU 37%  RAM 62%');
    expect(element.getAttribute('aria-label')).toBe('Estado del sistema: CPU 37%, RAM 62%');
    expect(element.getAttribute('tabindex')).toBeNull();
    expect(element.getAttribute('aria-describedby')).toBeNull();
    expect(element.getAttribute('role')).toBeNull();
    expect(element.getAttribute('aria-live')).toBeNull();
    expect(page.querySelector('[data-testid="system-status-chip-tooltip"]')).toBeNull();
  });

  it('en ancho compacto acorta el texto, es enfocable y describe el tooltip completo', () => {
    setInputs({ loading: false, metrics: okMetrics, widthClass: 'compact' });
    const element = chip();
    const visibleText = element.querySelector('[data-testid="system-status-chip-text"]')?.textContent?.trim();
    expect(visibleText).toBe('CPU 37%');
    expect(element.getAttribute('tabindex')).toBe('0');
    const describedBy = element.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const tooltip = page.querySelector<HTMLElement>(`#${describedBy}`)!;
    expect(tooltip).not.toBeNull();
    expect(tooltip.getAttribute('data-testid')).toBe('system-status-chip-tooltip');
    expect(tooltip.getAttribute('role')).toBe('tooltip');
    expect(tooltip.textContent).toContain('CPU 37% · RAM 62%');
    element.focus();
    expect(document.activeElement).toBe(element);
  });

  it('con una métrica ausente muestra n/d solo en la faltante y aria-label parcial', () => {
    setInputs({ loading: false, metrics: { ...okMetrics, cpuPct: null }, widthClass: 'wide' });
    let element = chip();
    expect(element.textContent).toContain('CPU n/d  RAM 62%');
    expect(element.getAttribute('aria-label')).toBe('Estado del sistema: CPU no disponible, RAM 62%');

    setInputs({ metrics: { ...okMetrics, ramPct: null }, widthClass: 'wide' });
    element = chip();
    expect(element.textContent).toContain('CPU 37%  RAM n/d');
    expect(element.getAttribute('aria-label')).toBe('Estado del sistema: CPU 37%, RAM no disponible');

    setInputs({ metrics: { ...okMetrics, cpuPct: null }, widthClass: 'compact' });
    element = chip();
    expect(element.textContent).toContain('CPU n/d');
    const tooltip = page.querySelector('[data-testid="system-status-chip-tooltip"]')!;
    expect(tooltip.textContent).toContain('CPU n/d · RAM 62%');
  });

  it('sin métricas o con available=false muestra CPU/RAM: No disponible con tooltip', () => {
    for (const metrics of [
      null,
      { ...okMetrics, available: false },
      { ...okMetrics, cpuPct: null, available: false },
    ]) {
      setInputs({ loading: false, metrics, widthClass: 'compact' });
      const element = chip();
      expect(element.getAttribute('data-status')).toBe('error');
      expect(element.textContent).toContain('CPU/RAM: No disponible');
      expect(element.getAttribute('aria-label')).toBe('Estado del sistema no disponible');
      expect(element.getAttribute('tabindex')).toBe('0');
      const describedBy = element.getAttribute('aria-describedby')!;
      const tooltip = page.querySelector<HTMLElement>(`#${describedBy}`)!;
      expect(tooltip.textContent).toContain('No se pudieron leer las métricas de CPU y RAM.');
      expect(element.querySelector('i')?.classList.contains('fa-triangle-exclamation')).toBeTrue();
      expect(element.querySelector('i')?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('expone focus() para enfocar el chip cuando es enfocable y no hace nada en ancho amplio', () => {
    setInputs({ loading: false, metrics: okMetrics, widthClass: 'compact' });
    fixture.componentInstance.focus();
    expect(document.activeElement).toBe(chip());

    setInputs({ widthClass: 'wide' });
    const outside = document.createElement('button');
    document.body.appendChild(outside);
    outside.focus();
    try {
      fixture.componentInstance.focus();
      expect(document.activeElement).toBe(outside);
    } finally {
      outside.remove();
    }
  });
});
