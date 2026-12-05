import { Component, OnInit, effect, inject } from '@angular/core';

import { IntentDetailComponent } from '../intent-detail/intent-detail.component';
import { IntentListComponent } from '../intent-list/intent-list.component';
import { ViewerStateService } from '../services/viewer-state.service';

/**
 * Vista de Intents (ruta `/intents`): carga el estado y compone la lista y el
 * detalle. Selecciona automáticamente el intent activo (o el primero) para que
 * el detalle tenga contenido en la carga inicial.
 */
@Component({
  selector: 'app-intents-view',
  standalone: true,
  imports: [IntentListComponent, IntentDetailComponent],
  template: `
    <div class="grid h-full min-h-0" style="grid-template-columns: minmax(260px, 340px) 1fr">
      <app-intent-list class="min-h-0 border-r border-border overflow-hidden" />
      <app-intent-detail class="min-h-0 overflow-auto" />
    </div>
  `,
})
export class IntentsViewComponent implements OnInit {
  private readonly state = inject(ViewerStateService);

  constructor() {
    effect(() => {
      const intents = this.state.intents();
      if (this.state.selectedId()) return;
      const preferred = intents.find((intent) => intent.active) ?? intents[0];
      if (preferred) this.state.select(preferred.id);
    });
  }

  ngOnInit(): void {
    this.state.load();
  }
}
