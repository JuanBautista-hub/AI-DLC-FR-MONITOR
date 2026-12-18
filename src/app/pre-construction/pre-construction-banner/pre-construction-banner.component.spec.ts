import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import {
  defaultConfiguration,
  type Applicability,
  type Problem,
  type ReminderConfiguration,
  type ReminderKey,
} from '../models/pre-construction.models';
import { PreConstructionRemindersService } from '../services/pre-construction-reminders.service';
import { PreConstructionBannerComponent } from './pre-construction-banner.component';

class RemindersStub {
  readonly configuration = signal<ReminderConfiguration>(defaultConfiguration());
  readonly applicability = signal<Applicability>({ database: 'applies', uiMockups: 'applies' });
  readonly bannerVisible = signal(false);
  readonly notice = signal<string | null>(null);
  readonly error = signal<Problem | null>(null);
  readonly connectionState = signal<'connecting' | 'connected' | 'reconnecting'>('connected');
  readonly intent = signal('261217-demo');

  readonly copyPrompt = jasmine.createSpy('copyPrompt').and.resolveTo();
  readonly continueToConstruction = jasmine.createSpy('continueToConstruction').and.resolveTo();
  readonly disableReminder = jasmine.createSpy('disableReminder').and.resolveTo();
  readonly approveReminder = jasmine.createSpy('approveReminder').and.resolveTo();
  readonly load = jasmine.createSpy('load');
  readonly retry = jasmine.createSpy('retry');
}

