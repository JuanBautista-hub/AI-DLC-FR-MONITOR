import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ApprovalsStateService } from '../approvals/services/approvals-state.service';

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
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header>
      <div class="brand">
        <span class="logo">AI</span>
        <div class="min-w-0">
          <div class="brand-title">AI-DLC</div>
          <div class="brand-sub">Observabilidad del visor</div>
        </div>
      </div>
      <nav class="ml-auto flex items-center gap-1" aria-label="Secciones">
        @for (tab of tabs; track tab.key) {
          @if (tab.enabled) {
            <a
              class="btn"
              [routerLink]="['/', tab.key]"
              routerLinkActive="primary"
              ariaCurrentWhenActive="page"
              [attr.data-testid]="'tab-' + tab.key"
            >
              <i [class]="'fa-solid ' + tab.icon"></i>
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
              <i [class]="'fa-solid ' + tab.icon"></i>
              <span>{{ tab.label }}</span>
            </span>
          }
        }
      </nav>
    </header>

    <main class="flex-1 min-h-0">
      <router-outlet />
    </main>
  `,
  styles: [
    `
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

  ngOnInit(): void {
    this.approvals.load();
  }
  readonly tabs: readonly ShellTab[] = [
    { key: 'intents', label: 'Intents', icon: 'fa-diagram-project', enabled: true },
    { key: 'approvals', label: 'Aprobaciones', icon: 'fa-check-double', enabled: true },
    { key: 'activity', label: 'Actividad', icon: 'fa-bolt', enabled: true },
  ];
}
