import { ComponentRef, EnvironmentInjector, Injectable, OnDestroy, inject, signal } from '@angular/core';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';

import { ToastComponent } from './toast.component';
import {
  DEFAULT_TOAST_DURATION_MS,
  MAX_TOASTS,
  dismissToast,
  pushToast,
  type ToastLevel,
  type ToastMessage,
} from './toast.models';

/**
 * Servicio de toasts (US5.1). Mantiene la cola limitada/agrupada y monta
 * `ToastComponent` en un overlay del CDK en la esquina inferior derecha. Cada
 * toast se cierra solo tras `DEFAULT_TOAST_DURATION_MS` o al recibir Escape.
 */
@Injectable({ providedIn: 'root' })
export class ToastService implements OnDestroy {
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(EnvironmentInjector);

  private readonly _toasts = signal<readonly ToastMessage[]>([]);
  readonly toasts = this._toasts.asReadonly();

  private overlayRef: OverlayRef | null = null;
  private componentRef: ComponentRef<ToastComponent> | null = null;
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private sequence = 0;

  /** Encola un toast notable; las ráfagas idénticas se agrupan. */
  show(level: ToastLevel, message: string): void {
    const next = pushToast(this._toasts(), level, message, this.nextId());
    this._toasts.set(next);

    const current = [...next]
      .reverse()
      .find((item) => item.level === level && item.message === message.trim());
    if (!current) return;

    this.ensureOverlay();
    this.applyToasts();
    this.scheduleDismiss(current.id);
  }

  /** Cierra un toast concreto (por Escape o por tiempo). */
  dismiss(id: string): void {
    this.clearTimer(id);
    const next = dismissToast(this._toasts(), id);
    this._toasts.set(next);
    if (next.length === 0) this.closeOverlay();
    else this.applyToasts();
  }

  /** Vacía la cola y desmonta el overlay. */
  clear(): void {
    for (const id of [...this.timers.keys()]) this.clearTimer(id);
    this._toasts.set([]);
    this.closeOverlay();
  }

  ngOnDestroy(): void {
    this.clear();
  }

  private ensureOverlay(): void {
    if (this.overlayRef) return;
    const positionStrategy = this.overlay.position().global().bottom('16px').right('16px');
    this.overlayRef = this.overlay.create({
      positionStrategy,
      hasBackdrop: false,
      panelClass: 'aidlc-toast-panel',
      scrollStrategy: this.overlay.scrollStrategies.noop(),
    });
    this.componentRef = this.overlayRef.attach(
      new ComponentPortal(ToastComponent, null, this.injector),
    );
    this.componentRef.setInput('maxVisible', MAX_TOASTS);
    this.componentRef.instance.dismissed.subscribe((id: string) => this.dismiss(id));
  }

  private applyToasts(): void {
    if (!this.componentRef) return;
    this.componentRef.setInput('toasts', this._toasts());
    this.componentRef.changeDetectorRef.detectChanges();
  }

  private scheduleDismiss(id: string): void {
    this.clearTimer(id);
    const timer = setTimeout(() => this.dismiss(id), DEFAULT_TOAST_DURATION_MS);
    this.timers.set(id, timer);
  }

  private clearTimer(id: string): void {
    const timer = this.timers.get(id);
    if (timer) clearTimeout(timer);
    this.timers.delete(id);
  }

  private closeOverlay(): void {
    this.componentRef = null;
    this.overlayRef?.dispose();
    this.overlayRef = null;
  }

  private nextId(): string {
    this.sequence += 1;
    return `toast-${this.sequence}`;
  }
}