describe('PreConstructionBannerComponent', () => {
  let stub: RemindersStub;
  let fixture: ComponentFixture<PreConstructionBannerComponent>;
  let confirmSpy: jasmine.Spy;

  beforeEach(async () => {
    confirmSpy = spyOn(window, 'confirm').and.returnValue(false);
    stub = new RemindersStub();
    await TestBed.configureTestingModule({
      imports: [PreConstructionBannerComponent],
      providers: [{ provide: PreConstructionRemindersService, useValue: stub }],
    }).compileComponents();
    fixture = TestBed.createComponent(PreConstructionBannerComponent);
    fixture.detectChanges();
  });

  function query<T extends HTMLElement = HTMLElement>(testId: string): T | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as T | null;
  }

  it('no renderiza nada si el banner no está visible ni hay error', () => {
    expect(query('pre-construction-banner')).toBeNull();
  });

  it('muestra «Opcional / Sugerido» en un aside no modal agrupando ambos recordatorios con la acción común', () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    const banner = query('pre-construction-banner');
    expect(banner).not.toBeNull();
    expect(banner?.tagName.toLowerCase()).toBe('aside');
    expect(banner?.getAttribute('aria-label')).toBe('Recordatorios de Pre-Construction');
    expect(banner?.getAttribute('aria-live')).toBe('polite');
    expect(query('pre-construction-label')?.textContent).toContain('Opcional / Sugerido');
    expect(query('pre-construction-reminder-database')).not.toBeNull();
    expect(query('pre-construction-reminder-uiMockups')).not.toBeNull();
    expect(query('pre-construction-status-database')?.textContent).toContain('pending');
    expect(query('pre-construction-status-uiMockups')?.textContent).toContain('pending');
    expect(query('pre-construction-copy-prompt-database')?.textContent).toContain('Copiar prompt para la IA');
    expect(query('pre-construction-copy-prompt-uiMockups')?.textContent).toContain('Copiar prompt para la IA');
    expect(query('pre-construction-disable-database')?.textContent).toContain('No volver a recordar en este intent');
    expect(query('pre-construction-disable-uiMockups')?.textContent).toContain('No volver a recordar en este intent');
    expect(query('pre-construction-continue')?.textContent).toContain('Continuar a Construction');
  });

  it('omite los recordatorios no aplicables de la agrupación', () => {
    stub.bannerVisible.set(true);
    stub.applicability.set({ database: 'applies', uiMockups: 'not-applicable' });
    fixture.detectChanges();

    expect(query('pre-construction-reminder-database')).not.toBeNull();
    expect(query('pre-construction-reminder-uiMockups')).toBeNull();
    expect(query('pre-construction-copy-prompt-database')).not.toBeNull();
    expect(query('pre-construction-continue')).not.toBeNull();
  });

  it('copiar prompt invoca la acción y muestra una confirmación accesible por role status y aria-live', async () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    const button = query<HTMLButtonElement>('pre-construction-copy-prompt-database') as HTMLButtonElement;
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(stub.copyPrompt).toHaveBeenCalledWith('database' as ReminderKey);
    const notice = query('pre-construction-notice');
    expect(notice).not.toBeNull();
    expect(notice?.getAttribute('role')).toBe('status');
    expect(notice?.textContent).toContain('copiado');
  });

  it('continuar a Construction invoca la acción común en un clic sin bloquear', () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    const button = query<HTMLButtonElement>('pre-construction-continue') as HTMLButtonElement;
    expect(button.type).toBe('button');
    button.click();

    expect(stub.continueToConstruction).toHaveBeenCalledTimes(1);
  });

  it('no volver a recordar abre una confirmación de proyecto en la propia UI sin window.confirm', () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    (query<HTMLButtonElement>('pre-construction-disable-database') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(stub.disableReminder).not.toHaveBeenCalled();
    const dialog = query('pre-construction-disable-confirmation');
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain('todo el proyecto');
    expect(query('pre-construction-disable-confirm')?.textContent).toContain('Confirmar');
    expect(query('pre-construction-disable-cancel')?.textContent).toContain('Cancelar');
  });

  it('cancelar la confirmación no llama a la API y cierra el diálogo interno', () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    (query<HTMLButtonElement>('pre-construction-disable-database') as HTMLButtonElement).click();
    fixture.detectChanges();
    (query<HTMLButtonElement>('pre-construction-disable-cancel') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(stub.disableReminder).not.toHaveBeenCalled();
    expect(query('pre-construction-disable-confirmation')).toBeNull();
  });

  it('confirmar la desactivación llama a la API con el recordatorio y cierra la confirmación', async () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    (query<HTMLButtonElement>('pre-construction-disable-uiMockups') as HTMLButtonElement).click();
    fixture.detectChanges();
    (query<HTMLButtonElement>('pre-construction-disable-confirm') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(stub.disableReminder).toHaveBeenCalledWith('uiMockups' as ReminderKey);
    expect(query('pre-construction-disable-confirmation')).toBeNull();
  });

  it('Escape cierra la confirmación de desactivación sin llamar a la API', () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    (query<HTMLButtonElement>('pre-construction-disable-database') as HTMLButtonElement).click();
    fixture.detectChanges();
    const dialog = query('pre-construction-disable-confirmation') as HTMLElement;
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(stub.disableReminder).not.toHaveBeenCalled();
    expect(query('pre-construction-disable-confirmation')).toBeNull();
  });

  it('muestra un error no intrusivo con botón de reintentar que recarga el intent', () => {
    stub.error.set({
      type: '/problems/internal-error',
      title: 'Error interno',
      status: 500,
      detail: 'No se pudo completar la operación.',
      instance: '/api/pre-construction/reminders',
    });
    fixture.detectChanges();

    const alert = query('pre-construction-error');
    expect(alert).not.toBeNull();
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toContain('No se pudo completar la operación.');

    (query<HTMLButtonElement>('pre-construction-retry') as HTMLButtonElement).click();
    expect(stub.load).toHaveBeenCalledWith('261217-demo');
  });

  it('indica el estado de conexión SSE en reconexión sin bloquear las acciones', () => {
    stub.bannerVisible.set(true);
    stub.connectionState.set('reconnecting');
    fixture.detectChanges();

    const connection = query('pre-construction-connection');
    expect(connection).not.toBeNull();
    expect(connection?.textContent).toContain('Reconect');
    expect(connection?.getAttribute('role')).toBe('status');
    const continueButton = query<HTMLButtonElement>('pre-construction-continue') as HTMLButtonElement;
    expect(continueButton.hasAttribute('disabled')).toBeFalse();
    continueButton.click();
    expect(stub.continueToConstruction).toHaveBeenCalledTimes(1);
  });

  it('todas las acciones son botones operables por teclado, con foco visible, estado textual y data-testid', () => {
    stub.bannerVisible.set(true);
    fixture.detectChanges();

    const buttons = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>);
    expect(buttons.length).toBe(5);
    for (const button of buttons) {
      expect(button.type).toBe('button');
      expect(button.hasAttribute('disabled')).toBeFalse();
      expect(button.getAttribute('data-testid')).toMatch(/^pre-construction-/);
      expect(button.className).toContain('focus-visible:');
    }
  });
});
