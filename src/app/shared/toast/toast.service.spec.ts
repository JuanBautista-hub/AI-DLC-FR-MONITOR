import { TestBed } from '@angular/core/testing';

import { DEFAULT_TOAST_DURATION_MS, MAX_TOASTS } from './toast.models';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    service.clear();
    document.querySelectorAll('.cdk-overlay-container').forEach((node) => node.remove());
  });

  it('monta el toast en un overlay del CDK', () => {
    service.show('info', 'Hola');

    expect(service.toasts().length).toBe(1);
    expect(document.querySelector('[data-testid="toast"]')?.textContent).toContain('Hola');
  });

  it('agrupa las ráfagas idénticas en un solo toast', () => {
    service.show('warning', 'Aprobación pendiente');
    service.show('warning', 'Aprobación pendiente');

    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].count).toBe(2);
  });

  it('limita la cola a los toasts más recientes', () => {
    for (let index = 1; index <= 6; index += 1) {
      service.show('info', `Evento ${index}`);
    }

    expect(service.toasts().length).toBe(MAX_TOASTS);
    expect(service.toasts()[MAX_TOASTS - 1].message).toBe('Evento 6');
  });

  it('cierra un toast concreto', () => {
    service.show('info', 'Uno');
    const id = service.toasts()[0].id;

    service.dismiss(id);

    expect(service.toasts().length).toBe(0);
  });

  it('vacía la cola con clear', () => {
    service.show('success', 'Hecho');

    service.clear();

    expect(service.toasts().length).toBe(0);
  });

  it('cierra el toast automáticamente tras el tiempo de vida', () => {
    jasmine.clock().install();
    try {
      service.show('info', 'Temporal');
      expect(service.toasts().length).toBe(1);

      jasmine.clock().tick(DEFAULT_TOAST_DURATION_MS);

      expect(service.toasts().length).toBe(0);
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
