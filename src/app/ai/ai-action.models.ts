/** C5: instantánea local de una acción; nunca se persiste ni altera C4. */
export interface AiAction {
  readonly id: string;
  readonly kind: 'ask' | 'summarize';
  readonly blockText: string;
  readonly status: 'idle' | 'streaming' | 'done' | 'error';
  readonly path: string;
  readonly quickPrompt?: string;
}
