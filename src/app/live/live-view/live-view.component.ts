import { HttpClient } from '@angular/common/http';
import { Component, computed, ElementRef, OnDestroy, OnInit, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { LiveService } from '../services/live.service';
import {
  actionText,
  applyLiveEvent,
  basename,
  detailFor,
  EMPTY_LIVE_STATE,
  filesFromSteps,
  formatBytes,
  formatClock,
  formatDuration,
  isFileWrite,
  stepIcon,
  stepStats,
  type LiveDetail,
  type LiveFile,
  type LiveState,
  type LiveStep,
} from '../models/live.models';

interface ProcessStep {
  readonly key: string;
  readonly title: string;
  readonly subtitle: string;
  readonly state: 'done' | 'active' | 'pending' | 'cancelled' | 'error';
}

interface Deliverable extends LiveFile {
  readonly preview: readonly string[];
}

@Component({
  selector: 'app-live-view',
  standalone: true,
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  template: `
    <section class="live-page" aria-labelledby="live-heading">
      <div class="live-hero">
        <h1 id="live-heading" class="live-title">
          IA EN VIVO <span class="live-title-sep">•</span>
          <span class="live-title-sub">MONITOR DE DESARROLLO</span>
        </h1>
        <span [class]="statusClass()" data-testid="live-status">{{ statusText() }}</span>
        <div class="live-metrics">
          <span><i class="fa-regular fa-clock" aria-hidden="true"></i> Sesión: {{ sessionElapsed() }}</span>
          <span><i class="fa-solid fa-list-ol" aria-hidden="true"></i> Pasos: {{ steps().length }}</span>
          <span><i class="fa-regular fa-file" aria-hidden="true"></i> Archivos: {{ files().length }}</span>
          <span [class]="connectionClass()" data-testid="live-connection">
            <i class="fa-solid fa-wifi" aria-hidden="true"></i> {{ connectionLabel() }}
          </span>
        </div>
        <div class="live-hero-actions">
          <button
            type="button"
            class="live-btn live-btn-ghost"
            data-testid="live-demo"
            title="Reproducir una secuencia simulada de la IA"
            [disabled]="busy() || !token"
            (click)="runDemo()"
          >
            <i class="fa-solid fa-play" aria-hidden="true"></i> Demo
          </button>
          <button
            type="button"
            class="live-btn live-btn-ghost"
            data-testid="live-clear"
            title="Limpiar la actividad en vivo"
            [disabled]="busy() || !token"
            (click)="clearLive()"
          >
            <i class="fa-solid fa-trash-can" aria-hidden="true"></i> Limpiar
          </button>
        </div>
        @if (error()) {
          <p class="live-error basis-full" role="alert">
            <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> {{ error() }}
          </p>
        }
      </div>

      <div class="live-grid">
        <div class="live-panel live-left" role="complementary" aria-label="Proceso y actividad">
          <div class="live-panel-head">
            <span>PROCESO PASO A PASO</span>
          </div>
          <div class="live-scroll live-stepper-wrap">
            @if (processSteps().length) {
              <ol class="live-stepper">
                @for (item of processSteps(); track item.key; let index = $index; let last = $last) {
                  <li [class]="'live-step is-' + item.state">
                    <span class="live-step-rail">
                      <span class="live-step-node">
                        @if (item.state === 'done') {
                          <i class="fa-solid fa-check" aria-hidden="true"></i>
                        } @else if (item.state === 'error') {
                          <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                        } @else {
                          {{ index + 1 }}
                        }
                      </span>
                      @if (!last) {
                        <span class="live-step-line"></span>
                      }
                    </span>
                    <span class="live-step-body">
                      <span class="live-step-title">{{ item.title }}</span>
                      @if (item.subtitle) {
                        <span class="live-step-sub">{{ item.subtitle }}</span>
                      }
                    </span>
                  </li>
                }
              </ol>
            } @else {
              <p class="live-placeholder">
                Aún no hay plan ni pasos. Pulsa <strong>Demo</strong> o trabaja con cualquier IA, CLI o editor.
              </p>
            }
          </div>
          <div class="live-section-head">
            <span>ACTIVIDAD</span>
            <span class="live-count">{{ steps().length }}</span>
          </div>
          <div #timeline class="live-scroll live-activity-list" data-testid="live-steps">
            @for (step of steps(); track step.id) {
              <button
                type="button"
                [class]="activityClass(step)"
                [attr.aria-current]="stepIsSelected(step) ? 'true' : null"
                data-testid="live-step"
                (click)="selectStep(step)"
              >
                <span [class]="activityIconClass(step)">
                  <i [class]="icon(step)" aria-hidden="true"></i>
                </span>
                <span class="min-w-0 flex-1">
                  <span class="flex items-center gap-1.5">
                    <span class="live-activity-title truncate">{{ step.label }}</span>
                    @if (step.status === 'running') {
                      <i class="fa-solid fa-circle-notch fa-spin text-[10px] text-amber-300" aria-label="en curso"></i>
                    } @else if (step.status === 'error') {
                      <i class="fa-solid fa-triangle-exclamation text-[10px] text-red-400" aria-label="error"></i>
                    } @else if (step.status === 'done') {
                      <i class="fa-solid fa-check text-[10px] text-emerald-400" aria-label="completado"></i>
                    }
                  </span>
                  @if (step.path) {
                    <span class="live-activity-path block truncate" [title]="step.path">{{ step.path }}</span>
                  } @else if (step.command) {
                    <code class="live-activity-path block truncate" [title]="step.command">$ {{ step.command }}</code>
                  } @else if (step.summary) {
                    <span class="live-activity-path block truncate">{{ step.summary }}</span>
                  } @else if (step.text) {
                    <span class="live-activity-path line-clamp-2 block">{{ step.text }}</span>
                  }
                  <span class="live-activity-meta block"
                    >{{ clock(step.startedAt) }} · {{ timing(step) }}
                    @if (stepSource(step); as source) {
                      · {{ source }}
                    }
                  </span>
                </span>
              </button>
            } @empty {
              <p class="live-placeholder">Los pasos aparecerán aquí en tiempo real.</p>
            }
          </div>
        </div>

        <section class="live-center" aria-label="Mesa de trabajo en vivo">
          <article class="live-panel live-what">
            <span class="live-what-icon"><i class="fa-solid fa-robot" aria-hidden="true"></i></span>
            <div class="min-w-0 flex-1">
              <p class="live-kicker">LO QUE ESTOY HACIENDO</p>
              <p class="live-what-text">
                {{ whatText() }}
                @if (assistantStreaming()) {
                  <span class="live-caret">▋</span>
                }
              </p>
              <p class="live-what-current" data-testid="live-current-action">
                <span [class]="actionDotClass()"></span>
                {{ currentAction() }}
              </p>
            </div>
            <button type="button" class="live-btn live-btn-soft" (click)="openAssistant()">
              <i class="fa-solid fa-comment-dots" aria-hidden="true"></i> Hablar con la IA
            </button>
          </article>

          <article class="live-panel live-work">
            <div class="live-panel-head">
              <span>MESA DE TRABAJO VIVA <span class="live-head-sub">(transformación en tiempo real)</span></span>
            </div>
            <div class="live-work-body">
              @if (detail(); as d) {
                <div class="live-detail-head">
                  <span [class]="badgeClass(d)">
                    <i [class]="icon(d.step)" aria-hidden="true"></i>
                    {{ d.badge }}
                  </span>
                  @if (d.step.path) {
                    <code class="live-detail-path" [title]="d.step.path">{{ d.step.path }}</code>
                  } @else {
                    <span class="live-detail-path">{{ d.step.label }}</span>
                  }
                  @if (d.step.status === 'running') {
                    <span class="live-detail-status is-live">
                      <i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> en vivo
                    </span>
                  } @else if (d.step.status === 'error') {
                    <span class="live-detail-status is-error">
                      <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i> error
                    </span>
                  } @else if (d.step.status === 'done') {
                    <span class="live-detail-status is-done">
                      <i class="fa-solid fa-check" aria-hidden="true"></i> completado
                    </span>
                  }
                </div>

                @if (d.mode === 'edit') {
                  <div class="live-transform" data-testid="live-transform">
                    <section class="live-transform-side live-before">
                      <h3 class="live-transform-heading">ANTES <span>(código anterior)</span></h3>
                      @if (d.step.oldString) {
                        @if (d.before; as before) {
                          <div class="live-code-dark is-before" data-testid="live-before">
                            @for (line of before.lines; track line.n) {
                              <div class="live-code-row is-del">
                                <span class="live-code-num">{{ line.n }}</span>
                                <span class="live-code-sign">−</span>
                                <span class="live-code-text">{{ line.text || ' ' }}</span>
                              </div>
                            }
                            @if (before.truncated) {
                              <div class="live-code-note">
                                … mostrando {{ before.lines.length }} de {{ before.total }} líneas
                              </div>
                            }
                          </div>
                        }
                      } @else {
                        <div class="live-code-dark is-before">
                          <p class="live-code-empty">Sin contenido anterior</p>
                        </div>
                      }
                    </section>
                    <div class="live-transform-arrow" aria-hidden="true">
                      <i class="fa-solid fa-arrow-right-long"></i>
                    </div>
                    <section class="live-transform-side live-after">
                      <h3 class="live-transform-heading">DESPUÉS <span>(resultado listo)</span></h3>
                      @if (d.after; as after) {
                        <div class="live-code-dark is-after" data-testid="live-after">
                          @for (line of after.lines; track line.n) {
                            <div class="live-code-row is-add">
                              <span class="live-code-num">{{ line.n }}</span>
                              <span class="live-code-sign">+</span>
                              <span class="live-code-text">{{ line.text || ' ' }}</span>
                            </div>
                          }
                          @if (after.truncated) {
                            <div class="live-code-note">
                              … mostrando {{ after.lines.length }} de {{ after.total }} líneas
                            </div>
                          }
                          @if (d.step.status === 'running') {
                            <div class="live-code-caret-row"><span class="live-caret">▋</span></div>
                          }
                        </div>
                      }
                    </section>
                  </div>
                } @else if (d.mode === 'write') {
                  @if (d.lines; as block) {
                    <section class="live-transform-single">
                      <h3 class="live-transform-heading">
                        DESPUÉS
                        <span>({{ d.step.status === 'running' ? 'escribiendo en vivo' : 'archivo listo' }})</span>
                      </h3>
                      <div class="live-code-dark is-after" data-testid="live-write">
                        @for (line of block.lines; track line.n) {
                          <div class="live-code-row is-add">
                            <span class="live-code-num">{{ line.n }}</span>
                            <span class="live-code-sign"></span>
                            <span class="live-code-text">{{ line.text || ' ' }}</span>
                          </div>
                        }
                        @if (block.truncated) {
                          <div class="live-code-note">
                            … mostrando {{ block.lines.length }} de {{ block.total }} líneas
                          </div>
                        }
                        @if (d.step.status === 'running') {
                          <div class="live-code-caret-row"><span class="live-caret">▋</span></div>
                        }
                      </div>
                    </section>
                  }
                } @else if (d.mode === 'patch') {
                  @if (d.patch; as patch) {
                    <section class="live-transform-single">
                      <h3 class="live-transform-heading">PARCHE <span>(cambios sobre el archivo)</span></h3>
                      <div class="live-code-dark" data-testid="live-patch">
                        @for (line of patch; track $index) {
                          <div [class]="patchLineClass(line.kind)">{{ line.text || ' ' }}</div>
                        }
                        @if (d.step.status === 'running') {
                          <div class="live-code-caret-row"><span class="live-caret">▋</span></div>
                        }
                      </div>
                    </section>
                  }
                } @else if (d.mode === 'command') {
                  <section class="live-transform-single">
                    <h3 class="live-transform-heading">EJECUCIÓN <span>(terminal)</span></h3>
                    <div class="live-code-dark" data-testid="live-command">
                      <div class="live-command-line">
                        <span class="live-command-prompt">$</span>
                        <span class="live-command-text">{{ d.command }}</span>
                      </div>
                      @if (d.output) {
                        <pre class="live-output">{{ d.output }}</pre>
                      }
                      @if (d.step.status === 'running') {
                        <div class="live-command-running">
                          <i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> ejecutando…
                          <span class="live-caret">▋</span>
                        </div>
                      }
                    </div>
                  </section>
                } @else if (d.mode === 'text') {
                  <p class="live-instruction" data-testid="live-user-text">{{ d.text }}</p>
                } @else {
                  <div class="live-summary">
                    @if (d.summary.length) {
                      <ul class="live-summary-list">
                        @for (line of d.summary; track $index) {
                          <li>
                            <i class="fa-solid fa-angle-right" aria-hidden="true"></i>
                            <span>{{ line }}</span>
                          </li>
                        }
                      </ul>
                    }
                    @if (d.output) {
                      <pre class="live-summary-output mono">{{ d.output }}</pre>
                    }
                  </div>
                }
                @if (d.step.error) {
                  <p class="live-error">
                    <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                    <span>{{ d.step.error }}</span>
                  </p>
                }
              } @else {
                <div class="live-empty">
                  <span class="live-empty-icon"><i class="fa-solid fa-tower-broadcast" aria-hidden="true"></i></span>
                  <p class="live-empty-title">Sin actividad de la IA todavía</p>
                  <p class="live-empty-text">
                    Cuando un agente (opencode, Claude Code, Kiro, otro CLI o tu editor) trabaje en este proyecto, verás
                    aquí su plan, los pasos y el antes/después del archivo en tiempo real.
                  </p>
                  <ul class="live-empty-list">
                    <li><i class="fa-solid fa-list-check" aria-hidden="true"></i> Proceso paso a paso y plan real</li>
                    <li><i class="fa-solid fa-file-pen" aria-hidden="true"></i> Antes → Después del archivo en vivo</li>
                    <li>
                      <i class="fa-solid fa-hard-drive" aria-hidden="true"></i> Detecta cambios en disco de cualquier
                      CLI
                    </li>
                  </ul>
                  <button
                    type="button"
                    class="live-btn live-btn-green"
                    data-testid="live-demo-empty"
                    [disabled]="busy() || !token"
                    (click)="runDemo()"
                  >
                    <i class="fa-solid fa-play" aria-hidden="true"></i> Reproducir demo
                  </button>
                  <p class="live-empty-note">
                    Hooks genéricos: <code>node scripts/live-hook.mjs</code> · opencode: plugin
                    <code>ai-live-monitor</code> · disco: automático
                  </p>
                </div>
              }
            </div>
            <footer class="live-work-footer">
              @if (detail(); as d) {
                <span class="live-foot-meta">
                  <i class="fa-regular fa-clock" aria-hidden="true"></i>
                  {{ clock(d.step.startedAt) }} · {{ timing(d.step) }}
                </span>
                @if (d.step.operation === 'write' || d.step.operation === 'edit' || d.step.operation === 'patch') {
                  <span class="live-foot-meta tabular-nums">{{ statsText(d.step) }}</span>
                }
                <span class="live-foot-spacer"></span>
              }
              <button
                type="button"
                class="live-btn live-btn-green"
                [disabled]="!files().length"
                title="Abrir la vista de archivos y terminal"
                (click)="openFiles()"
              >
                <i class="fa-solid fa-folder-open" aria-hidden="true"></i> Revisar archivos
              </button>
              <button type="button" class="live-btn live-btn-amber" (click)="openAssistant()">
                <i class="fa-solid fa-pen" aria-hidden="true"></i> Pedir cambios a la IA
              </button>
              @if (!following()) {
                <button type="button" class="live-btn live-btn-blue" (click)="followLive()">
                  <i class="fa-solid fa-satellite-dish" aria-hidden="true"></i> Seguir en vivo
                </button>
              } @else if (detailPath(); as path) {
                <button
                  type="button"
                  class="live-btn live-btn-blue"
                  data-testid="live-copy-path"
                  (click)="copyPath(path)"
                >
                  <i class="fa-regular fa-copy" aria-hidden="true"></i> {{ copied() ? 'Ruta copiada' : 'Copiar ruta' }}
                </button>
              }
            </footer>
          </article>
        </section>

        <div class="live-panel live-right" role="complementary" aria-label="Entregables">
          <div class="live-panel-head">
            <span>ENTREGABLES LISTOS</span>
            <span class="live-count">{{ deliverables().length }}</span>
          </div>
          <div class="live-scroll live-deliverables" data-testid="live-files">
            @for (file of deliverables(); track file.path) {
              <button
                type="button"
                [class]="deliverableClass(file)"
                [title]="file.path"
                data-testid="live-file"
                (click)="selectFile(file)"
              >
                <span class="live-deliverable-header">
                  <span [class]="deliverableIconClass(file)">
                    <i [class]="iconForFile(file)" aria-hidden="true"></i>
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="live-deliverable-name block truncate">{{ base(file.path) }}</span>
                    <span class="live-deliverable-meta block">
                      {{ file.count }} {{ file.count === 1 ? 'cambio' : 'cambios' }} · {{ file.lines }}
                      {{ file.lines === 1 ? 'línea' : 'líneas' }} · {{ fileStatusLabel(file) }}
                    </span>
                  </span>
                </span>
                @if (file.preview.length) {
                  <span class="live-deliverable-preview mono block">
                    @for (line of file.preview; track $index) {
                      <span class="block truncate">{{ line }}</span>
                    }
                  </span>
                }
                <span class="live-deliverable-path block truncate">{{ file.path }}</span>
              </button>
            } @empty {
              <p class="live-placeholder">Los archivos que la IA escriba o edite aparecerán aquí como entregables.</p>
            }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class LiveViewComponent implements OnInit, OnDestroy {
  private readonly live = inject(LiveService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly timeline = viewChild<ElementRef<HTMLElement>>('timeline');

  protected readonly state = signal<LiveState>(EMPTY_LIVE_STATE);
  protected readonly connection = signal<'connecting' | 'connected' | 'reconnecting'>('connecting');
  protected readonly selectedId = signal('');
  protected readonly following = signal(true);
  protected readonly now = signal(Date.now());
  protected readonly error = signal('');
  protected readonly busy = signal(false);
  protected readonly copied = signal(false);
  protected token = '';
  private project = '';

  private contextSubscription?: Subscription;
  private streamSubscription?: Subscription;
  private snapshotSubscription?: Subscription;
  private clockTimer?: ReturnType<typeof setInterval>;
  private copiedTimer?: ReturnType<typeof setTimeout>;
  private readonly onProjectChanged = (): void => this.reloadProject();

  protected readonly session = computed(() => this.state().session);
  protected readonly steps = computed(() => [...this.state().steps].sort((a, b) => a.order - b.order));
  protected readonly todos = computed(() => this.state().todos);
  protected readonly files = computed(() => filesFromSteps(this.state().steps));
  protected readonly deliverables = computed<Deliverable[]>(() => {
    const byId = new Map(this.state().steps.map((step) => [step.id, step]));
    return this.files().map((file) => {
      const step = byId.get(file.stepId);
      const source = step
        ? step.operation === 'write'
          ? step.content || ''
          : step.operation === 'edit'
            ? step.newString || ''
            : step.patch || ''
        : '';
      const preview = source
        .split('\n')
        .map((line) => line.replace(/\r$/, ''))
        .filter((line) => line.trim().length > 0)
        .slice(0, 3)
        .map((line) => (line.length > 78 ? line.slice(0, 78) + '…' : line));
      return { ...file, preview };
    });
  });
  protected readonly assistantStreaming = computed(() => this.state().assistant.some((item) => item.streaming));
  protected readonly latestAssistantText = computed(() => {
    const list = this.state().assistant;
    for (let index = list.length - 1; index >= 0; index--) {
      if (list[index].text.trim()) return list[index].text.trim();
    }
    return '';
  });

  protected readonly currentWrite = computed<LiveStep | null>(() => {
    const steps = this.steps();
    for (let index = steps.length - 1; index >= 0; index--) {
      if (isFileWrite(steps[index]) && steps[index].status === 'running') return steps[index];
    }
    for (let index = steps.length - 1; index >= 0; index--) {
      if (isFileWrite(steps[index])) return steps[index];
    }
    return null;
  });

  protected readonly detailStep = computed<LiveStep | null>(() => {
    const steps = this.steps();
    const selected = this.selectedId();
    if (selected) {
      const found = steps.find((step) => step.id === selected);
      if (found) return found;
    }
    return this.currentWrite() ?? (steps.length ? steps[steps.length - 1] : null);
  });

  protected readonly detail = computed(() => detailFor(this.detailStep()));
  protected readonly detailPath = computed(() => this.detail()?.step.path || '');

  protected readonly currentAction = computed(() => {
    const steps = this.steps();
    for (let index = steps.length - 1; index >= 0; index--) {
      if (steps[index].status === 'running') return actionText(steps[index]);
    }
    if (this.session().active) return 'La IA está trabajando…';
    if (steps.length) return 'Sin pasos en curso';
    return 'Esperando actividad de la IA';
  });

  protected readonly whatText = computed(() => this.latestAssistantText() || this.currentAction());

  protected readonly processSteps = computed<ProcessStep[]>(() => {
    const todos = this.todos();
    if (todos.length) {
      return todos.map((todo, index) => ({
        key: `todo-${index}`,
        title: todo.content,
        subtitle:
          todo.status === 'in_progress' ? 'TRABAJANDO AHORA...' : todo.status === 'cancelled' ? 'Cancelado' : '',
        state:
          todo.status === 'completed'
            ? 'done'
            : todo.status === 'in_progress'
              ? 'active'
              : todo.status === 'cancelled'
                ? 'cancelled'
                : 'pending',
      }));
    }
    const milestones = this.steps().filter(
      (step) =>
        step.kind === 'user' ||
        step.operation === 'write' ||
        step.operation === 'edit' ||
        step.operation === 'patch' ||
        step.operation === 'command',
    );
    return milestones.slice(-8).map((step) => ({
      key: step.id,
      title: step.kind === 'user' ? 'Instrucción recibida' : step.label,
      subtitle:
        step.status === 'running'
          ? 'TRABAJANDO AHORA...'
          : step.path || (step.command ? `$ ${step.command}` : step.summary || ''),
      state: step.status === 'running' ? 'active' : step.status === 'error' ? 'error' : 'done',
    }));
  });

  protected readonly progressPercent = computed<number | null>(() => {
    const list = this.processSteps();
    if (!list.length) return null;
    const done = list.filter((item) => item.state === 'done').length;
    return Math.round((done / list.length) * 100);
  });

  protected readonly statusText = computed(() => {
    const percent = this.progressPercent();
    if (this.session().active) return percent === null ? 'TRABAJANDO' : `TRABAJANDO EN EL PROYECTO · ${percent}%`;
    if (this.session().status === 'error') return 'ERROR EN LA SESIÓN';
    if (percent !== null) return percent === 100 ? 'COMPLETADO · 100%' : `EN ESPERA · ${percent}%`;
    return 'EN ESPERA';
  });

  protected readonly sessionElapsed = computed(() => {
    const session = this.session();
    const start = Date.parse(session.startedAt);
    if (!Number.isFinite(start)) return '—';
    const end = session.active ? this.now() : Date.parse(session.lastActivityAt);
    return formatDuration(Math.max(0, (Number.isFinite(end) ? end : this.now()) - start));
  });

  protected readonly connectionLabel = computed(() => {
    if (this.connection() === 'connected') return 'conectado';
    return this.connection() === 'connecting' ? 'conectando…' : 'reconectando…';
  });

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('viewer-project-changed', this.onProjectChanged);
    }
    this.clockTimer = setInterval(() => this.now.set(Date.now()), 500);
    this.reloadProject();
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('viewer-project-changed', this.onProjectChanged);
    }
    this.disconnect();
    if (this.clockTimer) clearInterval(this.clockTimer);
    if (this.copiedTimer) clearTimeout(this.copiedTimer);
  }

  // La actividad en vivo está acotada al proyecto activo del visor. Al cambiar
  // de proyecto se descarta el estado visible y se reconecta el flujo SSE.
  private reloadProject(): void {
    this.disconnect();
    this.state.set(EMPTY_LIVE_STATE);
    this.selectedId.set('');
    this.following.set(true);
    this.error.set('');
    this.contextSubscription = this.http.get<{ token?: string; project?: string }>('/api/overview').subscribe({
      next: ({ token, project }) => {
        this.token = token || '';
        this.project = project || '';
        this.connect();
      },
      error: () => {
        this.token = '';
        this.project = '';
        this.connect();
      },
    });
  }

  private connect(): void {
    this.connection.set('connecting');
    this.snapshotSubscription = this.live.snapshot(this.project).subscribe({
      next: (state) => {
        this.state.set(state);
        this.scheduleScroll();
      },
      error: () => {
        /* el flujo SSE enviará la instantánea al conectar */
      },
    });
    this.streamSubscription = this.live.stream(this.project).subscribe({
      next: (event) => {
        if (event.type === 'connection') {
          this.connection.set(event.connected ? 'connected' : 'reconnecting');
          return;
        }
        this.connection.set('connected');
        this.state.update((state) => applyLiveEvent(state, event));
        if (event.type === 'step' && this.following() && isFileWrite(event.step) && event.step.status === 'running') {
          this.selectedId.set('');
        }
        this.scheduleScroll();
      },
      error: () => this.connection.set('reconnecting'),
    });
  }

  private disconnect(): void {
    this.contextSubscription?.unsubscribe();
    this.contextSubscription = undefined;
    this.snapshotSubscription?.unsubscribe();
    this.snapshotSubscription = undefined;
    this.streamSubscription?.unsubscribe();
    this.streamSubscription = undefined;
  }

  private scheduleScroll(): void {
    setTimeout(() => {
      if (!this.following()) return;
      const element = this.timeline()?.nativeElement;
      if (element) element.scrollTop = element.scrollHeight;
    }, 0);
  }

  protected icon(step: LiveStep): string {
    return stepIcon(step);
  }

  protected iconForFile(file: LiveFile): string {
    if (file.operation === 'write') return 'fa-solid fa-file-pen';
    if (file.operation === 'edit') return 'fa-solid fa-pen';
    return 'fa-solid fa-code';
  }

  protected base(path: string): string {
    return basename(path);
  }

  protected clock(iso: string): string {
    return formatClock(iso);
  }

  protected timing(step: LiveStep): string {
    const start = Date.parse(step.startedAt);
    if (!Number.isFinite(start)) return '';
    if (step.status === 'running') return `en curso · ${formatDuration(Math.max(0, this.now() - start))}`;
    if (step.durationMs !== undefined) return formatDuration(step.durationMs);
    const end = step.finishedAt ? Date.parse(step.finishedAt) : NaN;
    return Number.isFinite(end) ? formatDuration(Math.max(0, end - start)) : '';
  }

  protected statsText(step: LiveStep): string {
    const stats = stepStats(step);
    return `${stats.lines} ${stats.lines === 1 ? 'línea' : 'líneas'} · ${formatBytes(stats.bytes)}`;
  }

  protected stepIsSelected(step: LiveStep): boolean {
    if (this.selectedId()) return this.selectedId() === step.id;
    return this.detailStep()?.id === step.id;
  }

  protected stepSource(step: LiveStep): string {
    if (!step.agent) return '';
    if (step.agent === this.session().agent) return '';
    return step.agent === 'fs' ? 'disco' : step.agent;
  }

  protected selectStep(step: LiveStep): void {
    this.selectedId.set(step.id);
    this.following.set(false);
  }

  protected selectFile(file: LiveFile): void {
    const step = this.steps().find((item) => item.id === file.stepId);
    if (step) this.selectStep(step);
  }

  protected followLive(): void {
    this.selectedId.set('');
    this.following.set(true);
    this.scheduleScroll();
  }

  protected openAssistant(): void {
    if (typeof document === 'undefined') return;
    const panel = document.querySelector<HTMLElement>('#assistant-panel');
    if (panel && !panel.hidden) {
      panel.focus();
      return;
    }
    document.querySelector<HTMLButtonElement>('[data-testid="ai-launcher"]')?.click();
  }

  protected openFiles(): void {
    void this.router.navigate(['/terminal']);
  }

  protected copyPath(path: string): void {
    try {
      void navigator.clipboard?.writeText(path);
    } catch {
      /* portapapeles no disponible */
    }
    this.copied.set(true);
    if (this.copiedTimer) clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => this.copied.set(false), 1600);
  }

  protected clearLive(): void {
    if (!this.token || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.live.clear(this.token, this.project).subscribe({
      next: () => {
        this.busy.set(false);
        this.selectedId.set('');
        this.following.set(true);
      },
      error: () => {
        this.busy.set(false);
        this.error.set('No se pudo limpiar la actividad en vivo.');
      },
    });
  }

  protected runDemo(): void {
    if (!this.token || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.live.demo(this.token, this.project).subscribe({
      next: () => {
        this.busy.set(false);
        this.selectedId.set('');
        this.following.set(true);
      },
      error: () => {
        this.busy.set(false);
        this.error.set('No se pudo iniciar la demostración.');
      },
    });
  }

  protected statusClass(): string {
    if (this.session().active) return 'live-status is-live';
    if (this.session().status === 'error') return 'live-status is-error';
    return 'live-status';
  }

  protected connectionClass(): string {
    return this.connection() === 'connected' ? 'live-connection is-on' : 'live-connection is-off';
  }

  protected actionDotClass(): string {
    if (this.session().active) return 'live-action-dot is-live live-pulse';
    if (this.session().status === 'error') return 'live-action-dot is-error';
    return 'live-action-dot';
  }

  protected activityClass(step: LiveStep): string {
    return 'live-activity-item' + (this.stepIsSelected(step) ? ' is-selected' : '');
  }

  protected activityIconClass(step: LiveStep): string {
    if (step.status === 'running') return 'live-activity-icon is-running';
    if (step.status === 'error') return 'live-activity-icon is-error';
    if (step.kind === 'user') return 'live-activity-icon is-user';
    return 'live-activity-icon';
  }

  protected badgeClass(detail: LiveDetail | null): string {
    const base = 'live-badge';
    const step = detail?.step;
    if (!step) return base + ' is-info';
    if (step.operation === 'write') return base + ' is-write';
    if (step.operation === 'edit') return base + ' is-edit';
    if (step.operation === 'patch') return base + ' is-patch';
    if (step.operation === 'command') return base + ' is-command';
    return base + ' is-info';
  }

  protected patchLineClass(kind: string): string {
    const base = 'live-patch-row ';
    if (kind === 'add') return base + 'is-add';
    if (kind === 'del') return base + 'is-del';
    if (kind === 'header') return base + 'is-header';
    return base + 'is-context';
  }

  protected deliverableClass(file: LiveFile): string {
    const selected = this.detailStep()?.path === file.path;
    return 'live-deliverable' + (selected ? ' is-selected' : '');
  }

  protected deliverableIconClass(file: LiveFile): string {
    const base = 'live-deliverable-icon ';
    if (file.operation === 'write') return base + 'is-write';
    if (file.operation === 'edit') return base + 'is-edit';
    return base + 'is-patch';
  }

  protected fileStatusLabel(file: LiveFile): string {
    if (file.status === 'running') return 'escribiendo…';
    if (file.status === 'error') return 'error';
    return 'listo';
  }
}
