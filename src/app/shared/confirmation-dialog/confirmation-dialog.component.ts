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
      <div class="mt-6 flex justify-end gap-2">
        <button type="button" class="btn" autofocus (click)="cancelDialog()">Cancelar</button>
        <button type="button" class="btn primary" data-testid="confirmation-confirm" (click)="confirmed.emit()">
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
  @Output() cancelled = new EventEmitter<void>();
  @Output() confirmed = new EventEmitter<void>();
  @ViewChild('dialog', { static: true }) private dialog!: ElementRef<HTMLDialogElement>;

  ngAfterViewInit(): void {
    this.dialog.nativeElement.showModal();
  }

  ngOnDestroy(): void {
    this.dialog.nativeElement.close();
  }

  cancelDialog(event?: Event): void {
    event?.preventDefault();
    this.dialog.nativeElement.close();
    this.cancelled.emit();
  }
}
