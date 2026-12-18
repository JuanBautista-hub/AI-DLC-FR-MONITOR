import { Component, ElementRef, Injector, OnInit, afterNextRender, effect, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AiViewComponent } from '../ai/ai-view/ai-view.component';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';
import { AiActionsService } from '../ai/ai-actions.service';
import { ViewerStateService } from '../intents/services/viewer-state.service';
import { PreConstructionBannerComponent } from '../pre-construction/pre-construction-banner/pre-construction-banner.component';
import { PreConstructionRemindersService } from '../pre-construction/services/pre-construction-reminders.service';

interface ShellTab {
  readonly key: string;
  readonly label: string;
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
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AiViewComponent, PreConstructionBannerComponent],
  template: `
    <header
      class="viewer-header h-auto min-h-[3.75rem] flex-wrap px-3 py-2 bg-[color-mix(in_srgb,var(--color-panel)_96%,transparent)]"
    >
      <div class="brand min-w-0">
        <span class="logo">AI</span>
        <div class="min-w-0">
          <div class="brand-title">AI-DLC</div>
          <div class="brand-sub">Observabilidad del visor</div>
        </div>
      </div>
      <nav
        class="viewer-nav flex flex-wrap items-center gap-1 ms-auto max-[52rem]:w-full max-[52rem]:ms-0"
        aria-label="Secciones"
      >
        @for (tab of tabs; track tab.key) {
          @if (tab.enabled) {
            <a
              class="btn gap-2 border-transparent whitespace-nowrap [&:not(.primary):not(:hover)]:bg-transparent"
              [routerLink]="['/', tab.key]"
              routerLinkActive="primary"
              ariaCurrentWhenActive="page"
              [attr.data-testid]="'tab-' + tab.key"
            >
              <i [class]="'fa-solid ' + tab.icon" aria-hidden="true"></i>
              <span>{{ tab.label }}</span>
              @if (tab.key === 'approvals' && approvals.pending().length > 0) {
                <span
                  data-testid="approvals-count"
                  class="approval-count inline-flex items-center justify-center min-w-[1.2rem] h-[1.2rem] rounded-full bg-[#dc2626] text-white text-[0.7rem] font-bold px-1"
                  [attr.aria-label]="approvals.pending().length + ' aprobaciones pendientes'"
                  >{{ approvals.pending().length }}</span
                >
              }
            </a>
          } @else {
            <span
              class="btn gap-2 border-transparent whitespace-nowrap [&:not(.primary):not(:hover)]:bg-transparent opacity-50 cursor-not-allowed"
              aria-disabled="true"
              [attr.title]="tab.label + ' llega en otra unidad'"
              [attr.data-testid]="'tab-' + tab.key"
            >
              <i [class]="'fa-solid ' + tab.icon" aria-hidden="true"></i>
              <span>{{ tab.label }}</span>
            </span>
          }
        }
        <button
          type="button"
          class="btn ai-toggle gap-2 border-transparent whitespace-nowrap [&:not(.primary):not(:hover)]:bg-transparent aria-expanded:text-brand [&[aria-expanded=true]:not(.primary)]:bg-brand-soft!"
          data-testid="tab-ai"
          aria-controls="assistant-panel"
          [attr.aria-expanded]="assistantOpen"
          (click)="toggleAssistant($event, panel)"
        >
          <i class="fa-solid fa-robot" aria-hidden="true"></i> IA
        </button>
      </nav>
    </header>

    <app-pre-construction-banner />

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
  private readonly viewerState = inject(ViewerStateService);
  private readonly preConstruction = inject(PreConstructionRemindersService);
  private readonly injector = inject(Injector);
  private readonly launcher = viewChild<ElementRef<HTMLButtonElement>>('launcher');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private lastAssistantTrigger?: HTMLElement;
  private openedActionId = '';
  protected assistantOpen = false;
  protected assistantExpanded = false;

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
  }

  ngOnInit(): void {
    this.approvals.load();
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
    { key: 'intents', label: 'Intents', icon: 'fa-diagram-project', enabled: true },
    { key: 'workspace', label: 'Workspace', icon: 'fa-book-open', enabled: true },
    { key: 'approvals', label: 'Aprobaciones', icon: 'fa-square-check', enabled: true },
    { key: 'design', label: 'Diseño', icon: 'fa-database', enabled: true },
    { key: 'activity', label: 'Actividad', icon: 'fa-wave-square', enabled: true },
    { key: 'project', label: 'Proyecto', icon: 'fa-folder-open', enabled: true },
    { key: 'terminal', label: 'Terminal', icon: 'fa-terminal', enabled: true },
  ];
}
