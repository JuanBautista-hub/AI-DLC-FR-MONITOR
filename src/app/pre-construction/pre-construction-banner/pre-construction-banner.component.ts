import { Component, computed, inject, signal } from '@angular/core';

import {
  DISABLE_CONFIRMATION_MESSAGE,
  PRE_CONSTRUCTION_LABELS,
  activeReminderKeys,
  type ReminderKey,
  type ReminderStatus,
} from '../models/pre-construction.models';
import {
  PreConstructionRemindersService,
  type SseConnectionState,
} from '../services/pre-construction-reminders.service';

/**
 * Banner ligero y no intrusivo de recordatorios opcionales de Pre-Construction.
 * Muestra la etiqueta «Opcional / Sugerido», agrupa los recordatorios aplicables
 * y ofrece copiar prompt, continuar a Construction y no volver a recordar.
 */
@Component({
  selector: 'app-pre-construction-banner',
  standalone: true,
  template: `
    @if (visible() || error()) {
      <aside
        data-testid="pre-construction-banner"
        class="pre-construction-banner flex flex-col gap-2 border border-border rounded-lg bg-panel p-3 mx-3 my-2 shadow-sm"
        aria-label="Recordatorios de Pre-Construction"
        aria-live="polite"
        (keydown.escape)="cancelDisable()"
      >
        @if (visible()) {
          <div class="flex flex-wrap items-center gap-2">
            <span
              data-testid="pre-construction-label"
              class="inline-flex items-center rounded-full border border-brand px-2 py-0.5 text-xs font-semibold text-brand"
              >{{ labels.optionalSuggested }}</span
            >
            <p class="text-sm">Antes de pasar a Construction puedes pedir estos diseños a la IA. Son opcionales.</p>
          </div>
          @if (connectionState() === 'reconnecting') {
            <p
              role="status"
              aria-live="polite"
              data-testid="pre-construction-connection"
              class="pre-construction-connection text-sm text-dim"
            >
              Reconectando eventos de Pre-Construction…
            </p>
          }
          <ul class="flex flex-col gap-2 list-none p-0 m-0">
            @for (key of reminders(); track key) {
              <li
                class="pre-construction-reminder flex flex-wrap items-center gap-2"
                [attr.data-testid]="'pre-construction-reminder-' + key"
              >
                <span class="font-semibold text-sm">{{ reminderName(key) }}</span>
                <span
                  class="pre-construction-status text-xs text-dim"
                  [attr.data-testid]="'pre-construction-status-' + key"
                  >Estado: {{ statusOf(key) }}</span
                >
                <button
                  type="button"
                  class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
                  [attr.data-testid]="'pre-construction-copy-prompt-' + key"
                  (click)="copy(key)"
                >
                  {{ labels.copyPrompt }}
                </button>
                <button
                  type="button"
                  class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
                  [attr.data-testid]="'pre-construction-disable-' + key"
                  (click)="requestDisable(key)"
                >
                  {{ labels.disableReminder }}
                </button>
              </li>
            }
          </ul>
          @if (confirmingDisable(); as key) {
            <div
              data-testid="pre-construction-disable-confirmation"
              role="alertdialog"
              aria-labelledby="pre-construction-disable-confirmation-message"
              class="pre-construction-confirmation flex flex-col gap-2 border border-border rounded-md p-2"
            >
              <p id="pre-construction-disable-confirmation-message" class="text-sm">
                {{ disableConfirmationMessage }}
              </p>
              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  class="btn primary focus-visible:outline-2 focus-visible:outline-offset-2"
                  data-testid="pre-construction-disable-confirm"
                  (click)="confirmDisable()"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
                  data-testid="pre-construction-disable-cancel"
                  (click)="cancelDisable()"
                >
                  Cancelar
                </button>
              </div>
            </div>
          }
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="btn primary focus-visible:outline-2 focus-visible:outline-offset-2"
              data-testid="pre-construction-continue"
              (click)="continueToConstruction()"
            >
              {{ labels.continueToConstruction }}
            </button>
          </div>
        }
        @if (noticeText(); as notice) {
          <p role="status" aria-live="polite" data-testid="pre-construction-notice" class="text-sm">
            {{ notice }}
          </p>
        }
        @if (error(); as problem) {
          <p role="alert" data-testid="pre-construction-error" class="text-sm">
            {{ problem.detail || problem.title }}
            <button
              type="button"
              class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
              data-testid="pre-construction-retry"
              (click)="retry()"
            >
              Reintentar
            </button>
          </p>
        }
      </aside>
    }
  `,
})
export class PreConstructionBannerComponent {
  protected readonly service = inject(PreConstructionRemindersService);
  protected readonly labels = PRE_CONSTRUCTION_LABELS;
  protected readonly disableConfirmationMessage = DISABLE_CONFIRMATION_MESSAGE;
  protected readonly visible = computed(() => this.service.bannerVisible());
  protected readonly error = computed(() => this.service.error());
  protected readonly reminders = computed(() =>
    activeReminderKeys(this.service.configuration(), this.service.applicability()),
  );
  protected readonly connectionState = computed<SseConnectionState>(() => {
    const service = this.service as unknown as { connectionState?: () => SseConnectionState };
    return typeof service.connectionState === 'function' ? service.connectionState() : 'connected';
  });
  protected readonly confirmingDisable = signal<ReminderKey | null>(null);
  protected readonly copyConfirmation = signal<ReminderKey | null>(null);
  protected readonly noticeText = computed<string | null>(() => {
    const key = this.copyConfirmation();
    if (key) {
      return key === 'database'
        ? 'Prompt de base de datos copiado al portapapeles.'
        : 'Prompt de mockups copiado al portapapeles.';
    }
    const service = this.service as unknown as { notice?: () => string | null };
    return typeof service.notice === 'function' ? service.notice() : null;
  });

  protected reminderName(key: ReminderKey): string {
    return key === 'database' ? 'Base de datos' : 'Mockups';
  }

  protected statusOf(key: ReminderKey): ReminderStatus {
    return this.service.configuration()[key].status;
  }

  protected copy(key: ReminderKey): void {
    this.copyConfirmation.set(null);
    void this.performCopy(key);
  }

  protected requestDisable(key: ReminderKey): void {
    this.confirmingDisable.set(key);
  }

  protected confirmDisable(): void {
    const key = this.confirmingDisable();
    if (!key) return;
    this.confirmingDisable.set(null);
    void this.service.disableReminder(key);
  }

  protected cancelDisable(): void {
    this.confirmingDisable.set(null);
  }

  protected continueToConstruction(): void {
    void this.service.continueToConstruction();
  }

  protected retry(): void {
    const service = this.service as unknown as {
      intent?: () => string;
      retry?: () => void;
      load: (intentSlug: string) => void;
    };
    const slug = typeof service.intent === 'function' ? service.intent() : '';
    if (slug || typeof service.retry !== 'function') service.load(slug);
    else service.retry();
  }

  private async performCopy(key: ReminderKey): Promise<void> {
    try {
      await this.service.copyPrompt(key);
      if (!this.service.error()) this.copyConfirmation.set(key);
    } catch {
      // El servicio expone el fallo en `error`; no se muestra confirmación de copiado.
    }
  }
}
