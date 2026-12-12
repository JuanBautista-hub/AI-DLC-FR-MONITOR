import { HttpClient } from '@angular/common/http';
import { Component, inject } from '@angular/core';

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
  styleUrl: './ai-view.component.css',
  template: `
    <details class="provider-settings">
      <summary>Configuración del proveedor</summary>
      <div class="provider-fields">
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
          class="btn"
          (click)="saveConfig()"
        >
          Guardar
        </button>
      </div>
    </details>
    <section aria-label="Documentos de contexto" class="context-card">
      <h3>Documentos de contexto (opcional)</h3>
      <div class="flex flex-wrap items-center gap-2">
        <code class="current-directory">{{ currentDirectory }}</code>
        <button class="btn compact" type="button" (click)="goParent()" [disabled]="!canGoParent()">
          <i class="fa-solid fa-arrow-up" aria-hidden="true"></i> Subir
        </button>
        <button class="btn compact" type="button" (click)="loadDirectory()">
          <i class="fa-solid fa-rotate" aria-hidden="true"></i> Actualizar
        </button>
      </div>
      @if (directoryError) {
        <p role="alert" class="text-red-600">{{ directoryError }}</p>
      }
      <ul class="context-entries">
        @for (entry of entries; track entry.name) {
          <li>
            @if (entry.dir) {
              <button class="btn compact folder" type="button" (click)="openDirectory(entry.name)">
                <i class="fa-regular fa-folder" aria-hidden="true"></i> {{ entry.name }}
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
      <p class="context-count">{{ paths.length }} documento(s) seleccionado(s)</p>
      @if (paths.length) {
        <ul class="selected-documents" aria-label="Documentos seleccionados">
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
    <div aria-label="Conversación" class="conversation" role="log" tabindex="0">
      @if (!history.length) {
        <p class="text-sm text-dim">Tu conversación aparecerá aquí. Puedes comenzar sin documentos.</p>
      }
      @for (turn of history; track $index) {
        <article class="rounded-lg border border-border bg-panel p-3 break-words" [attr.data-role]="turn.role">
          <strong>{{ turn.role === 'user' ? 'Tú' : 'Asistente' }}</strong>
          <p class="whitespace-pre-wrap">{{ turn.content }}</p>
        </article>
      }
    </div>
    @if (error) {
      <p role="alert" class="text-red-600">{{ error }}</p>
    }
    <form (submit)="send($event, message.value)" class="composer">
      <textarea #message name="prompt" aria-label="Mensaje" placeholder="Escribe tu mensaje" required></textarea>
      <button type="submit" class="btn primary compact" [disabled]="busy || !token">
        <i class="fa-regular fa-paper-plane" aria-hidden="true"></i>
        {{ busy ? 'Enviando…' : 'Enviar' }}
      </button>
    </form>
  `,
})
export class AiViewComponent {
  private readonly http = inject(HttpClient);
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
  constructor() {
    this.http.get<{ config: AiConfig }>('/api/ai/config').subscribe({
      next: (r) => {
        this.config = r.config;
        this.provider = r.config.provider;
        this.model = r.config.model;
        this.baseUrl = r.config.baseUrl;
      },
      error: (e) => this.fail(e),
    });
    this.http.get<{ token: string; space: string }>('/api/overview').subscribe({
      next: (r) => {
        this.token = r.token || '';
        this.currentDirectory = `spaces/${r.space || 'default'}`;
        this.loadDirectory();
      },
      error: (e) => this.fail(e),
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
    this.error = '';
    this.busy = true;
    this.history.push({ role: 'user', content: message });
    const answer: Turn = { role: 'assistant', content: '' };
    this.history.push(answer);
    try {
      const response = await fetch('/api/ai/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-viewer-token': this.token },
        body: JSON.stringify({
          prompt: message,
          paths: this.paths,
          provider: this.provider,
          model: this.model,
          baseUrl: this.baseUrl,
          history: this.history.slice(0, -2),
        }),
      });
      if (!response.ok) {
        const body = await response.json();
        throw new Error(body.error || 'No se pudo iniciar el análisis.');
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error('El servidor no devolvió el stream de respuesta.');
      const decoder = new TextDecoder();
      let buffer = '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() || '';
        for (const frame of frames) {
          const line = frame.split('\n').find((part) => part.startsWith('data:'));
          if (!line) continue;
          const data = JSON.parse(line.slice(5).trim());
          if (data.type === 'delta') answer.content += data.text;
          else if (data.type === 'error') throw new Error(data.error);
        }
      }
    } catch (e) {
      this.history.pop();
      this.history.pop();
      this.history.push({ role: 'user', content: message });
      this.fail(e);
    } finally {
      this.busy = false;
    }
  }
  private fail(error: unknown): void {
    const e = error as { error?: { error?: string }; message?: string };
    this.error = e.error?.error || e.message || 'Error de comunicación con IA.';
  }
}
