import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

interface ShellTab {
  readonly key: string;
  readonly label: string;
  readonly icon: string;
  readonly enabled: boolean;
}

/**
 * Shell raíz de la aplicación: cabecera con pestañas y `router-outlet`.
 * En la unidad U1 solo la pestaña de Intents está habilitada; el resto se
 * muestra deshabilitado hasta que sus unidades las implementen.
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
})
export class AppShellComponent {
  readonly tabs: readonly ShellTab[] = [
    { key: 'intents', label: 'Intents', icon: 'fa-diagram-project', enabled: true },
    { key: 'pipeline', label: 'Pipeline', icon: 'fa-bars-staggered', enabled: true },
    { key: 'approvals', label: 'Aprobaciones', icon: 'fa-check-double', enabled: false },
    { key: 'activity', label: 'Actividad', icon: 'fa-bolt', enabled: false },
  ];
}
