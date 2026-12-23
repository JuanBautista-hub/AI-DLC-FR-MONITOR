import { HttpClient } from '@angular/common/http';
import {
  afterNextRender,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  effect,
  inject,
} from '@angular/core';
import { AiActionsService, FrameDeltaBuffer, summaryCanRun, validateAiStreamEvent } from '../ai-actions.service';
import type { AiAction } from '../ai-action.models';
import type { AiSource } from '../ai-actions.service';
import { ViewerDataService } from '../../intents/services/viewer-data.service';

interface ProjectContext {
  id: string;
  name: string;
  enabled: boolean;
}

interface AiProvider {
  id: string;
  label: string;
  model: string;
  models: string[];
  baseUrl: string;
  needsKey: boolean;
}
interface AiConfig {
  projectContext?: ProjectContext;
  provider: string;
  model: string;
  baseUrl: string;
  hasKey: boolean;
  providers: AiProvider[];
}
interface Turn {
  sources?: AiSource[];
  noProjectSources?: boolean;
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
    @if (projectContext; as project) {
      <div class="flex flex-wrap items-center gap-2 text-xs">
        <button
          type="button"
          class="btn compact"
          data-testid="ai-project-context"
          [attr.aria-pressed]="project.enabled"
          [disabled]="busy || contextSaving || !token"
          (click)="toggleProjectContext()"
        >
          Contexto del proyecto: {{ project.enabled ? 'activo' : 'inactivo' }}
        </button>
        <span>{{ project.name }}</span>
      </div>
      @if (confirmContext) {
        <div class="rounded-lg border border-border p-2">
          <p>
            El proveedor de IA puede ser externo y recibirá datos del proyecto y fragmentos de documentos relevantes.
          </p>
          <button type="button" class="btn compact" data-testid="ai-context-confirm" (click)="saveProjectContext(true)">
            Activar para este proyecto
          </button>
          <button type="button" class="btn compact" (click)="confirmContext = false">Cancelar</button>
        </div>
      }
    }
    <section aria-label="Documentos de contexto" class="context-card [overflow-wrap:anywhere]">
      <details>
        <summary class="btn compact inline-flex cursor-pointer items-center gap-1 px-2 py-1 text-[0.75rem]">
          <i class="fa-solid fa-paperclip" aria-hidden="true"></i> Adjuntar contexto
          @if (paths.length) {
            <span>({{ paths.length }})</span>
          }
        </summary>
        <div class="mt-2 rounded-lg border border-border p-2.5">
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
        </div>
      </details>
      @if (paths.length) {
        <ul
          class="selected-documents mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-auto"
          aria-label="Documentos seleccionados"
        >
          @for (path of paths; track path) {
            <li class="flex max-w-full items-center gap-2 rounded-full border border-border px-2 py-1 text-[0.75rem]">
              <span>{{ path }}</span><button
                class="cursor-pointer"
                type="button"
                [attr.aria-label]="'Quitar ' + path"
                (click)="removeDocument(path)"
              >
                ×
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
          @if (turn.sources?.length) {
            <details class="mt-2 text-xs" data-testid="ai-sources">
              <summary>Fuentes enviadas ({{ turn.sources?.length }})</summary>
              <ul>
                @for (source of turn.sources; track $index) {
                  <li>{{ source.path }} — {{ source.origin === 'manual' ? 'Adjunto' : 'Automática' }}</li>
                }
              </ul>
            </details>
          }
          @if (turn.noProjectSources) {
            <p class="mt-2 text-xs text-dim">No se encontraron fuentes documentales relevantes.</p>
          }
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
        [disabled]="busy || !token || contextSaving"
      >
        <i class="fa-regular fa-paper-plane" aria-hidden="true"></i>
        {{ busy ? 'Enviando…' : 'Enviar' }}
      </button>
    </form>
  `,
})
export class AiViewComponent {
  projectContext?: ProjectContext;
  confirmContext = false;
  contextSaving = false;
  private projectRevision = 0;
  private readonly http = inject(HttpClient);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly aiActions = inject(AiActionsService);
  private readonly viewerData = inject(ViewerDataService);
  private previousSpace = '';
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
  private activeSpace(): string {
    const service = this.viewerData as { activeSpace?: () => string };
    return typeof service.activeSpace === 'function' ? service.activeSpace() : 'default';
  }

  private spaceParams(extra: Record<string, string> = {}): Record<string, string> {
    const space = this.activeSpace();
    return space && space !== 'default' ? { ...extra, space } : extra;
  }

  constructor() {
    const onProjectChanged = () => this.refreshProjectContext();
    window.addEventListener('viewer-project-changed', onProjectChanged);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('viewer-project-changed', onProjectChanged));
    effect(() => {
      const space = this.activeSpace();
      if (this.previousSpace && space !== this.previousSpace) this.refreshProjectContext();
      this.previousSpace = space;
    });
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
        if (this.projectRevision === 0) this.projectContext = r.config.projectContext;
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
    this.http.get<{ token: string; space: string }>('/api/overview', { params: this.spaceParams() }).subscribe({
      next: (r) => {
        this.token = r.token || '';
        this.currentDirectory = `spaces/${r.space || this.activeSpace() || 'default'}`;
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
  toggleProjectContext(): void {
    if (this.projectContext?.enabled) this.saveProjectContext(false);
    else this.confirmContext = !this.confirmContext;
  }

  saveProjectContext(enabled: boolean): void {
    const projectId = this.projectContext?.id;
    const revision = this.projectRevision;
    if (!projectId || !this.token || this.contextSaving || (enabled && !this.confirmContext)) return;
    this.contextSaving = true;
    this.confirmContext = false;
    this.http
      .post<{ projectContext: ProjectContext }>(
        '/api/ai/project-context',
        { projectId, enabled },
        {
          headers: { 'x-viewer-token': this.token },
        },
      )
      .subscribe({
        next: ({ projectContext }) => {
          if (this.projectRevision !== revision) return;
          this.contextSaving = false;
          if (this.projectContext?.id === projectId) this.projectContext = projectContext;
          this.changeDetector.markForCheck();
        },
        error: (error) => {
          if (this.projectRevision !== revision) return;
          this.contextSaving = false;
          if (error.status === 409) this.refreshProjectContext();
          this.fail(error);
          this.changeDetector.markForCheck();
        },
      });
  }

  private refreshProjectContext(): void {
    const revision = ++this.projectRevision;
    this.cancel();
    this.history = [];
    this.paths = [];
    this.entries = [];
    this.currentDirectory = '';
    this.draft = '';
    this.error = '';
    this.retryMessage = '';
    if (this.blockIntent) this.aiActions.clear(this.blockIntent);
    this.blockIntent = null;
    this.pendingSummary = null;
    this.confirmContext = false;
    this.contextSaving = true;
    this.http.get<{ config: AiConfig }>('/api/ai/config').subscribe({
      next: ({ config }) => {
        if (this.projectRevision !== revision) return;
        this.projectContext = config.projectContext;
        this.contextSaving = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        if (this.projectRevision !== revision) return;
        this.contextSaving = false;
        this.fail(error);
        this.changeDetector.markForCheck();
      },
    });
    this.http.get<{ space: string }>('/api/overview', { params: this.spaceParams() }).subscribe({
      next: ({ space }) => {
        if (this.projectRevision !== revision) return;
        this.currentDirectory = `spaces/${space || this.activeSpace() || 'default'}`;
        this.loadDirectory();
      },
      error: (error) => this.fail(error),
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
    const revision = this.projectRevision;
    const directory = this.currentDirectory;
    this.http.get<{ items: DirectoryEntry[] }>('/api/ls', { params: { path: directory } }).subscribe({
      next: (r) => {
        if (revision === this.projectRevision && directory === this.currentDirectory) this.entries = r.items || [];
      },
      error: (e) => {
        if (revision !== this.projectRevision || directory !== this.currentDirectory) return;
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
    if (!message || this.busy || this.contextSaving) return;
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
          ...(this.activeSpace() !== 'default' ? { space: this.activeSpace() } : {}),
          ...(this.projectContext && {
            projectId: this.projectContext.id,
            useProjectContext: this.projectContext.enabled && (!action || !!action.quickPrompt),
          }),
        }),
      });
      if (requestId !== this.activeRequestId) {
        await response.body?.cancel();
        return;
      }
      if (!response.ok) {
        const body = await response.json();
        if (response.status === 409 && this.projectContext) {
          this.refreshProjectContext();
          this.error = 'El proyecto cambió. Escribe una nueva consulta para el proyecto actual.';
          return;
        }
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
          const raw = JSON.parse(line.slice(5).trim());
          if (requestId !== this.activeRequestId) continue;
          if (terminal) throw new Error('El stream envió eventos después del terminal.');
          const validated = validateAiStreamEvent(raw, started);
          const data = validated.event;
          started = validated.started;
          if (data.type === 'start') {
            answer.sources = data.sources;
            answer.noProjectSources = data.noProjectSources;
            if (action) this.aiActions.update(action.id, 'streaming');
            this.changeDetector.markForCheck();
          }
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
