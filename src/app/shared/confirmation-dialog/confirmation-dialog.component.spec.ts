import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmationDialogComponent } from './confirmation-dialog.component';

describe('ConfirmationDialogComponent', () => {
  let fixture: ComponentFixture<ConfirmationDialogComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ConfirmationDialogComponent] }).compileComponents();
    fixture = TestBed.createComponent(ConfirmationDialogComponent);
    page = fixture.nativeElement;
  });

  afterEach(() => {
    try {
      fixture.destroy();
    } catch {
      /* el diálogo ya pudo cerrarse en el caso */
    }
  });

  function render(inputs: Record<string, string>): void {
    for (const [key, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
  }

  it('monta un dialog modal con role, aria-modal, aria-labelledby y aria-describedby', () => {
    render({
      title: 'Detener sesión',
      message: '¿Detener la sesión activa? Se cerrará el proceso de terminal.',
      confirmLabel: 'Detener sesión',
    });
    const dialog = page.querySelector<HTMLDialogElement>('dialog')!;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBe('confirmation-title');
    expect(dialog.getAttribute('aria-describedby')).toBe('confirmation-message');
    expect(page.querySelector('#confirmation-title')?.textContent?.trim()).toBe('Detener sesión');
    expect(page.querySelector('#confirmation-message')?.textContent?.trim()).toBe(
      '¿Detener la sesión activa? Se cerrará el proceso de terminal.',
    );
    expect(page.querySelector('#confirmation-title')?.tagName.toLowerCase()).toBe('h2');
    expect(dialog.open).toBeTrue();
  });

  it('usa Cancelar como cancelLabel por defecto y enfoca ese botón al abrir', () => {
    render({ title: 'Detener sesión', message: 'Mensaje', confirmLabel: 'Detener sesión' });
    const cancel = page.querySelector<HTMLButtonElement>('[data-testid="confirmation-cancel"]')!;
    expect(cancel).not.toBeNull();
    expect(cancel.textContent?.trim()).toBe('Cancelar');
    expect(document.activeElement).toBe(cancel);
  });

  it('permite personalizar cancelLabel y confirmLabel', () => {
    render({
      title: 'Cerrar ventana',
      message: 'Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?',
      confirmLabel: 'Cerrar y detener',
      cancelLabel: 'Volver',
    });
    expect(page.querySelector('[data-testid="confirmation-cancel"]')?.textContent?.trim()).toBe('Volver');
    expect(page.querySelector('[data-testid="confirmation-confirm"]')?.textContent?.trim()).toBe('Cerrar y detener');
  });

  it('emite confirmed al pulsar el botón primario y cancelled al pulsar Cancelar sin confirmar', () => {
    const confirmed = jasmine.createSpy('confirmed');
    const cancelled = jasmine.createSpy('cancelled');
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.cancelled.subscribe(cancelled);
    render({ title: 'Detener sesión', message: 'Mensaje', confirmLabel: 'Detener sesión' });
    const dialog = page.querySelector<HTMLDialogElement>('dialog')!;
    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!.click();
    expect(confirmed).toHaveBeenCalledTimes(1);
    expect(cancelled).not.toHaveBeenCalled();
    expect(dialog.open).toBeTrue();

    page.querySelector<HTMLButtonElement>('[data-testid="confirmation-cancel"]')!.click();
    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBeFalse();
  });

  it('Escape (evento cancel del dialog) evita el cierre nativo, cierra y emite cancelled sin confirmed', () => {
    const confirmed = jasmine.createSpy('confirmed');
    const cancelled = jasmine.createSpy('cancelled');
    fixture.componentInstance.confirmed.subscribe(confirmed);
    fixture.componentInstance.cancelled.subscribe(cancelled);
    render({ title: 'Detener sesión', message: 'Mensaje', confirmLabel: 'Detener sesión' });
    const dialog = page.querySelector<HTMLDialogElement>('dialog')!;
    const cancelEvent = new Event('cancel', { bubbles: true, cancelable: true });
    dialog.dispatchEvent(cancelEvent);
    expect(cancelEvent.defaultPrevented).toBeTrue();
    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(confirmed).not.toHaveBeenCalled();
    expect(dialog.open).toBeFalse();
  });

  it('errorMessage vacío no renderiza alerta y no vacío se muestra dentro del diálogo en role=alert', () => {
    render({ title: 'Detener sesión', message: 'Mensaje', confirmLabel: 'Detener sesión', errorMessage: '' });
    expect(page.querySelector('[role="alert"]')).toBeNull();

    fixture.componentRef.setInput('errorMessage', 'No se pudo detener la sesión. La sesión sigue activa.');
    fixture.detectChanges();
    const alert = page.querySelector<HTMLElement>('dialog [role="alert"]')!;
    expect(alert).not.toBeNull();
    expect(alert.textContent?.trim()).toBe('No se pudo detener la sesión. La sesión sigue activa.');
    expect(page.querySelector<HTMLDialogElement>('dialog')!.open).toBeTrue();
  });

  it('focusConfirm coloca el foco en el botón primario y el botón conserva su data-testid', () => {
    render({ title: 'Detener sesión', message: 'Mensaje', confirmLabel: 'Detener sesión' });
    const confirm = page.querySelector<HTMLButtonElement>('[data-testid="confirmation-confirm"]')!;
    expect(confirm).not.toBeNull();
    fixture.componentInstance.focusConfirm();
    expect(document.activeElement).toBe(confirm);
  });

  it('conserva los valores por defecto para usos existentes (Cancelar, Confirmar, sin error)', () => {
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="confirmation-cancel"]')?.textContent?.trim()).toBe('Cancelar');
    expect(page.querySelector('[data-testid="confirmation-confirm"]')?.textContent?.trim()).toBe('Confirmar');
    expect(page.querySelector('[role="alert"]')).toBeNull();
  });
});
