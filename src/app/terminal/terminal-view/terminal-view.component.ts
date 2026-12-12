import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FitAddon } from '@xterm/addon-fit';
import { Terminal } from '@xterm/xterm';
import { firstValueFrom } from 'rxjs';

interface AgentInfo {
  available: boolean;
  running: boolean;
  cwd: string;
  ptyError?: string;
}
@Component({
  selector: 'app-terminal-view',
  standalone: true,
  imports: [RouterLink],
  styleUrl: './terminal-view.component.css',
  template: `
    <section class="terminal-page" aria-labelledby="terminal-heading">
      <div class="intro">
        <a routerLink="/project" class="workspace-link">
          <i class="fa-regular fa-folder" aria-hidden="true"></i> Espacio de trabajo
          <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
        </a>
        <h1 id="terminal-heading">Terminal del agente</h1>
        <p>Ejecuta comandos en la raíz activa del proyecto.</p>
      </div>

      <div #panel class="terminal-panel" (fullscreenchange)="expanded = panel.matches(':fullscreen')">
        <div class="toolbar">
          <div class="session-meta">
            <p class="status" [attr.data-state]="sessionState" role="status">Estado: {{ sessionLabel }}</p>
            @if (info?.cwd; as cwd) {
              <div class="directory">
                <i class="fa-regular fa-folder" aria-hidden="true"></i>
                <span class="directory-path" [title]="cwd">{{ cwd }}</span>
                <button
                  type="button"
                  class="tool"
                  aria-label="Copiar ruta"
                  [title]="pathCopied ? 'Ruta copiada' : 'Copiar ruta'"
                  (click)="copyPath(cwd)"
                >
                  <i [class]="pathCopied ? 'fa-solid fa-check' : 'fa-regular fa-copy'" aria-hidden="true"></i>
                </button>
                <span class="sr-only" aria-live="polite">{{ pathCopied ? 'Ruta copiada' : '' }}</span>
              </div>
            }
          </div>
          <div class="actions-group">
            <button
              type="button"
              class="btn primary"
              data-testid="start-terminal"
              (click)="start()"
              [disabled]="!info?.available || !!info?.running || !token || starting || stopping"
            >
              <i class="fa-solid fa-play" aria-hidden="true"></i> {{ starting ? 'Iniciando…' : 'Iniciar terminal' }}
            </button>
            <button
              type="button"
              class="btn"
              data-testid="stop-terminal"
              (click)="stop()"
              [disabled]="!info?.running || starting || stopping"
            >
              <i class="fa-solid fa-stop" aria-hidden="true"></i> {{ stopping ? 'Deteniendo…' : 'Detener' }}
            </button>
            <div class="tools" role="group" aria-label="Herramientas de la terminal">
              <a routerLink="/project" class="tool" aria-label="Configurar proyecto" title="Configurar proyecto">
                <i class="fa-solid fa-gear" aria-hidden="true"></i>
              </a>
              <button type="button" class="tool" aria-label="Limpiar salida" title="Limpiar salida" (click)="clear()">
                <i class="fa-solid fa-eraser" aria-hidden="true"></i>
              </button>
              @if (fullscreenAvailable) {
                <button
                  type="button"
                  class="tool"
                  [attr.aria-label]="expanded ? 'Salir de pantalla completa' : 'Pantalla completa'"
                  [title]="expanded ? 'Salir de pantalla completa' : 'Pantalla completa'"
                  (click)="toggleFullscreen(panel)"
                >
                  <i [class]="expanded ? 'fa-solid fa-compress' : 'fa-solid fa-expand'" aria-hidden="true"></i>
                </button>
              }
            </div>
          </div>
        </div>

        @if (info && !info.available) {
          <p role="alert" class="notice warning">
            PTY no disponible: {{ info.ptyError || 'node-pty no está instalado' }}
          </p>
        }
        @if (error) {
          <p role="alert" class="notice">{{ error }}</p>
        }

        <div class="console">
          <div class="console-bar">
            <span class="window-lights" aria-hidden="true"></span>
            <span class="console-tab">
              <i class="fa-solid fa-terminal" aria-hidden="true"></i> terminal ({{ sessionLabel.toLowerCase() }})
            </span>
          </div>
          <div class="console-body">
            <div
              #terminalHost
              class="terminal-host h-[clamp(15rem,42.5vh,34rem)]"
              aria-label="Salida de terminal"
            ></div>
            @if (sessionState === 'stopped' && !output) {
              <div class="console-preview mono">
                <p>AI-DLC Agent Terminal [Detenida]</p>
                @if (info?.cwd; as cwd) {
                  <p>Directorio: {{ cwd }}</p>
                }
                <p class="preview-message">Terminal detenida. Haz clic en «Iniciar terminal» para activar la sesión.</p>
                <span aria-hidden="true">&gt; _</span>
              </div>
              <p class="console-hint" aria-hidden="true">Presiona «Iniciar terminal» para comenzar</p>
            }
          </div>
        </div>
        <p class="terminal-help">
          <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
          Haz clic en la terminal para escribir. El tamaño se adapta a la ventana.
        </p>
      </div>
    </section>
  `,
})
export class TerminalViewComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  @ViewChild('terminalHost', { static: true }) private terminalHost!: ElementRef<HTMLElement>;
  private terminal?: Terminal;
  private fit?: FitAddon;
  private resizeObserver?: ResizeObserver;
  info: AgentInfo | null = null;
  output = '';
  error = '';
  protected token = '';
  protected starting = false;
  protected stopping = false;
  protected pathCopied = false;
  protected expanded = false;
  protected readonly fullscreenAvailable = document.fullscreenEnabled;
  private copyTimer?: ReturnType<typeof setTimeout>;
  private events?: EventSource;
  private inputQueue: Promise<void> = Promise.resolve();
  private destroyed = false;
  protected get sessionState(): 'stopped' | 'running' | 'unavailable' | 'loading' {
    if (!this.info) return 'loading';
    if (!this.info.available) return 'unavailable';
    return this.info.running ? 'running' : 'stopped';
  }
  protected get sessionLabel(): string {
    return {
      stopped: 'Detenida',
      running: 'En ejecución',
      unavailable: 'No disponible',
      loading: this.error ? 'Sin conexión' : 'Conectando…',
    }[this.sessionState];
  }
  ngOnInit(): void {
    this.terminal = new Terminal({
      convertEol: true,
      cursorBlink: true,
      scrollback: 5000,
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      fontSize: 13,
      theme: { background: '#0e1118', foreground: '#f3f5fa', cursor: '#f3f5fa' },
    });
    this.fit = new FitAddon();
    this.terminal.loadAddon(this.fit);
    this.terminal.open(this.terminalHost.nativeElement);
    this.fit.fit();
    this.terminal.onData((data) => {
      if (this.info?.running && !this.stopping) void this.queueInput(data).catch((e) => this.fail(e));
    });
    this.terminal.onResize(({ cols, rows }) => {
      if (this.info?.running)
        this.http
          .post('/api/agent/resize', { cols, rows }, { headers: { 'x-viewer-token': this.token } })
          .subscribe({ error: (e) => this.fail(e) });
    });
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.fit?.fit();
      });
      this.resizeObserver.observe(this.terminalHost.nativeElement);
    }
    this.http.get<{ token: string }>('/api/overview').subscribe({
      next: (r) => (this.token = r.token || ''),
      error: (e) => this.fail(e),
    });
    this.http.get<{ info: AgentInfo; buffer: string }>('/api/agent').subscribe({
      next: (r) => {
        this.info = r.info;
        this.output = r.buffer;
        this.terminal?.write(r.buffer);
      },
      error: (e) => this.fail(e),
    });
    this.events = new EventSource('/api/events');
    this.events.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'agent') {
          if (data.event === 'data') {
            this.output += data.data;
            this.terminal?.write(data.data);
          }
          if (data.event === 'state') this.info = data.info;
        }
      } catch {
        /* evento no relevante */
      }
    };
  }
  ngOnDestroy(): void {
    this.destroyed = true;
    this.stopping = true;
    clearTimeout(this.copyTimer);
    // Already accepted writes drain in FIFO order; teardown rejects any new input.
    this.events?.close();
    this.resizeObserver?.disconnect();
    this.terminal?.dispose();
  }
  protected async copyPath(cwd: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(cwd);
      if (this.destroyed) return;
      this.pathCopied = true;
      clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => (this.pathCopied = false), 2000);
    } catch {
      this.error = 'No se pudo copiar la ruta del proyecto.';
    }
  }
  protected clear(): void {
    this.terminal?.reset();
    this.output = '';
  }
  protected async toggleFullscreen(panel: HTMLElement): Promise<void> {
    try {
      if (this.expanded) await document.exitFullscreen();
      else await panel.requestFullscreen();
    } catch {
      this.error = 'No se pudo cambiar el modo de pantalla completa.';
    }
  }
  start(): void {
    if (this.destroyed || this.starting || this.stopping || !this.info?.available || this.info.running || !this.token)
      return;
    this.starting = true;
    this.error = '';
    this.http
      .post<{ info: AgentInfo }>('/api/agent/start', {}, { headers: { 'x-viewer-token': this.token } })
      .subscribe({
        next: (r) => {
          this.starting = false;
          if (this.destroyed) return;
          this.info = r.info;
          if (r.info.running && this.terminal) {
            this.http
              .post(
                '/api/agent/resize',
                { cols: this.terminal.cols, rows: this.terminal.rows },
                { headers: { 'x-viewer-token': this.token } },
              )
              .subscribe({ error: (e) => this.fail(e) });
          }
        },
        error: (e) => {
          this.starting = false;
          this.fail(e);
        },
      });
  }
  queueInput(data: string): Promise<void> {
    if (this.stopping || this.destroyed || !this.info?.running)
      return Promise.reject(new Error('La sesión PTY está cerrándose; se rechazó la entrada.'));
    const write = this.inputQueue.then(async () => {
      await firstValueFrom(this.http.post('/api/agent/input', { data }, { headers: { 'x-viewer-token': this.token } }));
    });
    this.inputQueue = write.catch(() => undefined);
    return write.catch((e) => {
      this.fail(e as { error?: { error?: string }; message?: string });
      throw e;
    });
  }
  async stop(): Promise<void> {
    if (this.stopping || this.destroyed) return;
    this.stopping = true;
    try {
      await this.inputQueue;
      const r = await firstValueFrom(
        this.http.post<{ info: AgentInfo }>('/api/agent/stop', {}, { headers: { 'x-viewer-token': this.token } }),
      );
      this.info = r.info;
    } catch (e) {
      this.fail(e as { error?: { error?: string }; message?: string });
    } finally {
      if (!this.destroyed) this.stopping = false;
    }
  }
  private fail(error: { error?: { error?: string }; message?: string }): void {
    this.error = error.error?.error || error.message || 'No se pudo conectar con la terminal.';
  }
}
