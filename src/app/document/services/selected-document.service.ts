import { Injectable, signal } from '@angular/core';

/** Último documento elegido en el visor durante la vida de la aplicación. */
@Injectable({ providedIn: 'root' })
export class SelectedDocumentService {
  private readonly selected = signal('');
  readonly path = this.selected.asReadonly();

  select(path: string): void {
    if (path.trim()) this.selected.set(path.trim());
  }
}
