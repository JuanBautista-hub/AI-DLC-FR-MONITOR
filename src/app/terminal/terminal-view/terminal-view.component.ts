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
  host: { class: 'block' },
  template: `
    <section
      class="terminal-page mx-auto box-content max-w-[67.5rem] px-[clamp(0.75rem,3vw,1.5rem)] py-5"
      aria-labelledby="terminal-heading"
    >
      <div class="intro">
        <a
          routerLink="/project"
          class="workspace-link inline-flex items-center gap-2 text-[0.8125rem] font-semibold text-brand hover:underline"
        >
          <i class="fa-regular fa-folder" aria-hidden="true"></i> Espacio de trabajo
          <i class="fa-solid fa-chevron-right" aria-hidden="true"></i>
        </a>
        <h1 id="terminal-heading" class="mt-1.5 mb-0.5 text-[1.5rem] leading-[1.3] font-[750] tracking-[-0.025em]">
          Terminal del agente
        </h1>
        <p class="text-dim">Ejecuta comandos en la raíz activa del proyecto.</p>
      </div>

      <div
        #panel
        class="terminal-panel group/panel mt-5 grid gap-4 rounded-xl border border-border bg-panel p-[clamp(0.75rem,2vw,1.25rem)] shadow-[0_1px_2px_rgb(16_24_40/8%)] [&:fullscreen]:m-0 [&:fullscreen]:flex [&:fullscreen]:flex-col [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
        (fullscreenchange)="expanded = panel.matches(':fullscreen')"
      >
        <div class="toolbar mb-1 flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div class="session-meta flex min-w-0 flex-[1_1_24rem] flex-wrap items-center gap-2.5">
            <p
              class="status inline-flex items-center gap-[0.4375rem] rounded-full border border-[color:color-mix(in_srgb,var(--status-tone)_20%,transparent)] bg-[color-mix(in_srgb,var(--status-tone)_8%,var(--color-panel))] px-2.5 py-[0.1875rem] text-[0.8125rem] whitespace-nowrap text-[color:color-mix(in_srgb,var(--status-tone)_74%,var(--color-ink))] [--status-tone:var(--color-dim)] before:size-[0.4375rem] before:rounded-full before:bg-[var(--status-tone)] before:content-[''] data-[state=running]:[--status-tone:var(--color-green)] data-[state=stopped]:[--status-tone:var(--color-red)] data-[state=unavailable]:[--status-tone:var(--color-yellow)]"
              [attr.data-state]="sessionState"
              role="status"
            >
              Estado: {{ sessionLabel }}
            </p>
            @if (info?.cwd; as cwd) {
              <div
                class="directory inline-flex max-w-full min-w-0 items-center gap-[0.4375rem] rounded-lg border border-border bg-[color-mix(in_srgb,var(--color-panel-2)_55%,var(--color-panel))] ps-2.5 pe-0.5 text-[0.8125rem]"
              >
                <i class="fa-regular fa-folder" aria-hidden="true"></i>
                <span class="directory-path truncate" [title]="cwd">{{ cwd }}</span>
                <button
                  type="button"
                  class="tool inline-grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-dim hover:bg-panel-2 hover:text-ink"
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
          <div class="actions-group flex min-w-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              class="btn primary font-semibold disabled:translate-none disabled:cursor-not-allowed disabled:opacity-55"
              data-testid="start-terminal"
              (click)="start()"
              [disabled]="!info?.available || !!info?.running || !token || starting || stopping"
            >
              <i class="fa-solid fa-play" aria-hidden="true"></i> {{ starting ? 'Iniciando…' : 'Iniciar terminal' }}
            </button>
            <button
              type="button"
              class="btn disabled:translate-none disabled:cursor-not-allowed disabled:opacity-55"
              data-testid="stop-terminal"
              (click)="stop()"
              [disabled]="!info?.running || starting || stopping"
            >
              <i class="fa-solid fa-stop" aria-hidden="true"></i> {{ stopping ? 'Deteniendo…' : 'Detener' }}
            </button>
            <div
              class="tools flex min-w-0 flex-wrap items-center gap-0"
              role="group"
              aria-label="Herramientas de la terminal"
            >
              <a
                routerLink="/project"
                class="tool inline-grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-dim hover:bg-panel-2 hover:text-ink"
                aria-label="Configurar proyecto"
                title="Configurar proyecto"
              >
                <i class="fa-solid fa-gear" aria-hidden="true"></i>
              </a>
              <button
                type="button"
                class="tool inline-grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-dim hover:bg-panel-2 hover:text-ink"
                aria-label="Limpiar salida"
                title="Limpiar salida"
                (click)="clear()"
              >
                <i class="fa-solid fa-eraser" aria-hidden="true"></i>
              </button>
              @if (fullscreenAvailable) {
                <button
                  type="button"
                  class="tool inline-grid size-8 flex-none cursor-pointer place-items-center rounded-lg text-dim hover:bg-panel-2 hover:text-ink"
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
          <p role="alert" class="notice warning text-yellow [overflow-wrap:anywhere]">
            PTY no disponible: {{ info.ptyError || 'node-pty no está instalado' }}
          </p>
        }
        @if (error) {
          <p role="alert" class="notice text-red [overflow-wrap:anywhere]">{{ error }}</p>
        }

        <div
          class="console min-w-0 overflow-hidden rounded-[0.5625rem] border border-[#263042] bg-[#0e1118] text-[#f3f5fa] [color-scheme:dark] group-[:fullscreen]/panel:flex group-[:fullscreen]/panel:min-h-0 group-[:fullscreen]/panel:flex-1 group-[:fullscreen]/panel:flex-col"
        >
          <div
            class="console-bar flex min-h-8 items-end gap-4 border-b border-[#30394c] bg-[linear-gradient(105deg,#1c2433,#202837)] px-[0.6875rem]"
          >
            <span
              class="window-lights me-[2.125rem] size-[0.6875rem] self-center rounded-full bg-[#f87171] shadow-[1.0625rem_0_#f5c451,2.125rem_0_#42c766]"
              aria-hidden="true"
            ></span>
            <span
              class="console-tab -mb-px inline-flex items-center gap-2 rounded-t-[0.375rem] border border-[#30394c] border-b-[#0e1118] bg-[#0e1118] px-[0.6875rem] py-[0.3125rem] text-[0.75rem]"
            >
              <i class="fa-solid fa-terminal" aria-hidden="true"></i> terminal ({{ sessionLabel.toLowerCase() }})
            </span>
          </div>
          <div
            class="console-body relative px-3.5 py-3 group-[:fullscreen]/panel:flex group-[:fullscreen]/panel:min-h-0 group-[:fullscreen]/panel:flex-1 group-[:fullscreen]/panel:flex-col"
          >
            <div
              #terminalHost
              class="terminal-host h-[clamp(15rem,42.5vh,34rem)] w-full group-[:fullscreen]/panel:h-0 group-[:fullscreen]/panel:flex-1"
              aria-label="Salida de terminal"
            ></div>
            @if (sessionState === 'stopped' && !output) {
              <div
                class="console-preview mono pointer-events-none absolute inset-x-3.5 top-3.5 bottom-auto text-[0.8125rem] leading-[1.4] [overflow-wrap:anywhere]"
              >
                <p>AI-DLC Agent Terminal [Detenida]</p>
                @if (info?.cwd; as cwd) {
                  <p>Directorio: {{ cwd }}</p>
                }
                <p class="preview-message mt-4">
                  Terminal detenida. Haz clic en «Iniciar terminal» para activar la sesión.
                </p>
                <span aria-hidden="true">&gt; _</span>
              </div>
              <p
                class="console-hint pointer-events-none absolute top-1/2 left-1/2 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-[#30394c] bg-[#171e2a] px-3.5 py-2.5 text-center text-[0.8125rem] text-[#aeb9cc] max-[40rem]:top-3/4"
                aria-hidden="true"
              >
                Presiona «Iniciar terminal» para comenzar
              </p>
            }
          </div>
        </div>
        <p class="terminal-help flex items-baseline gap-2 text-[0.75rem] text-dim">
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
