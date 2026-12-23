import { Component, OnInit, effect, inject } from '@angular/core';

import { PipelineViewComponent } from '../../pipeline/pipeline-view/pipeline-view.component';
import { IntentListComponent } from '../intent-list/intent-list.component';
import { ViewerStateService } from '../services/viewer-state.service';

/**
 * Vista de Intents (ruta `/intents`): carga el estado y compone la lista y el
 * detalle del flujo por fases para el intent seleccionado.
 */
@Component({
  selector: 'app-intents-view',
  standalone: true,
  imports: [IntentListComponent, PipelineViewComponent],
  host: { class: 'block h-full min-h-0' },
  template: `
    <div class="intents-layout grid h-full min-h-0 grid-cols-1 lg:grid-cols-[minmax(17rem,21rem)_minmax(0,1fr)]">
      <app-intent-list
        class="intents-sidebar min-h-0 overflow-hidden border-b border-border bg-panel lg:border-b-0 lg:border-r"
      />
      <app-pipeline-view [embedded]="true" class="min-h-0 overflow-auto bg-panel-2/20" />
    </div>
  `,
})
export class IntentsViewComponent implements OnInit {
  protected readonly state = inject(ViewerStateService);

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
