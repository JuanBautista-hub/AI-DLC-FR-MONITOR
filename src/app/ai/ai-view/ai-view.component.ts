import { HttpClient } from '@angular/common/http';
import { afterNextRender, ChangeDetectorRef, Component, ElementRef, Injector, effect, inject } from '@angular/core';
import { AiActionsService, FrameDeltaBuffer, summaryCanRun, validateAiStreamEvent } from '../ai-actions.service';
import type { AiAction } from '../ai-action.models';

interface AiProvider {
  id: string;
  label: string;
  model: string;
  models: string[];
  baseUrl: string;
  needsKey: boolean;
}
interface AiConfig {
  provider: string;
  model: string;
  baseUrl: string;
  hasKey: boolean;
  providers: AiProvider[];
}
interface Turn {
  role: 'user' | 'assistant';
  content: string;
}
interface DirectoryEntry {
  name: string;
  dir: boolean;
}
@Component({
  selector: 'app-ai-view',
  standalone: true,
  host: { class: 'flex min-h-0 flex-1 flex-col gap-3.5 overflow-auto p-3.5 text-[0.8125rem]' },
  template: `
    <details
      class="provider-settings rounded-lg border border-border bg-[color-mix(in_srgb,var(--color-panel-2)_55%,var(--color-panel))] p-2.5 [overflow-wrap:anywhere]"
    >
      <summary class="cursor-pointer font-semibold">Configuración del proveedor</summary>
      <div class="provider-fields mt-2.5 grid grid-cols-[minmax(0,1fr)] gap-2">
        <select class="input" [value]="provider" (change)="setProvider($event)" aria-label="Proveedor">
          @for (item of config?.providers ?? []; track item.id) {
            <option [value]="item.id">{{ item.label }}</option>
          }
        </select>
        <input
          class="input"
          [value]="model"
          (input)="model = inputValue($event)"
          placeholder="Modelo"
          aria-label="Modelo"
        /><input
          class="input"
          [value]="baseUrl"
          (input)="baseUrl = inputValue($event)"
          placeholder="URL base"
          aria-label="URL base"
        />
        <input
          class="input"
          [value]="apiKey"
          (input)="apiKey = inputValue($event)"
          type="password"
          autocomplete="new-password"
          placeholder="Clave (se guarda solo en servidor)"
          aria-label="Clave API"
        />
        <span>{{ config?.hasKey ? 'Clave configurada' : 'Sin clave configurada' }}</span><button
          class="btn justify-self-start"
          (click)="saveConfig()"
        >
          Guardar
        </button>
      </div>
    </details>
    <section
      aria-label="Documentos de contexto"
      class="context-card rounded-lg border border-border p-2.5 [overflow-wrap:anywhere]"
    >
      <h3 class="mb-1.5 font-semibold">Documentos de contexto (opcional)</h3>
      <div class="flex flex-wrap items-center gap-2">
        <code class="current-directory min-w-0 flex-[1_1_9rem] text-[0.75rem]">{{ currentDirectory }}</code>
        <button
          class="btn compact px-2 py-1 text-[0.75rem] disabled:cursor-not-allowed disabled:opacity-55"
          type="button"
          (click)="goParent()"
          [disabled]="!canGoParent()"
        >
          <i class="fa-solid fa-arrow-up" aria-hidden="true"></i> Subir
        </button>
        <button class="btn compact px-2 py-1 text-[0.75rem]" type="button" (click)="loadDirectory()">
          <i class="fa-solid fa-rotate" aria-hidden="true"></i> Actualizar
        </button>
      </div>
      @if (directoryError) {
        <p role="alert" class="text-red-600">{{ directoryError }}</p>
      }
      <ul class="context-entries mt-1.5 flex max-h-32 flex-wrap items-center gap-1.5 overflow-auto">
        @for (entry of entries; track entry.name) {
          <li class="max-w-full">
            @if (entry.dir) {
              <button
                class="btn compact folder rounded-full px-2 py-1 text-[0.75rem]"
                type="button"
                (click)="openDirectory(entry.name)"
              >
                <i class="fa-regular fa-folder text-yellow" aria-hidden="true"></i> {{ entry.name }}
              </button>
            } @else if (isSelectableTextFile(entry.name)) {
              <label class="flex items-center gap-2">
                <input
                  type="checkbox"
                  [checked]="paths.includes(filePath(entry.name))"
                  (change)="toggleDocument(filePath(entry.name), $event)"
                />
                {{ entry.name }}
              </label>
            }
          </li>
        }
      </ul>
      <p class="context-count mt-1.5 text-[0.75rem] text-dim">{{ paths.length }} documento(s) seleccionado(s)</p>
      @if (paths.length) {
        <ul class="selected-documents max-h-32 overflow-auto" aria-label="Documentos seleccionados">
          @for (path of paths; track path) {
            <li class="flex items-center gap-2">
              <span>{{ path }}</span><button
                class="btn"
                type="button"
                [attr.aria-label]="'Quitar ' + path"
                (click)="removeDocument(path)"
              >
                Quitar
              </button>
            </li>
          }
        </ul>
      }
    </section>
    <div
      aria-label="Conversación"
      class="conversation min-h-0 flex-[1_0_7rem] overflow-auto rounded-lg border border-border bg-panel-2 p-3.5 [overflow-wrap:anywhere]"
      role="log"
      tabindex="0"
    >
      @if (!history.length) {
        <p class="text-sm text-dim">Tu conversación aparecerá aquí. Puedes comenzar sin documentos.</p>
      }
      @for (turn of history; track $index) {
        <article
          class="rounded-lg border border-border bg-panel p-3 break-words not-first:mt-2"
          [attr.data-role]="turn.role"
        >
          <strong>{{ turn.role === 'user' ? 'Tú' : 'Asistente' }}</strong>
          <p class="whitespace-pre-wrap">{{ turn.content }}</p>
        </article>
      }
    </div>
    @if (error) {
      <p role="alert" class="text-red-600">{{ error }}</p>
    }
    <p role="status" aria-live="polite" data-testid="ai-status">
      {{ busy ? 'Generando respuesta…' : error ? 'Respuesta incompleta.' : '' }}
    </p>
    @if (busy) {
      <button type="button" class="btn compact px-2 py-1 text-[0.75rem]" data-testid="ai-cancel" (click)="cancel()">
        Cancelar
      </button>
    }
    @if (!busy && retryMessage && error) {
      <button type="button" class="btn compact px-2 py-1 text-[0.75rem]" data-testid="ai-retry" (click)="retry()">
        Reintentar
      </button>
    }
    <form
      (submit)="send($event, draft)"
      class="composer grid gap-1 rounded-lg border border-border bg-[color-mix(in_srgb,var(--color-panel-2)_55%,var(--color-panel))] p-2.5 [overflow-wrap:anywhere]"
    >
      <textarea
        class="max-h-32 min-h-11 w-full resize-y"
        #message
        name="prompt"
        aria-label="Mensaje"
        placeholder="Escribe tu mensaje"
        required
        [value]="draft"
        (input)="draft = inputValue($event)"
        data-testid="ai-message"
      ></textarea>
      <button
        type="submit"
        class="btn primary compact justify-self-end px-2 py-1 text-[0.75rem] disabled:cursor-not-allowed disabled:opacity-55"
        [disabled]="busy || !token"
      >
        <i class="fa-regular fa-paper-plane" aria-hidden="true"></i>
        {{ busy ? 'Enviando…' : 'Enviar' }}
      </button>
    </form>
  `,
})
export class AiViewComponent {
  private readonly http = inject(HttpClient);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly aiActions = inject(AiActionsService);
  private blockIntent: AiAction | null = null;
  private consumedId = '';
  retryMessage = '';
  private cancelRequest: (() => void) | null = null;
  config: AiConfig | null = null;
  provider = '';
  model = '';
  baseUrl = '';
  apiKey = '';
  token = '';
  error = '';
  busy = false;
  currentDirectory = '';
  entries: DirectoryEntry[] = [];
  directoryError = '';
  paths: string[] = [];
  history: Turn[] = [];
  draft = '';
  private activeRequestId = 0;
  private abortController: AbortController | null = null;
  private configLoaded = false;
  private tokenLoaded = false;
  private pendingSummary: AiAction | null = null;
  private readonly summaryInstruction = 'Resume el siguiente bloque de Markdown:\n\n';
  constructor() {
    effect(() => {
      const intent = this.aiActions.pendingIntent();
      if (!intent || intent.id === this.consumedId) return;
      this.consumedId = intent.id;
      this.blockIntent = intent;
      this.retryMessage = '';
      this.error = '';
      afterNextRender(
        () => {
          const panel = this.element.nativeElement.closest('#assistant-panel');
          const target =
            intent.kind === 'ask'
              ? this.element.nativeElement.querySelector<HTMLElement>('textarea')
              : panel?.querySelector<HTMLElement>('#assistant-title');
          target?.focus();
        },
        { injector: this.injector },
      );
      if (intent.kind === 'ask') {
        this.draft = intent.quickPrompt ?? '';
        return;
      }
      this.pendingSummary = intent;
      this.runPendingSummary();
    });
    this.http.get<{ config: AiConfig }>('/api/ai/config').subscribe({
      next: (r) => {
        this.config = r.config;
        this.provider = r.config.provider;
        this.model = r.config.model;
        this.baseUrl = r.config.baseUrl;
        this.configLoaded = true;
        this.runPendingSummary();
      },
      error: (e) => {
        this.configLoaded = true;
        this.fail(e);
        this.rejectPendingSummary('No se pudo cargar la configuración del proveedor.');
      },
    });
    this.http.get<{ token: string; space: string }>('/api/overview').subscribe({
      next: (r) => {
        this.token = r.token || '';
        this.currentDirectory = `spaces/${r.space || 'default'}`;
        this.tokenLoaded = true;
        this.runPendingSummary();
        this.loadDirectory();
      },
      error: (e) => {
        this.tokenLoaded = true;
        this.fail(e);
        this.rejectPendingSummary('No se pudo cargar la autorización del asistente.');
      },
    });
  }
  inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }
  setProvider(event: Event): void {
    this.provider = (event.target as HTMLSelectElement).value;
    this.providerChanged();
  }
  providerChanged(): void {
    const selected = this.config?.providers.find((p) => p.id === this.provider);
    if (selected) {
      this.model = selected.model;
      this.baseUrl = selected.baseUrl;
    }
  }
  canGoParent(): boolean {
    return this.currentDirectory.split('/').filter(Boolean).length > 1;
  }
  goParent(): void {
    if (!this.canGoParent()) return;
    this.currentDirectory = this.currentDirectory.split('/').slice(0, -1).join('/');
    this.loadDirectory();
  }
  openDirectory(name: string): void {
    this.currentDirectory = `${this.currentDirectory}/${name}`;
    this.loadDirectory();
  }
  loadDirectory(): void {
    if (!this.currentDirectory) return;
    this.directoryError = '';
    this.http.get<{ items: DirectoryEntry[] }>('/api/ls', { params: { path: this.currentDirectory } }).subscribe({
      next: (r) => (this.entries = r.items || []),
      error: (e) => {
        this.entries = [];
        this.directoryError = e.error?.error || e.message || 'No se pudo listar la carpeta.';
      },
    });
  }
  isTextFile(name: string): boolean {
    if (/^\.env(?:\.|$)/i.test(name)) return false;
    return new Set([
      '.md',
      '.markdown',
      '.txt',
      '.json',
      '.yml',
      '.yaml',
      '.csv',
      '.tsv',
      '.xml',
      '.html',
      '.htm',
      '.css',
      '.js',
      '.mjs',
      '.cjs',
      '.ts',
      '.tsx',
      '.jsx',
      '.sql',
      '.sh',
      '.ps1',
      '.py',
    ]).has(name.slice(name.lastIndexOf('.')).toLowerCase());
  }
  isSelectableTextFile(name: string): boolean {
    return this.isTextFile(name) && !/^\.env(?:\.|$)/i.test(name);
  }
  filePath(name: string): string {
    return `${this.currentDirectory}/${name}`;
  }
  toggleDocument(path: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.paths = checked ? [...new Set([...this.paths, path])] : this.paths.filter((item) => item !== path);
  }
  removeDocument(path: string): void {
    this.paths = this.paths.filter((item) => item !== path);
  }
  saveConfig(): void {
    this.http
      .post<{ config: AiConfig }>(
        '/api/ai/config',
        { provider: this.provider, model: this.model, baseUrl: this.baseUrl, apiKey: this.apiKey },
        { headers: { 'x-viewer-token': this.token } },
      )
      .subscribe({
        next: (r) => {
          this.config = r.config;
          this.apiKey = '';
          this.error = '';
        },
        error: (e) => this.fail(e),
      });
  }
  async send(event: Event, text: string): Promise<void> {
    event.preventDefault();
    const message = text.trim();
    if (!message || this.busy) return;
    if (!this.token || !this.provider || !this.model) {
      this.error = 'IA no configurada. Configura el proveedor y la autorización del asistente.';
      return;
    }
    const action = this.blockIntent;
    this.error = '';
    this.busy = true;
    this.aiActions.active.set(true);
    this.retryMessage = message;
    const requestId = ++this.activeRequestId;
    const controller = new AbortController();
    this.abortController = controller;
    this.history.push({ role: 'user', content: message });
    const answer: Turn = { role: 'assistant', content: '' };
    this.history.push(answer);
    const deltas = new FrameDeltaBuffer((text) => {
      if (requestId === this.activeRequestId) {
        answer.content += text;
        this.changeDetector.markForCheck();
      }
    });
    this.cancelRequest = () => {
      deltas.flush();
      ++this.activeRequestId;
      controller.abort();
      this.error = 'Solicitud cancelada; la respuesta parcial está incompleta.';
      if (answer.content) answer.content += '\n\n[Respuesta incompleta]';
      if (action) this.aiActions.update(action.id, 'error');
      this.busy = false;
      this.aiActions.active.set(false);
      this.abortController = null;
      this.cancelRequest = null;
      this.changeDetector.markForCheck();
    };
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-viewer-token': this.token },
        signal: controller.signal,
        body: JSON.stringify({
          prompt:
            action?.kind === 'ask' && !action.quickPrompt
              ? `Responde la pregunta "${message}" usando únicamente este bloque de Markdown como contexto:\n\n${action.blockText}`
              : message,
          paths: action ? [] : this.paths,
          provider: this.provider,
          model: this.model,
          baseUrl: this.baseUrl,
          history: action ? [] : this.history.slice(0, -2),
        }),
      });
      if (requestId !== this.activeRequestId) {
        await response.body?.cancel();
        return;
      }
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.detail || body.error || 'No se pudo iniciar el análisis.');
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error('El servidor no devolvió el stream de respuesta.');
      const decoder = new TextDecoder();
      let buffer = '';
      let terminal = false;
      let started = false;
      while (true) {
        const { value, done } = await reader.read();
        if (requestId !== this.activeRequestId) {
          await reader.cancel();
          return;
        }
        if (done) {
          if (!terminal) throw new Error('El stream se cerró sin un evento terminal.');
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';
        for (const frame of frames) {
          const line = frame.split('\n').find((part) => part.startsWith('data:'));
          if (!line) continue;
          const data = JSON.parse(line.slice(5).trim());
          if (requestId !== this.activeRequestId) continue;
          if (terminal) throw new Error('El stream envió eventos después del terminal.');
          const validated = validateAiStreamEvent(data, started);
          started = validated.started;
          if (data.type === 'start' && action) this.aiActions.update(action.id, 'streaming');
          if (data.type === 'delta') {
            deltas.enqueue(data.text);
          } else if (data.type === 'done') {
            deltas.flush();
            terminal = true;
            if (action) this.aiActions.update(action.id, 'done');
          } else if (data.type === 'aborted') {
            deltas.flush();
            terminal = true;
            throw new Error('La solicitud fue cancelada antes de completarse.');
          } else if (data.type === 'error') {
            deltas.flush();
            terminal = true;
            throw new Error(data.error);
          }
        }
        if (terminal) {
          await reader.cancel();
          break;
        }
      }
    } catch (e) {
      if (requestId === this.activeRequestId) {
        deltas.flush();
        const aborted = controller.signal.aborted;
        controller.abort();
        if (aborted) this.error = 'Solicitud cancelada; la respuesta parcial está incompleta.';
        else this.fail(e);
        if (answer.content) answer.content += '\n\n[Respuesta incompleta]';
        if (action) this.aiActions.update(action.id, 'error');
      }
    } finally {
      if (requestId === this.activeRequestId) {
        this.busy = false;
        this.abortController = null;
        this.cancelRequest = null;
        this.aiActions.active.set(false);
        if (!this.error) {
          if (this.blockIntent?.id === action?.id) this.blockIntent = null;
          this.retryMessage = '';
          this.draft = '';
        }
        this.changeDetector.markForCheck();
      }
    }
  }
  cancel(): void {
    this.cancelRequest?.();
  }
  retry(): void {
    if (this.busy || !this.retryMessage) return;
    const message = this.retryMessage;
    const action = this.blockIntent;
    if (action) {
      this.aiActions.clear(action);
      if (!this.aiActions.request(action, this.aiActions.trigger)) return;
      this.blockIntent = this.aiActions.pendingIntent();
      this.consumedId = this.blockIntent!.id;
    }
    void this.send(new Event('submit'), message);
  }
  private runPendingSummary(): void {
    if (!this.pendingSummary || !this.configLoaded || !this.tokenLoaded || this.busy) return;
    if (
      !summaryCanRun(this.pendingSummary, this.configLoaded, this.tokenLoaded, this.token, this.provider, this.model)
    ) {
      this.rejectPendingSummary('IA no configurada. Configura un proveedor de IA y su autorización antes de resumir.');
      return;
    }
    const intent = this.pendingSummary;
    this.pendingSummary = null;
    void this.send(new Event('submit'), this.summaryInstruction + intent.blockText);
  }
  private rejectPendingSummary(message: string): void {
    if (!this.pendingSummary) return;
    this.error = message;
    this.aiActions.update(this.pendingSummary.id, 'error');
    this.retryMessage = this.summaryInstruction + this.pendingSummary.blockText;
    this.pendingSummary = null;
  }
  private fail(error: unknown): void {
    const e = error as { error?: { error?: string }; message?: string };
    this.error = e.error?.error || e.message || 'Error de comunicación con IA.';
  }
}
