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
    <section role="group" aria-label="Acciones del bloque seleccionado" data-testid="block-actions">
      <div class="buttons">
        @for (action of actions; track action) {
          <button
            type="button"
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
  styles: `
    section {
      padding: 0.5rem;
      color: #172033;
      background: #f4f7ff;
      border: 1px solid #65778d;
      overflow-wrap: anywhere;
    }
    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    button {
      color: #172033;
      background: #fff;
      border: 1px solid #65778d;
      padding: 0.25rem 0.5rem;
    }
    button:disabled {
      color: #4b5563;
      opacity: 1;
    }
    button:focus-visible {
      outline: 3px solid #1746a2;
      outline-offset: 2px;
    }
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
