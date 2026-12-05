import { ComponentFixture, TestBed } from '@angular/core/testing';

import type { ToastLevel, ToastMessage } from './toast.models';
import { ToastComponent } from './toast.component';

function toast(
  id: string,
  level: ToastLevel,
  message: string,
  count = 1,
): ToastMessage {
  return { id, level, message, count };
}

describe('ToastComponent', () => {
  let fixture: ComponentFixture<ToastComponent>;

  function find(testId: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`);
  }

  function findAll(testId: string): NodeListOf<HTMLElement> {
    return fixture.nativeElement.querySelectorAll(`[data-testid="${testId}"]`);
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToastComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ToastComponent);
  });

  it('no muestra nada cuando la cola está vacía', () => {
    fixture.detectChanges();
    expect(findAll('toast').length).toBe(0);
  });

  it('muestra los cuatro niveles con su rol accesible y su icono', () => {
    fixture.componentRef.setInput('maxVisible', 4);
    fixture.componentRef.setInput('toasts', [
      toast('t1', 'info', 'Información'),
      toast('t2', 'success', 'Correcto'),
      toast('t3', 'warning', 'Aviso'),
      toast('t4', 'error', 'Error'),
    ]);
    fixture.detectChanges();

    const items = Array.from(findAll('toast'));
    expect(items.length).toBe(4);
    expect(items[0].getAttribute('role')).toBe('status');
    expect(items[1].getAttribute('role')).toBe('status');
    expect(items[2].getAttribute('role')).toBe('alert');
    expect(items[3].getAttribute('role')).toBe('alert');
    expect(items[0].querySelector('i')?.className).toContain('fa-circle-info');
    expect(items[3].querySelector('i')?.className).toContain('fa-circle-xmark');
  });

  it('limita la cola visible a los toasts más recientes', () => {
    fixture.componentRef.setInput('toasts', [
      toast('t1', 'info', 'Uno'),
      toast('t2', 'info', 'Dos'),
      toast('t3', 'info', 'Tres'),
      toast('t4', 'info', 'Cuatro'),
      toast('t5', 'info', 'Cinco'),
    ]);
    fixture.detectChanges();

    const items = Array.from(findAll('toast'));
    expect(items.length).toBe(3);
    expect(items[0].textContent).toContain('Tres');
    expect(items[2].textContent).toContain('Cinco');
  });

  it('muestra el contador de una ráfaga agrupada', () => {
    fixture.componentRef.setInput('toasts', [toast('t1', 'warning', 'Aprobación pendiente', 5)]);
    fixture.detectChanges();

    expect(find('toast-count')?.textContent).toContain('5');
  });

  it('cierra el toast más reciente con Escape', () => {
    fixture.componentRef.setInput('toasts', [
      toast('t1', 'info', 'Uno'),
      toast('t2', 'warning', 'Dos'),
      toast('t3', 'error', 'Tres'),
    ]);
    fixture.detectChanges();

    const dismissed: string[] = [];
    fixture.componentInstance.dismissed.subscribe((id: string) => dismissed.push(id));

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(dismissed).toEqual(['t3']);
  });

  it('no emite nada al pulsar Escape sin toasts', () => {
    fixture.detectChanges();

    const dismissed: string[] = [];
    fixture.componentInstance.dismissed.subscribe((id: string) => dismissed.push(id));

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(dismissed).toEqual([]);
  });
});
