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
  viewChild,
} from '@angular/core';
import { AiActionsService, FrameDeltaBuffer, summaryCanRun, validateAiStreamEvent } from '../ai-actions.service';
import type { AiAction } from '../ai-action.models';
import type { AiSource } from '../ai-actions.service';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { renderMarkdownBlocks, type RenderedMarkdownBlock } from '../../document/models/document-view.models';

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
  host: { class: 'ai-view' },
  template: `
    <div class="ai-toolbar">
      <div class="ai-toolbar-left">
        @if (projectContext; as project) {
          <button
            type="button"
            class="ai-chip-btn"
            data-testid="ai-project-context"
            [class.is-on]="project.enabled"
            [attr.aria-pressed]="project.enabled"
            [disabled]="busy || contextSaving || !token"
            title="Usar documentos del proyecto como contexto"
            (click)="toggleProjectContext()"
          >
            <i class="fa-solid fa-diagram-project" aria-hidden="true"></i>
            Contexto del proyecto: {{ project.enabled ? 'activo' : 'inactivo' }}
          </button>
          <span class="ai-project-name" [title]="project.name">{{ project.name }}</span>
        }
        <details class="ai-context-menu">
          <summary class="ai-chip-btn">
            <i class="fa-solid fa-paperclip" aria-hidden="true"></i>
            Adjuntar contexto
            @if (paths.length) {
              <span class="ai-chip-count">{{ paths.length }}</span>
            }
          </summary>
          <div class="ai-attach-panel">
            <div class="ai-attach-path">
              <code class="current-directory">{{ currentDirectory }}</code>
              <button type="button" class="ai-mini-btn" (click)="goParent()" [disabled]="!canGoParent()">
                <i class="fa-solid fa-arrow-up" aria-hidden="true"></i> Subir
              </button>
              <button type="button" class="ai-mini-btn" (click)="loadDirectory()">
                <i class="fa-solid fa-rotate" aria-hidden="true"></i> Actualizar
              </button>
            </div>
            @if (directoryError) {
              <p role="alert" class="ai-inline-error">{{ directoryError }}</p>
            }
            <ul class="context-entries ai-attach-list">
              @for (entry of entries; track entry.name) {
                <li>
                  @if (entry.dir) {
                    <button type="button" class="ai-entry ai-entry-dir" (click)="openDirectory(entry.name)">
                      <i class="fa-regular fa-folder" aria-hidden="true"></i> {{ entry.name }}
                    </button>
                  } @else if (isSelectableTextFile(entry.name)) {
                    <label class="ai-entry ai-entry-file">
                      <input
                        type="checkbox"
                        [checked]="paths.includes(filePath(entry.name))"
                        (change)="toggleDocument(filePath(entry.name), $event)"
                      />
                      <span>{{ entry.name }}</span>
                    </label>
                  }
                </li>
              } @empty {
                <li class="ai-attach-empty">Sin archivos de texto disponibles.</li>
              }
            </ul>
          </div>
        </details>
      </div>
      <details class="ai-settings">
        <summary class="ai-chip-btn" title="Configuración del proveedor">
          <i class="fa-solid fa-sliders" aria-hidden="true"></i>
          Configuración
          <span class="ai-config-state" [class.is-on]="config?.hasKey">
            {{ config?.hasKey ? 'Clave configurada' : 'Sin clave configurada' }}
          </span>
        </summary>
        <div class="ai-settings-panel">
          <label class="ai-field">
            <span>Proveedor</span>
            <select class="input" [value]="provider" (change)="setProvider($event)" aria-label="Proveedor">
              @for (item of config?.providers ?? []; track item.id) {
                <option [value]="item.id">{{ item.label }}</option>
              }
            </select>
          </label>
          <label class="ai-field">
            <span>Modelo</span>
            <input
              class="input"
              [value]="model"
              (input)="model = inputValue($event)"
              placeholder="Modelo"
              aria-label="Modelo"
            />
          </label>
          <label class="ai-field">
            <span>URL base</span>
            <input
              class="input"
              [value]="baseUrl"
              (input)="baseUrl = inputValue($event)"
              placeholder="URL base"
              aria-label="URL base"
            />
          </label>
          <label class="ai-field">
            <span>Clave API</span>
            <input
              class="input"
              [value]="apiKey"
              (input)="apiKey = inputValue($event)"
              type="password"
              autocomplete="new-password"
              placeholder="Clave (se guarda solo en servidor)"
              aria-label="Clave API"
            />
          </label>
          <div class="ai-settings-actions">
            <span class="ai-note">{{ config?.hasKey ? 'Clave configurada' : 'Sin clave configurada' }}</span>
            <button type="button" class="btn primary ai-save-btn" (click)="saveConfig()">Guardar</button>
          </div>
        </div>
      </details>
    </div>

    @if (confirmContext) {
      <div class="ai-consent">
        <p>
          <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
          El proveedor de IA puede ser externo y recibirá datos del proyecto y fragmentos de documentos relevantes.
        </p>
        <div class="ai-consent-actions">
          <button type="button" class="btn primary" data-testid="ai-context-confirm" (click)="saveProjectContext(true)">
            Activar para este proyecto
          </button>
          <button type="button" class="btn" (click)="confirmContext = false">Cancelar</button>
        </div>
      </div>
    }

    @if (projectContext && !projectContext.enabled) {
      <p class="ai-context-off" data-testid="ai-context-off">
        <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
        Contexto del proyecto inactivo: el asistente solo ve tus mensajes y documentos adjuntos. Actívalo para incluir
        documentos del proyecto.
      </p>
    }

    @if (paths.length) {
      <div class="ai-selected-context">
        <span class="ai-selected-label"><i class="fa-solid fa-paperclip" aria-hidden="true"></i> Contexto adjunto</span>
        <ul class="selected-documents ai-selected-list" aria-label="Documentos seleccionados">
          @for (path of paths; track path) {
            <li class="ai-path-chip">
              <span [title]="path">{{ path }}</span>
              <button type="button" [attr.aria-label]="'Quitar ' + path" title="Quitar" (click)="removeDocument(path)">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </li>
          }
        </ul>
      </div>
    }

    <div #conversation aria-label="Conversación" class="conversation ai-conversation" role="log" tabindex="0">
      @if (!history.length) {
        <div class="ai-welcome">
          <span class="ai-welcome-icon"><i class="fa-solid fa-robot" aria-hidden="true"></i></span>
          <p class="ai-welcome-title">¿En qué puedo ayudarte?</p>
          <p class="ai-welcome-text">
            Pregunta sobre el proyecto o adjunta documentos para dar contexto. Puedes empezar sin documentos.
          </p>
          <div class="ai-suggestions">
            @for (suggestion of suggestions; track suggestion) {
              <button type="button" class="ai-suggestion" (click)="useSuggestion(suggestion)">{{ suggestion }}</button>
            }
          </div>
        </div>
      }
      @for (turn of history; track $index; let last = $last) {
        <article
          class="ai-msg"
          [class.is-user]="turn.role === 'user'"
          [class.is-assistant]="turn.role === 'assistant'"
          [attr.data-role]="turn.role"
        >
          <span class="ai-msg-avatar" aria-hidden="true">
            <i [class]="turn.role === 'user' ? 'fa-solid fa-user' : 'fa-solid fa-robot'"></i>
          </span>
          <div class="ai-msg-body">
            <div class="ai-msg-meta">
              <span class="ai-msg-author">{{ turn.role === 'user' ? 'Tú' : 'Asistente' }}</span>
              @if (turn.role === 'assistant' && last && busy && turn.content) {
                <span class="ai-msg-stream" aria-hidden="true">
                  <span class="ai-typing-dot"></span><span class="ai-typing-dot"></span
                  ><span class="ai-typing-dot"></span>
                </span>
              }
            </div>
            <div class="ai-bubble">
              @if (turn.role === 'assistant') {
                @if (turn.content) {
                  @for (block of blocksFor(turn.content); track $index) {
                    <div class="ai-chat-md" [innerHTML]="block.html"></div>
                  }
                  @if (last && busy) {
                    <span class="ai-caret" aria-hidden="true">▋</span>
                  }
                } @else if (last && busy) {
                  <span class="ai-thinking">
                    <span class="ai-typing-dot"></span><span class="ai-typing-dot"></span
                    ><span class="ai-typing-dot"></span>
                    <span class="ai-thinking-label">Pensando…</span>
                  </span>
                } @else if (!turn.content) {
                  <span class="ai-thinking-label">Sin contenido</span>
                }
              } @else {
                <p class="whitespace-pre-wrap">{{ turn.content }}</p>
              }
            </div>
            @if (turn.sources?.length) {
              <details class="ai-sources" data-testid="ai-sources">
                <summary>
                  <i class="fa-solid fa-link" aria-hidden="true"></i> Fuentes enviadas ({{ turn.sources?.length }})
                </summary>
                <ul>
                  @for (source of turn.sources; track $index) {
                    <li>{{ source.path }} — {{ source.origin === 'manual' ? 'Adjunto' : 'Automática' }}</li>
                  }
                </ul>
              </details>
            }
            @if (turn.noProjectSources) {
              <p class="ai-no-sources">No se encontraron fuentes documentales relevantes.</p>
            }
          </div>
        </article>
      }
    </div>

    @if (error) {
      <div class="ai-error" role="alert">
        <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
        <span class="ai-error-text">{{ error }}</span>
        @if (!busy && retryMessage) {
          <button type="button" class="ai-error-retry" data-testid="ai-retry" (click)="retry()">
            <i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Reintentar
          </button>
        }
      </div>
    }

    <p role="status" aria-live="polite" data-testid="ai-status" class="ai-status-text">
      {{ busy ? 'Generando respuesta…' : error ? 'Respuesta incompleta.' : '' }}
    </p>

    <form (submit)="send($event, draft)" class="composer ai-composer">
      <div class="ai-composer-box">
        <textarea
          class="ai-composer-input"
          #message
          name="prompt"
          aria-label="Mensaje"
          placeholder="Escribe tu mensaje…"
          required
          rows="1"
          [value]="draft"
          (input)="onDraftInput($event)"
          (keydown)="onComposerKeydown($event)"
          data-testid="ai-message"
        ></textarea>
        <div class="ai-composer-actions">
          @if (busy) {
            <button type="button" class="ai-cancel-btn" data-testid="ai-cancel" (click)="cancel()">
              <i class="fa-solid fa-stop" aria-hidden="true"></i> Detener
            </button>
          }
          <button
            type="submit"
            class="ai-send-btn"
            aria-label="Enviar mensaje"
            title="Enviar (Enter)"
            [disabled]="busy || !token || contextSaving"
          >
            @if (busy) {
              <i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i>
            } @else {
              <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
            }
            <span>{{ busy ? 'Enviando…' : 'Enviar' }}</span>
          </button>
        </div>
      </div>
      <p class="ai-composer-hint">Enter para enviar · Mayús+Enter para nueva línea</p>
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
  private readonly conversation = viewChild<ElementRef<HTMLElement>>('conversation');
  private readonly messageInput = viewChild<ElementRef<HTMLTextAreaElement>>('message');
  readonly suggestions = ['Resume los cambios recientes', '¿Qué etapas están pendientes?', 'Explícame este documento'];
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
    this.scrollConversation();
    const deltas = new FrameDeltaBuffer((text) => {
      if (requestId === this.activeRequestId) {
        answer.content += text;
        this.changeDetector.markForCheck();
        this.scrollConversation();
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
      this.scrollConversation();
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
          const input = this.messageInput()?.nativeElement;
          if (input) input.style.height = '';
        }
        this.changeDetector.markForCheck();
        this.scrollConversation();
      }
    }
  }
  protected blocksFor(content: string): RenderedMarkdownBlock[] {
    return renderMarkdownBlocks(content);
  }
  protected onDraftInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.draft = target.value;
    this.resizeComposer(target);
  }
  protected onComposerKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (this.busy || this.contextSaving) return;
    void this.send(new Event('submit'), this.draft);
  }
  protected useSuggestion(text: string): void {
    if (this.busy || this.contextSaving) return;
    this.draft = text;
    setTimeout(() => {
      const input = this.messageInput()?.nativeElement;
      if (!input) return;
      input.focus();
      this.resizeComposer(input);
    }, 0);
  }
  private resizeComposer(target: HTMLTextAreaElement): void {
    target.style.height = 'auto';
    target.style.height = `${Math.min(target.scrollHeight || 22, 160)}px`;
  }
  private scrollConversation(): void {
    setTimeout(() => {
      const element = this.conversation()?.nativeElement;
      if (element) element.scrollTop = element.scrollHeight;
    }, 0);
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
