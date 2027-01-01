import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import { TERMINAL_WINDOW_TOOLS_COPY, searchCounterText } from './terminal-window-tools.models';

/**
 * Barra de búsqueda presentacional de la salida de xterm. Emite el término y
 * los comandos de navegación; el contador y el error se anuncian en regiones
 * vivas y el error tiene precedencia sobre el contador.
 */
@Component({
  selector: 'app-terminal-search-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        role="search"
        class="flex min-w-0 flex-wrap items-center gap-1.5 border-b border-border bg-panel px-3 py-2 text-xs"
        data-testid="terminal-search-bar"
        (keydown.escape)="onEscape($event)"
      >
        <label for="terminal-search-input" class="shrink-0 text-[11px] text-ink">{{ labelText }}</label>
        <input
          #searchInput
          id="terminal-search-input"
          type="text"
          class="min-w-0 flex-1 rounded border border-border bg-panel-2 px-2 py-0.5 text-xs text-ink"
          data-testid="terminal-search-input"
          [attr.aria-label]="ariaLabel"
          [attr.placeholder]="placeholder"
          [value]="query()"
          (input)="onInput($event)"
          (keydown)="onInputKeydown($event)"
        />
        <button
          type="button"
          class="btn px-2! py-0.5! text-[11px]!"
          data-testid="terminal-search-previous"
          [attr.aria-label]="previousAria"
          (click)="previous.emit()"
        >
          {{ previousLabel }}
        </button>
        <button
          type="button"
          class="btn px-2! py-0.5! text-[11px]!"
          data-testid="terminal-search-next"
          [attr.aria-label]="nextAria"
          (click)="next.emit()"
        >
          {{ nextLabel }}
        </button>
        <span role="status" aria-live="polite" class="min-w-0 text-red" data-testid="terminal-search-error">{{
          errorText() ?? ''
        }}</span>
        <span class="shrink-0 text-dim" aria-live="polite" data-testid="terminal-search-counter">{{
          counter() ?? ''
        }}</span>
        <button
          type="button"
          class="btn px-2! py-0.5! text-[11px]!"
          data-testid="terminal-search-close"
          [attr.aria-label]="closeLabel"
          [attr.title]="closeLabel"
          (click)="close.emit()"
        >
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </div>
    }
  `,
})
export class TerminalSearchBarComponent {
  readonly open = input<boolean>(false);
  readonly query = input<string>('');
  readonly resultCount = input<number>(0);
  readonly currentIndex = input<number | null>(null);
  readonly errorMessage = input<string | null>(null);

  readonly search = output<string>();
  readonly next = output<void>();
  readonly previous = output<void>();
  readonly close = output<void>();

  protected readonly labelText = TERMINAL_WINDOW_TOOLS_COPY.searchLabel;
  protected readonly ariaLabel = TERMINAL_WINDOW_TOOLS_COPY.searchAriaLabel;
  protected readonly placeholder = TERMINAL_WINDOW_TOOLS_COPY.searchPlaceholder;
  protected readonly previousLabel = TERMINAL_WINDOW_TOOLS_COPY.searchPreviousLabel;
  protected readonly nextLabel = TERMINAL_WINDOW_TOOLS_COPY.searchNextLabel;
  protected readonly previousAria = TERMINAL_WINDOW_TOOLS_COPY.searchPreviousAria;
  protected readonly nextAria = TERMINAL_WINDOW_TOOLS_COPY.searchNextAria;
  protected readonly closeLabel = TERMINAL_WINDOW_TOOLS_COPY.searchCloseLabel;

  protected readonly errorText = computed<string | null>(() => {
    const error = this.errorMessage();
    return typeof error === 'string' && error.trim() !== '' ? error : null;
  });

  protected readonly counter = computed<string | null>(() => {
    if (this.errorText() !== null) return null;
    return searchCounterText(this.query(), this.resultCount(), this.currentIndex());
  });

  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');

  constructor() {
    effect(() => {
      if (!this.open()) return;
      queueMicrotask(() => {
        if (this.open()) this.focusInput();
      });
    });
  }

  /** Enfoca el campo de búsqueda (también reutilizado por TerminalWindow con Ctrl+F). */
  focusInput(): void {
    const input = this.searchInput()?.nativeElement;
    if (!input) return;
    input.focus();
    if (typeof input.select === 'function') input.select();
  }

  protected onInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.search.emit(target?.value ?? '');
  }

  protected onInputKeydown(event: Event): void {
    const keyboard = event as KeyboardEvent;
    if (keyboard.key === 'Enter') {
      this.onEnter(event);
      return;
    }
    if (keyboard.key === 'Escape') {
      this.onEscape(event);
    }
  }

  protected onEnter(event: Event): void {
    event.preventDefault();
    if ((event as KeyboardEvent).shiftKey) {
      this.previous.emit();
      return;
    }
    this.next.emit();
  }

  protected onEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.close.emit();
  }
}
