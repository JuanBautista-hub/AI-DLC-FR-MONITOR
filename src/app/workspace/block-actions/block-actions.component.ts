import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';

import {
  availableBlockActions,
  createBlockIntent,
  resolveBlock,
  verifyBlock,
  type BlockAction,
  type BlockAiIntent,
  type BlockContext,
  type BlockSource,
} from '../models/block-actions.models';
import type { Invariant } from '../models/workspace.models';

const LABELS: Record<BlockAction, string> = {
  edit: 'Editar',
  ask: 'Preguntar IA',
  summarize: 'Resumir',
  verify: 'Verificar Invariantes',
};

@Component({
  selector: 'aidlc-block-actions',
  standalone: true,
  template: `
    <section
      class="mt-1 rounded-lg border border-border bg-panel p-2 text-[13px] text-ink shadow-sm [overflow-wrap:anywhere]"
      role="group"
      aria-label="Acciones del bloque seleccionado"
      data-testid="block-actions"
    >
      <div class="buttons flex flex-wrap gap-2">
        @for (action of actions; track action) {
          <button
            type="button"
            class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-panel px-2.5 py-1 text-[12px] text-ink transition-colors duration-150 hover:bg-panel-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            [attr.data-testid]="'block-' + action"
            [disabled]="!aiAvailable && (action === 'ask' || action === 'summarize')"
            (click)="activate(action)"
          >
            {{ labels[action] }}
          </button>
        }
      </div>
      @if (!aiAvailable) {
        <p>La integración con IA no está disponible.</p>
      }
      <p role="status" aria-atomic="true" data-testid="block-status">{{ status }}</p>
      @if (results.length) {
        <ul>
          @for (mark of results; track mark.id) {
            <li>Línea {{ mark.line }}: {{ mark.valid ? 'válida' : 'inválida — ' + mark.reason }}</li>
          }
        </ul>
      }
    </section>
  `,
})
export class BlockActionsComponent implements OnChanges {
  @Input({ required: true }) source!: BlockSource;
  @Input({ required: true }) context: BlockContext | null = null;
  @Input() editable = false;
  @Input() aiAvailable = false;
  @Output() readonly edit = new EventEmitter<BlockContext>();
  @Output() readonly ai = new EventEmitter<BlockAiIntent>();

  readonly labels = LABELS;
  actions = availableBlockActions(false);
  status = '';
  results: Invariant[] = [];

  ngOnChanges(): void {
    this.actions = availableBlockActions(this.editable);
    this.status = '';
    this.results = [];
  }

  activate(action: BlockAction): void {
    if (!this.context) return;
    if (action === 'verify') {
      const results = verifyBlock(this.source, this.context);
      if (!results) return;
      this.results = results;
      const valid = this.results.filter((mark) => mark.valid).length;
      this.status = this.results.length
        ? `${valid} válidas, ${this.results.length - valid} inválidas.`
        : 'No hay marcas de invariantes en el bloque.';
    } else if (action === 'edit') {
      if (this.editable && resolveBlock(this.source, this.context.selection)) this.edit.emit(this.context);
    } else if (this.aiAvailable) {
      const intent = createBlockIntent(this.source, this.context, action);
      if (intent) this.ai.emit(intent);
    }
  }
}
