import { Component, computed, inject, signal } from '@angular/core';

import {
  DESIGN_LABELS,
  EXTERNAL_LINK_REL,
  EXTERNAL_LINK_TARGET,
  extractMermaidBlocks,
  safeExternalUrl,
  type DesignArtifact,
  type DesignSectionState,
  type MermaidBlock,
  type Problem,
  type ReminderKey,
} from '../models/pre-construction.models';
import { PreConstructionRemindersService } from '../services/pre-construction-reminders.service';
import { MermaidRendererComponent } from '../mermaid-renderer/mermaid-renderer.component';

function hasContent(artifact: DesignArtifact): boolean {
  return Boolean(artifact.exists && typeof artifact.content === 'string' && artifact.content.trim());
}

/**
 * Vista/pestaña «Diseño (Pre-Construction)» (ruta perezosa `/design`).
 * Muestra las secciones «Base de datos» y «Mockups» desde las señales de
 * `PreConstructionRemindersService` (contrato C3), con estados propios,
 * enlace externo validado y acción de marcar aprobado.
 */
@Component({
  selector: 'app-design-view',
  standalone: true,
  imports: [MermaidRendererComponent],
  template: `
    <div data-testid="design-view" class="design-view flex flex-col gap-4 p-4">
      <header class="flex flex-col gap-1">
        <h1 class="text-lg font-semibold">Diseño (Pre-Construction)</h1>
        <p class="text-sm text-dim">
          Revisa el esquema de base de datos y los mockups refinados del intent seleccionado.
        </p>
      </header>

      @if (error(); as problem) {
        <div
          role="alert"
          aria-live="assertive"
          data-testid="design-error"
          class="design-error flex flex-wrap items-center gap-2 border border-border rounded-md p-2 text-sm"
        >
          <span>{{ problem.detail || problem.title }}</span>
          <button
            type="button"
            class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
            data-testid="design-retry"
            (click)="retry()"
          >
            {{ labels.retry }}
          </button>
        </div>
      }

      <section
        data-testid="design-section-database"
        aria-labelledby="design-heading-database"
        class="design-section flex flex-col gap-2 border border-border rounded-lg p-3"
      >
        <div class="flex flex-wrap items-center gap-2">
          <h2 id="design-heading-database" class="text-base font-semibold">Base de datos</h2>
          @if (databaseApproved()) {
            <span data-testid="design-status-database" class="text-xs font-semibold">Aprobado</span>
          }
          @if (canApproveDatabase()) {
            <button
              type="button"
              class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
              data-testid="design-approve-database"
              [disabled]="approving() === 'database'"
              [attr.aria-busy]="approving() === 'database'"
              (click)="approve('database')"
            >
              Marcar como aprobado
            </button>
          }
        </div>
        @switch (databaseSection()) {
          @case ('loading') {
            <p
              role="status"
              aria-live="polite"
              aria-busy="true"
              data-testid="design-loading-database"
              class="text-sm text-dim"
            >
              Cargando…
            </p>
          }
          @case ('not-applicable') {
            <p role="status" data-testid="design-not-applicable-database" class="text-sm font-semibold">
              {{ notApplicableLabel }}
            </p>
          }
          @case ('error') {
            <p role="status" data-testid="design-section-error-database" class="text-sm text-dim">
              {{ labels.databaseError }}
            </p>
          }
          @case ('empty') {
            <p role="status" data-testid="design-empty-database" class="text-sm text-dim">
              {{ labels.databaseEmpty }}
            </p>
          }
          @case ('ready') {
            @if (databaseBlocks().length > 0) {
              <div class="design-database-blocks flex flex-col gap-3" data-testid="design-database-blocks">
                @for (block of databaseBlocks(); track block.index) {
                  <app-mermaid-renderer [source]="block.source" />
                }
              </div>
            } @else {
              <p role="status" data-testid="design-database-no-erd" class="text-sm text-dim">
                {{ labels.databaseNoErd }}
              </p>
              <pre
                data-testid="design-database-content"
                class="design-content overflow-auto border border-border rounded-md p-2 m-0 text-sm"
              ><code>{{ databaseContent() }}</code></pre>
            }
          }
        }
      </section>

      <section
        data-testid="design-section-mockups"
        aria-labelledby="design-heading-mockups"
        class="design-section flex flex-col gap-2 border border-border rounded-lg p-3"
      >
        <div class="flex flex-wrap items-center gap-2">
          <h2 id="design-heading-mockups" class="text-base font-semibold">Mockups</h2>
          @if (uiMockupsApproved()) {
            <span data-testid="design-status-uiMockups" class="text-xs font-semibold">Aprobado</span>
          }
          @if (canApproveUiMockups()) {
            <button
              type="button"
              class="btn focus-visible:outline-2 focus-visible:outline-offset-2"
              data-testid="design-approve-uiMockups"
              [disabled]="approving() === 'uiMockups'"
              [attr.aria-busy]="approving() === 'uiMockups'"
              (click)="approve('uiMockups')"
            >
              Marcar como aprobado
            </button>
          }
        </div>
        @switch (uiMockupsSection()) {
          @case ('loading') {
            <p
              role="status"
              aria-live="polite"
              aria-busy="true"
              data-testid="design-loading-uiMockups"
              class="text-sm text-dim"
            >
              Cargando…
            </p>
          }
          @case ('not-applicable') {
            <p role="status" data-testid="design-not-applicable-uiMockups" class="text-sm font-semibold">
              {{ notApplicableLabel }}
            </p>
          }
          @case ('error') {
            <p role="status" data-testid="design-section-error-uiMockups" class="text-sm text-dim">
              {{ labels.mockupsError }}
            </p>
          }
          @case ('empty') {
            <p role="status" data-testid="design-empty-uiMockups" class="text-sm text-dim">
              {{ labels.mockupsEmpty }}
            </p>
          }
          @case ('ready') {
            <pre
              data-testid="design-mockups-content"
              class="design-content overflow-auto border border-border rounded-md p-2 m-0 text-sm"
            ><code>{{ uiMockupsContent() }}</code></pre>
          }
        }
        @if (uiMockupsSection() === 'ready' || uiMockupsSection() === 'empty') {
          @if (externalLink(); as href) {
            <a
              data-testid="design-external-link"
              class="design-external-link focus-visible:outline-2 focus-visible:outline-offset-2"
              [href]="href"
              [attr.target]="externalLinkTarget"
              [attr.rel]="externalLinkRel"
              >{{ labels.externalLink }}</a
            >
          } @else {
            <p role="status" data-testid="design-external-empty" class="text-sm text-dim">
              {{ labels.externalEmpty }}
            </p>
          }
        }
      </section>
    </div>
  `,
})
export class DesignViewComponent {
  readonly reminders = inject(PreConstructionRemindersService);

