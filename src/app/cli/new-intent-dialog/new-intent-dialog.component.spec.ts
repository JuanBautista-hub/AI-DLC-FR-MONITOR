import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';

import { NewIntentDialogComponent } from './new-intent-dialog.component';

describe('NewIntentDialogComponent', () => {
  let fixture: ComponentFixture<NewIntentDialogComponent>;
  let http: HttpTestingController;

  const runners = {
    runners: [
      { id: 'feature', label: 'Feature', description: 'Nueva funcionalidad', kind: 'scope' },
      { id: 'compose', label: 'Compose', description: 'Plan a medida', kind: 'compose' },
    ],
  };

  function loaded(running: boolean, available = true): void {
    fixture.detectChanges();
    http.expectOne('/api/cli/runners').flush(runners);
    http.expectOne('/api/agent').flush({ info: { available, running, cwd: 'C:/proyecto' } });
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewIntentDialogComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(NewIntentDialogComponent);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('muestra la vista previa y envía el comando si la terminal está activa', () => {
    loaded(true);
    const page: HTMLElement = fixture.nativeElement;
    const textarea = page.querySelector<HTMLTextAreaElement>('[data-testid="new-intent-description"]')!;
    textarea.value = 'Crear un tablero';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const preview = http.expectOne('/api/cli/launch');
    expect(preview.request.body).toEqual({
      runnerId: 'feature',
      description: 'Crear un tablero',
      action: 'preview',
    });
    preview.flush({
      ok: true,
      command: '/aidlc --scope feature "Crear un tablero"',
      sent: false,
      runner: runners.runners[0],
    });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="new-intent-preview"]')?.textContent).toContain(
      '/aidlc --scope feature "Crear un tablero"',
    );

    const send = page.querySelector<HTMLButtonElement>('[data-testid="new-intent-send"]')!;
    expect(send.disabled).toBeFalse();
    send.click();
    const request = http.expectOne('/api/cli/launch');
    expect(request.request.body).toEqual({
      runnerId: 'feature',
      description: 'Crear un tablero',
      action: 'send',
    });
    request.flush({
      ok: true,
      command: '/aidlc --scope feature "Crear un tablero"',
      sent: true,
      runner: runners.runners[0],
    });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="new-intent-notice"]')?.textContent).toContain('enviado');
  });

  it('deshabilita el envío si la terminal está detenida y permite cambiar de runner', () => {
    loaded(false);
    const page: HTMLElement = fixture.nativeElement;
    expect(page.querySelector<HTMLButtonElement>('[data-testid="new-intent-send"]')?.disabled).toBeTrue();
    expect(page.querySelector('[data-testid="new-intent-terminal-status"]')?.textContent).toContain('detenida');

    const textarea = page.querySelector<HTMLTextAreaElement>('[data-testid="new-intent-description"]')!;
    textarea.value = 'Plan a medida';
    textarea.dispatchEvent(new Event('input'));
    http.expectOne('/api/cli/launch').flush({
      ok: true,
      command: '/aidlc --scope feature "Plan a medida"',
      sent: false,
      runner: runners.runners[0],
    });
    const select = page.querySelector<HTMLSelectElement>('[data-testid="new-intent-runner"]')!;
    select.value = 'compose';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const compose = http.expectOne('/api/cli/launch');
    expect(compose.request.body.runnerId).toBe('compose');
    compose.flush({
      ok: true,
      command: '/aidlc compose "Plan a medida"',
      sent: false,
      runner: runners.runners[1],
    });
    fixture.detectChanges();
    expect(page.querySelector('[data-testid="new-intent-preview"]')?.textContent).toContain('/aidlc compose');
  });

  it('copia el comando y emite el cierre', async () => {
    loaded(true);
    const writeText = jasmine.createSpy('writeText').and.resolveTo();
    const original = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const closed = spyOn(fixture.componentInstance.closed, 'emit');
    const page: HTMLElement = fixture.nativeElement;
    const textarea = page.querySelector<HTMLTextAreaElement>('[data-testid="new-intent-description"]')!;
    textarea.value = 'Copiar esto';
    textarea.dispatchEvent(new Event('input'));
    http.expectOne('/api/cli/launch').flush({
      ok: true,
      command: '/aidlc --scope feature "Copiar esto"',
      sent: false,
      runner: runners.runners[0],
    });
    fixture.detectChanges();

    page.querySelector<HTMLButtonElement>('[data-testid="new-intent-copy"]')!.click();
    const copy = http.expectOne('/api/cli/launch');
    expect(copy.request.body.action).toBe('copy');
    copy.flush({
      ok: true,
      command: '/aidlc --scope feature "Copiar esto"',
      sent: false,
      runner: runners.runners[0],
    });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(writeText).toHaveBeenCalledWith('/aidlc --scope feature "Copiar esto"');
    expect(page.querySelector('[data-testid="new-intent-notice"]')?.textContent).toContain('copiado');

    page.querySelector<HTMLButtonElement>('[data-testid="new-intent-cancel"]')!.click();
    expect(closed).toHaveBeenCalled();

    Object.defineProperty(navigator, 'clipboard', { value: original, configurable: true });
  });
});
