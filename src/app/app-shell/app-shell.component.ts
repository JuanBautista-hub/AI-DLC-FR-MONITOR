import { HttpClient } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AiViewComponent } from '../ai/ai-view/ai-view.component';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';
import { AiActionsService } from '../ai/ai-actions.service';
import { ViewerStateService } from '../intents/services/viewer-state.service';
import { PreConstructionBannerComponent } from '../pre-construction/pre-construction-banner/pre-construction-banner.component';
import { PreConstructionRemindersService } from '../pre-construction/services/pre-construction-reminders.service';
import { NewIntentDialogComponent } from '../cli/new-intent-dialog/new-intent-dialog.component';

interface ShellTab {
  readonly key: string;
  readonly label: string;
  readonly hint: string;
  readonly icon: string;
  readonly enabled: boolean;
}

/**
 * Shell raíz de la aplicación: cabecera con pestañas y `router-outlet`.
 * Navegación principal de la aplicación Angular.
 */
@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    AiViewComponent,
    PreConstructionBannerComponent,
    NewIntentDialogComponent,
  ],
  template: `
    <header class="viewer-header flex flex-wrap min-h-12 h-auto px-0 py-0 border-b border-border bg-bg">
      <div
        class="mx-auto flex min-h-12 w-full max-w-[1600px] min-w-0 flex-wrap items-center gap-x-6 gap-y-1 px-4 py-1.5 sm:px-8"
      >
        <div class="brand min-w-0 shrink-0">
          <span class="logo">AI</span>
          <div class="brand-title">AI-DLC</div>
        </div>
        <nav class="viewer-nav flex min-w-0 flex-wrap items-center gap-x-[22px] gap-y-1.5" aria-label="Secciones">
          @for (tab of visibleTabs(); track tab.key) {
            @if (tab.enabled) {
              <a
                class="shell-nav-tab"
                [routerLink]="['/', tab.key]"
                routerLinkActive="is-active"
                ariaCurrentWhenActive="page"
                [attr.title]="tab.hint"
                [attr.data-testid]="'tab-' + tab.key"
              >
                <span>{{ tab.label }}</span>
                @if (tab.key === 'approvals' && approvals.pending().length > 0) {
                  <span
                    data-testid="approvals-count"
                    class="approval-count inline-flex items-center justify-center min-w-[0.95rem] h-[0.95rem] rounded-full bg-red text-white text-[0.56rem] font-bold px-1"
                    [attr.aria-label]="approvals.pending().length + ' aprobaciones pendientes'"
                    >{{ approvals.pending().length }}</span
                  >
                }
              </a>
            } @else {
              <span
                class="shell-nav-tab is-disabled"
                aria-disabled="true"
                [attr.title]="tab.hint + ' (llega en otra unidad)'"
                [attr.data-testid]="'tab-' + tab.key"
              >
                <span>{{ tab.label }}</span>
              </span>
            }
          }
        </nav>
        <div class="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-x-5 gap-y-1">
          @if (viewerState.spaces().length > 1) {
            <label
              class="inline-flex h-8 items-center gap-1.5 text-[0.6875rem]"
              [attr.title]="'Espacio activo: ' + viewerState.activeSpace()"
            >
              <span class="text-[#94a3b8]">Espacio</span>
              <span class="sr-only">Espacio activo</span>
              <select
                data-testid="space-selector"
                class="h-8 cursor-pointer border-0 bg-transparent p-0 text-[0.6875rem] font-semibold text-ink outline-0 focus-visible:outline-2 focus-visible:outline-brand"
                aria-label="Espacio activo"
                [value]="viewerState.activeSpace()"
                (change)="onSpaceChange($event)"
              >
                @for (space of viewerState.spaces(); track space.name) {
                  <option
                    class="bg-panel text-ink"
                    [value]="space.name"
                    [selected]="space.name === viewerState.activeSpace()"
                  >
                    {{ space.name }}
                  </option>
                }
              </select>
              <i class="fa-solid fa-chevron-down text-[0.45rem] text-[#94a3b8]" aria-hidden="true"></i>
            </label>
          } @else if (viewerState.activeSpace()) {
            <span
              data-testid="space-indicator"
              class="inline-flex h-8 items-center gap-1.5 text-[0.6875rem]"
              [attr.title]="'Espacio activo: ' + viewerState.activeSpace()"
            >
              <span class="text-[#94a3b8]">Espacio</span>
              <span class="font-semibold text-ink">{{ viewerState.activeSpace() }}</span>
            </span>
          }
          @if (hasProject()) {
            <span class="inline-flex min-w-0 items-center gap-2">
              <span
                class="inline-flex h-8 min-w-0 items-center gap-1.5 text-[0.6875rem]"
                data-testid="active-project"
                [attr.title]="'Proyecto activo: ' + projectName()"
              >
                <span class="text-[#94a3b8]">Proyecto</span>
                <span class="max-w-[12rem] truncate font-semibold text-ink">{{ projectName() }}</span>
              </span>
              <a
                class="inline-flex h-8 w-5 shrink-0 items-center justify-center text-brand transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                data-testid="change-project"
                routerLink="/project"
                aria-label="Cambiar proyecto"
                title="Cambiar proyecto"
              >
                <i class="fa-solid fa-arrow-right-arrow-left text-[12px]" aria-hidden="true"></i>
              </a>
            </span>
          }
          <span class="h-5 w-px shrink-0 bg-border" aria-hidden="true"></span>
          <button
            type="button"
            class="shell-text-action"
            data-testid="new-intent-open"
            title="Preparar un comando para lanzar un intent desde la terminal del agente"
            (click)="newIntentOpen.set(true)"
          >
            + Lanzar intent
          </button>
        </div>
      </div>
    </header>

    <app-pre-construction-banner />
    @if (newIntentOpen()) {
      <app-new-intent-dialog (closed)="newIntentOpen.set(false)" />
    }

    <main class="flex-1 min-h-0">
      <router-outlet />
    </main>
    @if (aiActions.notice()) {
      <p role="alert" data-testid="ai-action-notice">{{ aiActions.notice() }}</p>
    }

    <section
      #panel
      id="assistant-panel"
      class="assistant-window fixed z-60 end-3.5 bottom-[3.625rem] flex flex-col overflow-hidden border border-border rounded-xl bg-panel shadow-[0_6px_20px_rgb(16_24_40/14%)] [&[hidden]]:hidden"
      [class.expanded]="assistantExpanded"
      [class]="
        assistantExpanded
          ? 'w-[min(46rem,calc(100%-1.75rem))] h-[min(48rem,calc(100dvh-4.5rem))]'
          : 'w-[min(25.5rem,calc(100%-1.75rem))] h-[min(32rem,calc(100dvh-4.5rem))]'
      "
      [hidden]="!assistantOpen"
      role="dialog"
      aria-labelledby="assistant-title"
      tabindex="-1"
      (keydown.escape)="minimizeAssistant(); $event.stopPropagation()"
    >
      <div class="assistant-bar flex justify-between items-start gap-1 px-3.5 py-3 bg-[#4f46e5] text-white">
        <div class="assistant-heading">
          <h2 id="assistant-title" class="text-[1rem] font-[650]" tabindex="-1">
            <i class="fa-solid fa-robot me-1" aria-hidden="true"></i> Asistente IA
          </h2>
          <p class="text-[#edeaff] text-[0.6875rem]">Conversa o selecciona documentos para añadir contexto.</p>
        </div>
        <div class="assistant-controls flex" role="group" aria-label="Controles del asistente">
          <button
            type="button"
            class="w-[1.625rem] h-[1.625rem] rounded-md cursor-pointer hover:bg-[rgb(255_255_255/18%)] focus-visible:outline-white"
            aria-label="Minimizar asistente"
            title="Minimizar"
            (click)="minimizeAssistant()"
          >
            <i class="fa-solid fa-minus" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            class="w-[1.625rem] h-[1.625rem] rounded-md cursor-pointer hover:bg-[rgb(255_255_255/18%)] focus-visible:outline-white"
            [attr.aria-label]="assistantExpanded ? 'Restaurar tamaño' : 'Ampliar asistente'"
            [title]="assistantExpanded ? 'Restaurar tamaño' : 'Ampliar asistente'"
            (click)="assistantExpanded = !assistantExpanded"
          >
            <i [class]="assistantExpanded ? 'fa-solid fa-compress' : 'fa-solid fa-expand'" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            class="w-[1.625rem] h-[1.625rem] rounded-md cursor-pointer hover:bg-[rgb(255_255_255/18%)] focus-visible:outline-white"
            aria-label="Cerrar asistente"
            title="Cerrar"
            (click)="closeAssistant()"
          >
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      @defer (when assistantOpen) {
        <app-ai-view />
      } @loading {
        <p class="assistant-notice p-3.5 text-dim" role="status">Cargando asistente…</p>
      } @error {
        <p class="assistant-notice p-3.5 text-dim" role="alert">
          No se pudo cargar el asistente. Recarga el visor para reintentar.
        </p>
      }
    </section>
    <button
      #launcher
      type="button"
      class="btn assistant-launcher fixed z-60 end-3.5 bottom-3.5 font-semibold shadow-[0_6px_20px_rgb(16_24_40/14%)]"
      data-testid="ai-launcher"
      aria-controls="assistant-panel"
      [attr.aria-expanded]="assistantOpen"
      (click)="toggleAssistant($event, panel)"
    >
      <i class="fa-solid fa-robot text-brand" aria-hidden="true"></i> Asistente IA
    </button>
  `,
})
export class AppShellComponent implements OnInit {
  protected readonly approvals = inject(ApprovalsStateService);
  protected readonly aiActions = inject(AiActionsService);
  protected readonly viewerState = inject(ViewerStateService);
  private readonly preConstruction = inject(PreConstructionRemindersService);
  private readonly http = inject(HttpClient);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly launcher = viewChild<ElementRef<HTMLButtonElement>>('launcher');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private lastAssistantTrigger?: HTMLElement;
  private openedActionId = '';
  protected assistantOpen = false;
  protected assistantExpanded = false;
  protected readonly newIntentOpen = signal(false);
  protected readonly hasProject = signal(true);
  protected readonly projectName = signal('');
  private readonly onProjectChanged = (): void => this.loadProjectSelection();

