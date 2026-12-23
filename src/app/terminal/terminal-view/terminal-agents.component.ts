import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { eventTriggersRefresh } from '../../intents/models/intent-view.models';
import { eventLabel, type ActivityEventView } from '../../activity/models/activity-view.models';
import { ActivityDataService } from '../../activity/services/activity-data.service';

@Component({
  selector: 'app-terminal-agents',
  standalone: true,
  imports: [DatePipe],
  template: `
    <section class="relative min-w-0" aria-labelledby="terminal-agents-heading">
      <div class="flex flex-wrap items-center gap-2">
        <h2 id="terminal-agents-heading" class="text-sm font-semibold">
          <i class="fa-solid fa-robot text-brand" aria-hidden="true"></i> Agentes y subagentes
        </h2>
        <span
          class="inline-flex items-center gap-1.5 rounded-full bg-panel-2 px-2 py-1 text-xs text-dim"
          data-testid="terminal-agents-count"
        >
          @if (status() === 'success') {
            <i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i>
            {{ agents().length }} con actividad histórica
          } @else if (status() === 'loading') {
            <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
            Cargando actividad histórica…
          } @else {
            <i class="fa-solid fa-triangle-exclamation text-red" aria-hidden="true"></i>
            Error de actividad histórica
          }
        </span>
        <button
          class="btn shrink-0"
          type="button"
          data-testid="terminal-agents-toggle"
          [attr.aria-expanded]="expanded()"
          [attr.aria-label]="expanded() ? 'Minimizar actividad' : 'Mostrar actividad'"
          [attr.title]="expanded() ? 'Minimizar actividad' : 'Mostrar actividad'"
          aria-controls="terminal-agents-detail"
          (click)="expanded.set(!expanded())"
        >
          <i [class]="expanded() ? 'fa-solid fa-chevron-up' : 'fa-solid fa-chevron-down'" aria-hidden="true"></i>
        </button>
      </div>
      @if (expanded()) {
        <div
          id="terminal-agents-detail"
          class="absolute top-full left-0 z-20 mt-2 max-h-[min(60vh,24rem)] w-80 max-w-[90vw] overflow-y-auto overscroll-contain rounded-lg border border-border bg-panel p-3 shadow-lg"
          role="region"
          aria-label="Detalle de actividad histórica"
          tabindex="0"
        >
          <p class="mt-1 text-xs text-dim">La auditoría no confirma si los agentes siguen ejecutándose.</p>
          @if (status() === 'loading') {
            <p class="mt-2 text-xs text-dim">Cargando actividad…</p>
          } @else if (status() === 'error') {
            <p class="mt-2 text-xs text-red" role="alert">No se pudo cargar la actividad de los agentes.</p>
            <button class="btn mt-2" type="button" data-testid="terminal-agents-retry" (click)="load()">
              <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
              Reintentar
            </button>
          } @else if (!agents().length) {
            <p class="mt-2 text-xs text-dim">No hay actividad de agentes registrada recientemente.</p>
          } @else {
            <ul class="mt-3 flex flex-wrap gap-2" aria-label="Última actividad de agentes">
              @for (agent of agents(); track agent.actor) {
                <li
                  class="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-panel-2 px-3 py-2"
                  data-testid="terminal-agent"
                >
                  <span class="agent-icon text-brand" aria-hidden="true">
                    <i
                      [class]="
                        agent.event === 'SUBAGENT_DISPATCHED' ? 'fa-solid fa-diagram-project' : 'fa-solid fa-robot'
                      "
                    ></i>
                  </span>
                  <span class="min-w-0">
                    <span class="block break-all text-xs font-semibold">{{ agent.actor }}</span>
                    <span class="block text-xs text-dim">
                      {{ label(agent.event) }}{{ agent.stage ? ' · ' + agent.stage : '' }}
                    </span>
                    <time class="block text-xs text-dim" [attr.datetime]="agent.timestamp">
                      Última actividad: {{ agent.timestamp | date: 'dd/MM/yyyy, HH:mm:ss' }}
                    </time>
                  </span>
                </li>
              }
            </ul>
          }
        </div>
      }
    </section>
  `,
})
export class TerminalAgentsComponent implements OnInit, OnDestroy {
  private readonly data = inject(ActivityDataService);
  private feed?: Subscription;
  private events?: Subscription;
  protected readonly agents = signal<readonly ActivityEventView[]>([]);
  protected readonly expanded = signal(false);
  protected readonly status = signal<'loading' | 'success' | 'error'>('loading');
  protected readonly label = eventLabel;

  ngOnInit(): void {
    this.load();
    this.events = this.data.subscribeEvents().subscribe({
      next: (event) => {
        if (eventTriggersRefresh(event)) this.load();
      },
      error: () => {
        this.status.set('error');
      },
    });
  }

  ngOnDestroy(): void {
    this.feed?.unsubscribe();
    this.events?.unsubscribe();
  }

  protected load(): void {
    this.feed?.unsubscribe();
    this.feed = this.data.getActivity().subscribe({
      next: (feed) => {
        const byActor = new Map<string, ActivityEventView>();
        for (const event of [...feed.events].sort((a, b) => b.timestamp.localeCompare(a.timestamp))) {
          if (!/^(?:aidlc-.*agent|.*-agent|subagent)$/i.test(event.actor) || byActor.has(event.actor)) continue;
          byActor.set(event.actor, event);
        }
        this.agents.set([...byActor.values()].slice(0, 12));
        this.status.set('success');
      },
      error: () => this.status.set('error'),
    });
  }
}
