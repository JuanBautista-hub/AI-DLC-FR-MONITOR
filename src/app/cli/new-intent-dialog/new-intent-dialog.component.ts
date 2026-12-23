import { Component, DestroyRef, OnInit, inject, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { LaunchRunner, TerminalInfo } from '../models/launch.models';
import { CliLaunchService } from '../services/cli-launch.service';

@Component({
  selector: 'app-new-intent-dialog',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div
      class="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/50 p-4"
      data-testid="new-intent-backdrop"
      (click)="onBackdrop($event)"
    >
      <section
        class="w-full max-w-xl rounded-xl border border-border bg-panel p-4 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-intent-title"
        data-testid="new-intent-dialog"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 id="new-intent-title" class="m-0 flex items-center gap-2 text-base font-semibold">
              <i class="fa-solid fa-wand-magic-sparkles text-brand" aria-hidden="true"></i>
              Lanzar nuevo intent
            </h2>
            <p class="mt-1 mb-0 text-xs text-dim">
              Prepara el comando para tu terminal del agente. El visor no ejecuta el flujo en segundo plano.
            </p>
          </div>
          <button
            type="button"
            class="btn px-2!"
            data-testid="new-intent-close"
            aria-label="Cerrar nuevo intent"
            title="Cerrar"
            (click)="close()"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>

        <div class="mt-4 flex flex-col gap-3">
          <label class="flex flex-col gap-1 text-xs font-semibold">
            Descripción
            <textarea
              data-testid="new-intent-description"
              class="min-h-20 w-full rounded-md border border-border bg-panel-2 px-2.5 py-2 text-sm font-normal text-ink outline-none focus:border-brand"
              rows="3"
              maxlength="2000"
              placeholder="Describe qué quieres construir o corregir…"
              [value]="description()"
              (input)="onDescription($event)"
            ></textarea>
          </label>

          <label class="flex flex-col gap-1 text-xs font-semibold">
            Tipo de flujo
            <select
              data-testid="new-intent-runner"
              class="w-full rounded-md border border-border bg-panel-2 px-2.5 py-2 text-sm font-normal text-ink"
              [value]="runnerId()"
              (change)="onRunner($event)"
            >
              @for (runner of runners(); track runner.id) {
                <option [value]="runner.id">{{ runner.label }} — {{ runner.description }}</option>
              }
            </select>
          </label>

          <div class="rounded-md border border-border bg-panel-2/60 p-2.5">
            <p class="m-0 mb-1 text-[11px] font-semibold text-dim">Vista previa del comando</p>
            @if (preview()) {
              <code data-testid="new-intent-preview" class="block break-all text-xs text-ink">{{ preview() }}</code>
            } @else if (previewError()) {
              <p data-testid="new-intent-preview-error" class="m-0 text-xs text-red" role="status">
                {{ previewError() }}
              </p>
            } @else {
              <p class="m-0 text-xs text-dim">Escribe una descripción para ver el comando.</p>
            }
          </div>

          <div class="flex flex-wrap items-center gap-2 text-xs text-dim" data-testid="new-intent-terminal-status">
            <i
              class="fa-solid"
              [class.fa-circle-check]="terminal().available && terminal().running"
              [class.fa-circle-xmark]="!terminal().available || !terminal().running"
              aria-hidden="true"
            ></i>
            @if (!terminal().available) {
              La terminal del agente no está disponible en este servidor.
            } @else if (terminal().running) {
              Terminal del agente activa. El comando se enviará a esa sesión.
            } @else {
              Terminal del agente detenida. Iníciala en
              <a class="font-semibold text-brand underline" routerLink="/terminal" (click)="close()">Terminal</a>
              para enviar el comando, o cópialo.
            }
          </div>

          @if (error()) {
            <p role="alert" data-testid="new-intent-error" class="m-0 flex items-start gap-1.5 text-xs text-red">
              <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0" aria-hidden="true"></i>
              {{ error() }}
            </p>
          }
          @if (notice()) {
            <p role="status" data-testid="new-intent-notice" class="m-0 flex items-start gap-1.5 text-xs text-green">
              <i class="fa-solid fa-circle-check mt-0.5 shrink-0" aria-hidden="true"></i>
              {{ notice() }}
            </p>
          }
        </div>

        <div class="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" class="btn" data-testid="new-intent-cancel" (click)="close()">Cerrar</button>
          <button
            type="button"
            class="btn"
            data-testid="new-intent-copy"
            [disabled]="busy() || !description().trim()"
            (click)="copy()"
          >
            <i class="fa-regular fa-copy" aria-hidden="true"></i>
            Copiar comando
          </button>
          <button
            type="button"
            class="btn primary"
            data-testid="new-intent-send"
            [disabled]="busy() || !description().trim() || !terminal().available || !terminal().running"
            (click)="send()"
          >
            <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
            Enviar a terminal
          </button>
        </div>
      </section>
    </div>
  `,
})
export class NewIntentDialogComponent implements OnInit {
  private readonly launchService = inject(CliLaunchService);
  private readonly destroyRef = inject(DestroyRef);
  readonly closed = output<void>();

  protected readonly runners = signal<readonly LaunchRunner[]>([]);
  protected readonly runnerId = signal('feature');
  protected readonly description = signal('');
  protected readonly preview = signal('');
  protected readonly previewError = signal('');
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected readonly terminal = signal<TerminalInfo>({ available: true, running: false, cwd: '', ptyError: '' });

  ngOnInit(): void {
    this.launchService
      .getRunners()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (runners) => {
          this.runners.set(runners);
          if (runners.length && !runners.some((runner) => runner.id === this.runnerId())) {
            this.runnerId.set(runners[0].id);
          }
        },
        error: (problem: { problem?: { detail?: string; title?: string } }) => {
          this.error.set(
            problem?.problem?.detail || problem?.problem?.title || 'No se pudo cargar el catálogo de flujos.',
          );
        },
      });
    this.launchService
      .terminalInfo()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (info) => this.terminal.set(info),
        error: () => this.terminal.set({ available: false, running: false, cwd: '', ptyError: '' }),
      });
  }

  protected onDescription(event: Event): void {
    const value = (event.target as HTMLTextAreaElement | null)?.value ?? '';
    this.description.set(value);
    this.notice.set('');
    this.refreshPreview();
  }

  protected onRunner(event: Event): void {
    const value = (event.target as HTMLSelectElement | null)?.value ?? '';
    if (value) this.runnerId.set(value);
    this.notice.set('');
    this.refreshPreview();
  }

  private refreshPreview(): void {
    this.error.set('');
    const description = this.description().trim();
    if (!description) {
      this.preview.set('');
      this.previewError.set('');
      return;
    }
    this.launchService
      .preview(this.runnerId(), this.description())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.preview.set(response.command);
          this.previewError.set('');
        },
        error: (problem: { problem?: { detail?: string; title?: string } }) => {
          this.preview.set('');
          this.previewError.set(problem?.problem?.detail || problem?.problem?.title || 'Revisa la descripción.');
        },
      });
  }

  protected copy(): void {
    const description = this.description().trim();
    if (!description || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    this.launchService
      .copy(this.runnerId(), this.description())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: async (response) => {
          this.preview.set(response.command);
          try {
            await navigator.clipboard.writeText(response.command);
            this.notice.set('Comando copiado al portapapeles.');
          } catch {
            this.error.set('No se pudo copiar al portapapeles. Copia el comando de la vista previa.');
          }
          this.busy.set(false);
        },
        error: (problem: { problem?: { detail?: string; title?: string } }) => {
          this.busy.set(false);
          this.error.set(problem?.problem?.detail || problem?.problem?.title || 'No se pudo preparar el comando.');
        },
      });
  }

  protected send(): void {
    const description = this.description().trim();
    if (!description || this.busy() || !this.terminal().available || !this.terminal().running) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    this.launchService
      .send(this.runnerId(), this.description())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.busy.set(false);
          this.preview.set(response.command);
          this.notice.set('Comando enviado a la terminal del agente.');
        },
        error: (problem: { problem?: { status?: number; detail?: string; title?: string } }) => {
          this.busy.set(false);
          this.error.set(problem?.problem?.detail || problem?.problem?.title || 'No se pudo enviar el comando.');
          if (problem?.problem?.status === 409) {
            this.terminal.update((info) => ({ ...info, running: false }));
          }
        },
      });
  }

  protected onBackdrop(event: Event): void {
    if (event.target === event.currentTarget) this.close();
  }

  protected close(): void {
    this.closed.emit();
  }
}