  constructor() {
    effect(() => {
      const id = this.viewerState.selectedId();
      if (id) this.preConstruction.load(id);
    });
    effect(() => {
      const action = this.aiActions.pendingIntent();
      if (!action || action.id === this.openedActionId) return;
      this.openedActionId = action.id;
      this.lastAssistantTrigger = this.aiActions.trigger ?? undefined;
      this.assistantOpen = true;
      afterNextRender(
        () => {
          const panel = this.panel()?.nativeElement;
          if (this.assistantOpen) {
            (
              panel?.querySelector<HTMLElement>(action.kind === 'ask' ? 'textarea' : '#assistant-title') ?? panel
            )?.focus();
          }
        },
        { injector: this.injector },
      );
    });
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        if (params.get('assistant') === '1') this.assistantOpen = true;
      });
    this.destroyRef.onDestroy(() => {
      if (typeof window !== 'undefined') window.removeEventListener('viewer-project-changed', this.onProjectChanged);
    });
  }

  ngOnInit(): void {
    this.viewerState.loadSpaces();
    this.approvals.load();
    this.loadProjectSelection();
    if (typeof window !== 'undefined') window.addEventListener('viewer-project-changed', this.onProjectChanged);
  }

  private loadProjectSelection(): void {
    this.http.get<{ active?: { name?: unknown } | null }>('/api/workspaces').subscribe({
      next: (response) => {
        const active = response?.active ?? null;
        this.hasProject.set(Boolean(active));
        this.projectName.set(active && typeof active.name === 'string' ? active.name : '');
      },
      error: () => {
        this.hasProject.set(false);
        this.projectName.set('');
      },
    });
  }

  protected onSpaceChange(event: Event): void {
    const value = (event.target as HTMLSelectElement | null)?.value ?? '';
    if (value) this.viewerState.setActiveSpace(value);
  }

  protected toggleAssistant(event: MouseEvent, panel: HTMLElement): void {
    this.lastAssistantTrigger = event.currentTarget as HTMLButtonElement;
    if (this.assistantOpen) {
      this.minimizeAssistant();
      return;
    }
    this.assistantOpen = true;
    afterNextRender(
      () => {
        if (this.assistantOpen) panel.focus();
      },
      { injector: this.injector },
    );
  }

  protected minimizeAssistant(): void {
    this.assistantOpen = false;
    (this.lastAssistantTrigger?.isConnected ? this.lastAssistantTrigger : this.launcher()?.nativeElement)?.focus();
  }

  protected closeAssistant(): void {
    this.assistantExpanded = false;
    this.minimizeAssistant();
  }
  readonly tabs: readonly ShellTab[] = [
    {
      key: 'intents',
      label: 'Intents',
      hint: 'Lista de intents con sus etapas, artefactos y estado',
      icon: 'fa-diagram-project',
      enabled: true,
    },
    {
      key: 'codekb',
      label: 'Base de código',
      hint: 'Explorador del conocimiento y documentación del proyecto',
      icon: 'fa-book-open',
      enabled: true,
    },
    {
      key: 'approvals',
      label: 'Aprobaciones',
      hint: 'Aprobaciones pendientes e historial de decisiones',
      icon: 'fa-square-check',
      enabled: true,
    },
    {
      key: 'design',
      label: 'Diseño y mockups',
      hint: 'Esquema de base de datos y mockups previos a Construction',
      icon: 'fa-database',
      enabled: true,
    },
    {
      key: 'activity',
      label: 'Actividad',
      hint: 'Registro cronológico de actividad y auditoría',
      icon: 'fa-wave-square',
      enabled: true,
    },
    {
      key: 'project',
      label: 'Carpeta del proyecto',
      hint: 'Cambiar la carpeta del proyecto abierto',
      icon: 'fa-folder-open',
      enabled: true,
    },
    {
      key: 'terminal',
      label: 'Archivos y terminal',
      hint: 'Archivos editados, visor de documentos y terminal del agente',
      icon: 'fa-terminal',
      enabled: true,
    },
  ];

  protected readonly visibleTabs = computed(() =>
    this.tabs.filter((tab) => tab.key !== 'project' || !this.hasProject()),
  );
}
