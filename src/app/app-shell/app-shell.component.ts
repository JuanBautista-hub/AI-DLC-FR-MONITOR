import { Component, ElementRef, Injector, OnInit, afterNextRender, effect, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AiViewComponent } from '../ai/ai-view/ai-view.component';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';
import { AiActionsService } from '../ai/ai-actions.service';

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
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AiViewComponent],
  styleUrl: './app-shell-assistant.css',
  template: `
    <header class="viewer-header">
      <div class="brand min-w-0">
        <span class="logo">AI</span>
        <div class="min-w-0">
          <div class="brand-title">AI-DLC</div>
          <div class="brand-sub">Observabilidad del visor</div>
        </div>
      </div>
      <nav class="viewer-nav" aria-label="Secciones">
        @for (tab of tabs; track tab.key) {
          @if (tab.enabled) {
            <a
              class="btn"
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
                  class="approval-count"
                  [attr.aria-label]="approvals.pending().length + ' aprobaciones pendientes'"
                  >{{ approvals.pending().length }}</span
                >
              }
            </a>
          } @else {
            <span
              class="btn opacity-50 cursor-not-allowed"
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
          class="btn ai-toggle"
          data-testid="tab-ai"
          aria-controls="assistant-panel"
          [attr.aria-expanded]="assistantOpen"
          (click)="toggleAssistant($event, panel)"
        >
          <i class="fa-solid fa-robot" aria-hidden="true"></i> IA
        </button>
      </nav>
    </header>

    <main class="flex-1 min-h-0">
      <router-outlet />
    </main>
    @if (aiActions.notice()) {
      <p role="alert" data-testid="ai-action-notice">{{ aiActions.notice() }}</p>
    }

    <section
      #panel
      id="assistant-panel"
      class="assistant-window"
      [class.expanded]="assistantExpanded"
      [hidden]="!assistantOpen"
      role="dialog"
      aria-labelledby="assistant-title"
      tabindex="-1"
      (keydown.escape)="minimizeAssistant(); $event.stopPropagation()"
    >
      <div class="assistant-bar">
        <div class="assistant-heading">
          <h2 id="assistant-title" tabindex="-1"><i class="fa-solid fa-robot" aria-hidden="true"></i> Asistente IA</h2>
          <p>Conversa o selecciona documentos para añadir contexto.</p>
        </div>
        <div class="assistant-controls" role="group" aria-label="Controles del asistente">
          <button type="button" aria-label="Minimizar asistente" title="Minimizar" (click)="minimizeAssistant()">
            <i class="fa-solid fa-minus" aria-hidden="true"></i>
          </button>
          <button
            type="button"
            [attr.aria-label]="assistantExpanded ? 'Restaurar tamaño' : 'Ampliar asistente'"
            [title]="assistantExpanded ? 'Restaurar tamaño' : 'Ampliar asistente'"
            (click)="assistantExpanded = !assistantExpanded"
          >
            <i [class]="assistantExpanded ? 'fa-solid fa-compress' : 'fa-solid fa-expand'" aria-hidden="true"></i>
          </button>
          <button type="button" aria-label="Cerrar asistente" title="Cerrar" (click)="closeAssistant()">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      @defer (when assistantOpen) {
        <app-ai-view />
      } @loading {
        <p class="assistant-notice" role="status">Cargando asistente…</p>
      } @error {
        <p class="assistant-notice" role="alert">No se pudo cargar el asistente. Recarga el visor para reintentar.</p>
      }
    </section>
    <button
      #launcher
      type="button"
      class="btn assistant-launcher"
      data-testid="ai-launcher"
      aria-controls="assistant-panel"
      [attr.aria-expanded]="assistantOpen"
      (click)="toggleAssistant($event, panel)"
    >
      <i class="fa-solid fa-robot" aria-hidden="true"></i> Asistente IA
    </button>
  `,
  styles: [
    `
      .viewer-header {
        height: auto;
        min-height: 3.75rem;
        flex-wrap: wrap;
        padding: 0.5rem 0.75rem;
        background: color-mix(in srgb, var(--color-panel) 96%, transparent);
      }

      .viewer-nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem;
        margin-inline-start: auto;
      }

      .viewer-nav .btn {
        gap: 0.5rem;
        border-color: transparent;
        white-space: nowrap;
      }

      .viewer-nav .btn:not(.primary):not(:hover) {
        background: transparent;
      }

      @media (max-width: 52rem) {
        .viewer-nav {
          width: 100%;
          margin-inline-start: 0;
        }
      }

      .approval-count {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-width: 1.2rem;
        height: 1.2rem;
        border-radius: 999px;
        background: #dc2626;
        color: white;
        font-size: 0.7rem;
        font-weight: 700;
        padding: 0 0.25rem;
      }
    `,
  ],
})
export class AppShellComponent implements OnInit {
  protected readonly approvals = inject(ApprovalsStateService);
  protected readonly aiActions = inject(AiActionsService);
  private readonly injector = inject(Injector);
  private readonly launcher = viewChild<ElementRef<HTMLButtonElement>>('launcher');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private lastAssistantTrigger?: HTMLElement;
  private openedActionId = '';
  protected assistantOpen = false;
  protected assistantExpanded = false;

  constructor() {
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
    { key: 'activity', label: 'Actividad', icon: 'fa-wave-square', enabled: true },
    { key: 'project', label: 'Proyecto', icon: 'fa-folder-open', enabled: true },
    { key: 'terminal', label: 'Terminal', icon: 'fa-terminal', enabled: true },
  ];
}
