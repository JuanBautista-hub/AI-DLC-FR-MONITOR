import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';

@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  template: `
    <dialog
      #dialog
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmation-title"
      aria-describedby="confirmation-message"
      class="m-auto max-h-[calc(100dvh-2rem)] w-[min(90vw,28rem)] overflow-y-auto rounded-lg border border-border bg-panel p-6 text-inherit shadow-lg backdrop:bg-[rgb(15_23_42/45%)]"
      (cancel)="cancelDialog($event)"
    >
      <h2 id="confirmation-title" class="text-lg font-semibold">{{ title }}</h2>
      <p id="confirmation-message" class="mt-3 text-sm">{{ message }}</p>
      @if (errorMessage) {
        <p role="alert" data-testid="confirmation-error" class="mt-3 text-sm text-red">{{ errorMessage }}</p>
      }
      <div class="mt-6 flex justify-end gap-2">
        <button
          #cancelButton
          type="button"
          class="btn"
          data-testid="confirmation-cancel"
          autofocus
          (click)="cancelDialog()"
        >
          {{ cancelLabel }}
        </button>
        <button
          #confirmButton
          type="button"
          class="btn primary"
          data-testid="confirmation-confirm"
          (click)="confirmed.emit()"
        >
          {{ confirmLabel }}
        </button>
      </div>
    </dialog>
  `,
})
export class ConfirmationDialogComponent implements AfterViewInit, OnDestroy {
  @Input() title = '';
  @Input() message = '';
  @Input() confirmLabel = 'Confirmar';
  @Input() cancelLabel = 'Cancelar';
  @Input() errorMessage = '';
  @Output() cancelled = new EventEmitter<void>();
  @Output() confirmed = new EventEmitter<void>();
  @ViewChild('dialog', { static: true }) private dialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('cancelButton', { static: true }) private cancelButton!: ElementRef<HTMLButtonElement>;
  @ViewChild('confirmButton', { static: true }) private confirmButton!: ElementRef<HTMLButtonElement>;

  ngAfterViewInit(): void {
    const dialog = this.dialog.nativeElement;
    if (!dialog.open) {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
    }
    this.cancelButton.nativeElement.focus();
  }

  ngOnDestroy(): void {
    const dialog = this.dialog.nativeElement;
    if (dialog.open) {
      try {
        dialog.close();
      } catch {
        dialog.removeAttribute('open');
      }
    }
  }

  /** Enfoca el botón primario de confirmación (reintento tras error de detención). */
  focusConfirm(): void {
    this.confirmButton.nativeElement.focus();
  }

  cancelDialog(event?: Event): void {
    event?.preventDefault();
    const dialog = this.dialog.nativeElement;
    if (dialog.open) {
      try {
        dialog.close();
      } catch {
        dialog.removeAttribute('open');
      }
    }
    this.cancelled.emit();
  }
}