  readonly labels = DESIGN_LABELS;
  readonly notApplicableLabel = DESIGN_LABELS.notApplicable;
  readonly externalLinkTarget = EXTERNAL_LINK_TARGET;
  readonly externalLinkRel = EXTERNAL_LINK_REL;

  readonly approving = signal<ReminderKey | null>(null);
  readonly error = computed<Problem | null>(() => this.reminders.error());

  readonly databaseArtifact = computed<DesignArtifact>(() => this.reminders.databaseArtifact());
  readonly uiMockupsArtifact = computed<DesignArtifact>(() => this.reminders.uiMockupsArtifact());

  readonly databaseContent = computed<string>(() => {
    const artifact = this.reminders.databaseArtifact();
    return artifact.exists && typeof artifact.content === 'string' ? artifact.content : '';
  });
  readonly uiMockupsContent = computed<string>(() => {
    const artifact = this.reminders.uiMockupsArtifact();
    return artifact.exists && typeof artifact.content === 'string' ? artifact.content : '';
  });
  readonly databaseBlocks = computed<MermaidBlock[]>(() => extractMermaidBlocks(this.databaseContent()));
  readonly externalLink = computed<string | null>(() =>
    safeExternalUrl(this.reminders.configuration().uiMockups.externalUrl),
  );

  private readonly databaseHasContent = computed<boolean>(() => hasContent(this.reminders.databaseArtifact()));
  private readonly uiMockupsHasContent = computed<boolean>(() => hasContent(this.reminders.uiMockupsArtifact()));

  readonly databaseSection = computed<DesignSectionState>(() =>
    this.sectionState('database', this.databaseHasContent()),
  );
  readonly uiMockupsSection = computed<DesignSectionState>(() =>
    this.sectionState('uiMockups', this.uiMockupsHasContent()),
  );

  readonly databaseApproved = computed<boolean>(() => this.reminders.configuration().database.status === 'approved');
  readonly uiMockupsApproved = computed<boolean>(() => this.reminders.configuration().uiMockups.status === 'approved');
  readonly canApproveDatabase = computed<boolean>(
    () =>
      this.reminders.configuration().database.status === 'drafted' &&
      this.reminders.databaseArtifact().exists &&
      this.reminders.applicability().database === 'applies',
  );
  readonly canApproveUiMockups = computed<boolean>(
    () =>
      this.reminders.configuration().uiMockups.status === 'drafted' &&
      this.reminders.uiMockupsArtifact().exists &&
      this.reminders.applicability().uiMockups === 'applies',
  );

  private sectionState(key: ReminderKey, contentAvailable: boolean): DesignSectionState {
    if (this.reminders.loading()) return 'loading';
    if (this.reminders.error() && !contentAvailable) return 'error';
    if (this.reminders.applicability()[key] === 'not-applicable') return 'not-applicable';
    return contentAvailable ? 'ready' : 'empty';
  }

  /** Marca el recordatorio indicado como aprobado (FR4.4, W5). */
  async approve(key: ReminderKey): Promise<void> {
    if (this.approving()) return;
    this.approving.set(key);
    try {
      await this.reminders.approveReminder(key);
    } catch {
      // El servicio expone el fallo en `error`; se conserva el último estado válido.
    } finally {
      this.approving.set(null);
    }
  }

  /** Reintenta la carga del intent seleccionado reutilizando `load` del servicio (W1/W6). */
  retry(): void {
    const intent = this.reminders.intent();
    if (intent) {
      this.reminders.load(intent);
      return;
    }
    const service = this.reminders as unknown as { retry?: () => void };
    if (typeof service.retry === 'function') service.retry();
    else this.reminders.load('');
  }
}
