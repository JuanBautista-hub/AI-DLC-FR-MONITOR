import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  Injector,
  OnInit,
  afterNextRender,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { finalize, firstValueFrom } from 'rxjs';
import { AiActionsService } from '../../ai/ai-actions.service';
import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { ApprovalsPanelComponent } from '../../approvals/approvals-panel/approvals-panel.component';
import { ApprovalsStateService } from '../../approvals/services/approvals-state.service';
import {
  renderMarkdownBlocks,
  slugifyHeading,
  type RenderedMarkdownBlock,
} from '../../document/models/document-view.models';
import { markdownReferenceFromClick, resolveMarkdownReference } from '../../document/models/markdown-file-reference';
import { SelectedDocumentService } from '../../document/services/selected-document.service';
import {
  createStoredDraft,
  DRAFT_STORAGE_KEY,
  FileEditor,
  FileTabs,
  parseStoredDraft,
  type AgentFile,
  type FileSnapshot,
  type IntentFileLocation,
  type StoredDraft,
} from './terminal-file.models';
import { fileTypeLabel, mediaKind } from '../../document/models/source-file-type';
import { SourceViewerComponent } from '../../document/source-viewer/source-viewer.component';
import { MediaViewerComponent } from '../../document/media-viewer/media-viewer.component';
import { DocumentContentComponent } from '../../document/document-content/document-content.component';
import { TerminalAgentsComponent } from './terminal-agents.component';
import { AgentTerminalComponent } from './agent-terminal.component';
import { ConfirmationDialogComponent } from '../../shared/confirmation-dialog/confirmation-dialog.component';
import { MermaidRendererComponent } from '../../pre-construction/mermaid-renderer/mermaid-renderer.component';

@Component({
  selector: 'app-terminal-view',
  standalone: true,
  imports: [
    ConfirmationDialogComponent,
    SourceViewerComponent,
    MediaViewerComponent,
    DocumentContentComponent,
    ApprovalsPanelComponent,
    TerminalAgentsComponent,
    AgentTerminalComponent,
    MermaidRendererComponent,
  ],
  host: { class: 'block' },
  template: `
    <section class="terminal-page flex w-full min-w-0 flex-col px-3 pt-1.5 pb-4" aria-labelledby="terminal-heading">
      <h1 id="terminal-heading" class="sr-only">Terminal y archivos</h1>
      <div class="min-w-0" data-testid="terminal-top-row">
        <div class="min-w-0 rounded-lg border border-border bg-panel">
          <div class="flex min-h-[38px] min-w-0 flex-wrap items-center gap-2 px-2" data-testid="terminal-toolbar">
            <button
              type="button"
              class="btn"
              aria-label="Cambiar espacio de trabajo"
              title="Cambiar espacio de trabajo"
              [disabled]="editor.busy"
              (click)="showWorkspaceConfirmation.set(true)"
            >
              <i class="fa-solid fa-arrow-right-arrow-left" aria-hidden="true"></i>
            </button>
            <app-terminal-agents />
            <span class="h-6 w-px shrink-0 bg-border" data-testid="terminal-divider" aria-hidden="true"></span>
            <div
              class="ml-auto flex min-w-0 items-center gap-2"
              role="group"
              aria-label="Terminal"
              [attr.aria-busy]="externalPending()"
            >
              <h2 class="shrink-0 text-sm font-semibold">
                <i class="fa-solid fa-terminal" aria-hidden="true"></i> Terminal
              </h2>
              <button
                #agentTerminalToggle
                type="button"
                class="btn"
                data-testid="agent-terminal-toggle"
                aria-label="Terminal del agente"
                title="Terminal del agente"
                aria-controls="agent-terminal-panel"
                [attr.aria-expanded]="showAgentTerminal()"
                (click)="showAgentTerminal.set(true)"
              >
                <i class="fa-solid fa-robot" aria-hidden="true"></i>
              </button>
              <div class="relative shrink-0">
                <button
                  type="button"
                  class="btn"
                  data-testid="windows-terminal-toggle"
                  aria-label="Abrir terminal"
                  title="Abrir terminal"
                  aria-controls="windows-terminal-options"
                  [attr.aria-expanded]="showTerminalOptions()"
                  (click)="showTerminalOptions.set(!showTerminalOptions())"
                >
                  <i class="fa-solid fa-ellipsis" aria-hidden="true"></i>
                </button>
                <div
                  id="windows-terminal-options"
                  class="absolute top-full right-0 z-50 mt-2 flex w-max flex-col gap-2 rounded-lg border border-border bg-panel p-2 shadow-lg"
                  [hidden]="!showTerminalOptions()"
                >
                  <button
                    type="button"
                    class="btn primary"
                    data-testid="windows-terminal-window"
                    aria-label="Nueva ventana de terminal"
                    [disabled]="!token || externalPending()"
                    (click)="openWindowsTerminal('window')"
                  >
                    <i class="fa-solid fa-window-maximize" aria-hidden="true"></i>
                    Nueva ventana
                  </button>
                  <button
                    type="button"
                    class="btn"
                    data-testid="windows-terminal-tab"
                    aria-label="Nueva pestaña de terminal"
                    [disabled]="!token || externalPending()"
                    (click)="openWindowsTerminal('tab')"
                  >
                    <i class="fa-solid fa-plus" aria-hidden="true"></i>
                    Nueva pestaña
                  </button>
                </div>
              </div>
            </div>
          </div>
          @if (showWorkspaceConfirmation()) {
            <app-confirmation-dialog
              title="Cambiar espacio de trabajo"
              [message]="
                editor.dirty
                  ? 'Hay cambios sin guardar. Si continúas se descartarán.'
                  : '¿Quieres cambiar de espacio de trabajo?'
              "
              confirmLabel="Cambiar"
              (cancelled)="showWorkspaceConfirmation.set(false)"
              (confirmed)="changeWorkspace()"
            />
          }
          @if (projectCopyStatus()) {
            <p class="px-3 pb-2 text-xs text-dim" role="status">{{ projectCopyStatus() }}</p>
          }
          @if (storedDraft(); as draft) {
            <div
              class="flex flex-wrap items-center gap-2 border-t border-border bg-panel-2/60 px-3 py-2 text-xs text-dim"
              role="status"
              data-testid="draft-recovery"
            >
              <i class="fa-solid fa-clock-rotate-left text-brand" aria-hidden="true"></i>
              <span>Borrador sin guardar conservado localmente ({{ draft.path }}).</span>
              <button type="button" class="btn" data-testid="copy-stored-draft" (click)="copyStoredDraft()">
                <i class="fa-regular fa-copy" aria-hidden="true"></i>
                Copiar borrador
              </button>
              <button type="button" class="btn" data-testid="discard-stored-draft" (click)="discardStoredDraft()">
                <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
                Descartar copia local
              </button>
            </div>
          }
          @if (externalError(); as message) {
            <p
              role="alert"
              class="flex items-center gap-1.5 border-t border-border px-3 py-2 text-xs text-red"
              data-testid="windows-terminal-error"
            >
              <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
              {{ message }}
            </p>
          }
        </div>
      </div>
      @if (showAgentTerminal()) {
        <app-agent-terminal
          id="agent-terminal-panel"
          [token]="token"
          [projectRoot]="project"
          (closed)="onAgentTerminalClosed()"
        />
      }

      @if (project) {
        <div
          class="flex min-w-0 items-center gap-1.5 px-4 pt-1.5 pb-1 text-xs text-dim"
          data-testid="terminal-path-row"
        >
          <i class="fa-solid fa-folder-tree shrink-0 text-brand" aria-hidden="true"></i>
          <span class="shrink-0">Ruta de trabajo:</span>
          <code class="min-w-0 truncate" data-testid="terminal-path" [title]="project">{{ project }}</code>
          <button
            type="button"
            class="btn terminal-path-copy shrink-0"
            aria-label="Copiar ruta"
            title="Copiar ruta"
            (click)="copyProjectPath()"
          >
            <i class="fa-regular fa-copy" aria-hidden="true"></i>
          </button>
        </div>
      }

      <div
        class="terminal-file-workspace mx-3 grid min-h-0 flex-1 items-stretch overflow-hidden rounded-lg border border-border bg-panel md:grid-cols-[clamp(12rem,25%,22rem)_minmax(0,1fr)]"
      >
        <div
          class="flex min-h-0 min-w-0 flex-col border-b border-border md:border-r md:border-b-0"
          role="complementary"
          aria-label="Archivos del proyecto"
        >
          <div
            role="group"
            aria-label="Lista de archivos"
            class="flex flex-wrap gap-1 border-b border-border bg-panel-2/40 p-2"
          >
            <button
              type="button"
              class="btn flex-1 justify-center aria-pressed:bg-panel aria-pressed:font-semibold aria-pressed:shadow-sm"
              [attr.aria-pressed]="!showReviewFiles()"
              (click)="showReviewFiles.set(false)"
            >
              <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              Editados
            </button>
            <button
              type="button"
              class="btn flex-1 justify-center aria-pressed:bg-panel aria-pressed:font-semibold aria-pressed:shadow-sm"
              [attr.aria-pressed]="showReviewFiles()"
              (click)="showReviewFiles.set(true)"
            >
              <i class="fa-solid fa-clipboard-check" aria-hidden="true"></i>
              Por revisar ({{ approvals.pending().length }})
            </button>
          </div>
          @if (showReviewFiles()) {
            <div class="terminal-file-list min-h-0 max-h-[50vh] flex-1 overflow-auto p-2">
              <app-approvals-panel
                [approvals]="approvals.pending()"
                [status]="approvals.pendingStatus()"
                [error]="approvals.pendingError()"
                [documentButtonsDisabled]="editor.busy || !token"
                [showReviewContext]="true"
                [selectedDocumentPath]="reviewDocumentPath"
                (retry)="approvals.refresh()"
                (openDocument)="openReviewFile($event)"
              />
            </div>
          } @else {
            <div
              class="flex items-center justify-between gap-2 border-b border-border px-2 py-1.5"
              data-testid="intent-active-bar"
            >
              <h2 id="edited-files-heading" class="min-w-0 flex-1">
                <button
                  type="button"
                  class="flex w-full min-w-0 cursor-pointer items-center rounded-md px-1.5 py-1 text-left text-xs font-semibold text-ink hover:bg-panel-2 hover:text-brand"
                  data-testid="intent-picker-open"
                  aria-haspopup="dialog"
                  title="Cambiar intent"
                  [attr.aria-label]="'Cambiar intent. Actual: ' + activeIntentLabel()"
                  (click)="openIntentDialog()"
                >
                  <i class="fa-solid fa-diagram-project me-1.5 shrink-0 text-[10px] text-brand" aria-hidden="true"></i>
                  <span class="min-w-0 truncate">{{ activeIntentLabel() }}</span>
                </button>
              </h2>
              <button
                type="button"
                class="btn shrink-0 px-2!"
                data-testid="refresh-files"
                [disabled]="overviewLoading || editor.busy"
                aria-label="Actualizar archivos"
                title="Actualizar archivos"
                (click)="refreshOverview()"
              >
                <i
                  class="fa-solid"
                  [class.fa-rotate]="!overviewLoading"
                  [class.fa-spinner]="overviewLoading"
                  [class.fa-spin]="overviewLoading"
                  aria-hidden="true"
                ></i>
              </button>
            </div>
            @if (latestEdited; as latest) {
              <div class="border-b border-border px-2 py-1.5" data-testid="latest-modified">
                <button
                  type="button"
                  class="flex w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[10.5px] hover:bg-panel-2"
                  [title]="'Abrir último modificado: ' + latest.path"
                  [disabled]="editor.busy"
                  (click)="open(latest.path)"
                >
                  <i class="fa-solid fa-clock-rotate-left shrink-0 text-[10px] text-orange" aria-hidden="true"></i>
                  <span class="shrink-0 font-semibold text-orange">Último modificado</span>
                  <span class="min-w-0 truncate font-semibold text-ink">{{ filename(latest.path) }}</span>
                </button>
              </div>
            }
            @if (intentFilter()) {
              <div
                class="terminal-file-list min-h-0 max-h-[50vh] flex-1 overflow-auto p-1.5"
                aria-label="Árbol de archivos del intent"
              >
                @if (treeError()) {
                  <div role="alert" class="mb-2 flex flex-col gap-1.5 px-2 py-1 text-xs text-red">
                    <span class="flex items-start gap-1.5">
                      <i class="fa-solid fa-triangle-exclamation mt-0.5" aria-hidden="true"></i>
                      <span>{{ treeError() }}</span>
                    </span>
                    <button type="button" class="btn self-start" (click)="loadTree()">
                      <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
                      Reintentar
                    </button>
                  </div>
                }
                @if (treeLoading()) {
                  <p role="status" class="flex items-center gap-1.5 px-2 py-1 text-xs text-dim">
                    <i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i>
                    Cargando archivos…
                  </p>
                }
                @for (entry of treeRows; track entry.path) {
                  <div [style.padding-left.rem]="entry.depth">
                    <button
                      type="button"
                      class="file-row flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs"
                      [attr.data-testid]="entry.dir ? 'tree-directory' : 'tree-file'"
                      [attr.aria-expanded]="entry.dir ? expandedDirectories().has(entry.path) : null"
                      [attr.aria-current]="!entry.dir && editor.current?.path === entry.projectPath ? 'true' : null"
                      [title]="entry.path"
                      [disabled]="editor.busy"
                      (click)="entry.dir ? toggleDirectory(entry.path) : open(entry.projectPath)"
                    >
                      @if (entry.dir) {
                        <i
                          [class]="
                            expandedDirectories().has(entry.path)
                              ? 'fa-solid fa-chevron-down w-3 shrink-0 text-[0.625rem] text-dim'
                              : 'fa-solid fa-chevron-right w-3 shrink-0 text-[0.625rem] text-dim'
                          "
                          aria-hidden="true"
                        ></i>
                        <i
                          [class]="
                            expandedDirectories().has(entry.path)
                              ? 'fa-solid fa-folder-open w-4 shrink-0 text-brand'
                              : 'fa-solid fa-folder w-4 shrink-0 text-brand'
                          "
                          aria-hidden="true"
                        ></i>
                      } @else {
                        <span class="w-3 shrink-0" aria-hidden="true"></span>
                        <i [class]="fileIcon(entry.name) + ' w-4 shrink-0'" aria-hidden="true"></i>
                      }
                      <span class="min-w-0 flex-1 truncate">{{ entry.name }}</span>
                      @if (!entry.dir && isLatestModified(entry.projectPath)) {
                        <span
                          class="shrink-0 rounded bg-orange-soft px-1.5 py-0.5 text-[9px] font-semibold text-orange"
                          title="Último modificado"
                          data-testid="tree-latest"
                        >
                          Último
                        </span>
                      } @else if (!entry.dir && isModified(entry.projectPath)) {
                        <span
                          class="shrink-0 text-orange"
                          title="Modificado"
                          aria-label="Modificado"
                          data-testid="tree-modified"
                        >
                          <i class="fa-solid fa-pen text-[9px]" aria-hidden="true"></i>
                        </span>
                      }
                    </button>
                  </div>
                }
                @if (!treeLoading() && !treeError() && treeRows.length === 0) {
                  <p class="px-2 py-3 text-xs text-dim">No hay archivos en este intent.</p>
                }
              </div>
            } @else {
              <div class="flex min-w-0 items-center gap-1.5 border-b border-border p-2">
                <label for="edited-file-search" class="sr-only">Buscar archivos por nombre, ruta o tipo</label>
                <div class="relative min-w-0 flex-1">
                  <i
                    class="fa-solid fa-magnifying-glass pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-[0.6875rem] text-dim"
                    aria-hidden="true"
                  ></i>
                  <input
                    id="edited-file-search"
                    type="search"
                    class="w-full min-w-0 rounded-md border border-border bg-panel py-1 ps-7 pe-2 text-xs"
                    placeholder="Buscar archivos…"
                    [value]="fileQuery()"
                    (input)="fileQuery.set($any($event.target).value)"
                  />
                </div>
                <button
                  type="button"
                  class="btn shrink-0 aria-pressed:bg-panel-2 aria-pressed:text-brand"
                  aria-label="Filtrar por tipo"
                  title="Filtrar por tipo"
                  [attr.aria-pressed]="!!fileTypeFilter()"
                  [attr.aria-controls]="showFileTypes() ? 'edited-file-type' : null"
                  [attr.aria-expanded]="showFileTypes()"
                  (click)="showFileTypes.set(!showFileTypes())"
                >
                  <i class="fa-solid fa-filter" aria-hidden="true"></i>
                </button>
              </div>
              @if (showFileTypes()) {
                <div class="border-b border-border p-2">
                  <label for="edited-file-type" class="sr-only">Tipo de archivo</label>
                  <select
                    id="edited-file-type"
                    class="w-full rounded-md border border-border bg-panel px-2 py-1 text-xs"
                    [value]="fileTypeFilter()"
                    (change)="fileTypeFilter.set($any($event.target).value)"
                  >
                    <option value="">Todos los tipos</option>
                    @for (type of availableFileTypes; track type) {
                      <option [value]="type">{{ type }}</option>
                    }
                  </select>
                </div>
              }
              <div class="flex flex-wrap items-center justify-between gap-1 border-b border-border px-2 py-1.5">
                <span class="inline-flex items-center gap-1.5 text-xs font-semibold" aria-live="polite">
                  <i class="fa-regular fa-file text-dim" aria-hidden="true"></i>
                  {{ visibleFiles.length }} {{ visibleFiles.length === 1 ? 'archivo' : 'archivos' }}
                </span>
              </div>
              @if (overviewError) {
                <p class="flex items-start gap-1.5 p-3 text-sm text-red" role="alert">
                  <i class="fa-solid fa-triangle-exclamation mt-0.5" aria-hidden="true"></i>
                  <span>{{ overviewError }}</span>
                </p>
                @if (editor.dirty) {
                  <button type="button" class="btn m-2" data-testid="copy-draft" (click)="copyDraft()">
                    <i class="fa-regular fa-copy" aria-hidden="true"></i>
                    Copiar borrador
                  </button>
                }
              }
              <ul
                class="terminal-file-list m-0 min-h-0 max-h-[50vh] flex-1 list-none overflow-auto p-0"
                aria-label="Lista de archivos editados"
              >
                @if (selection && !selectionIsEdited && matchesFileQuery(selection)) {
                  <li>
                    <button
                      type="button"
                      class="file-row block w-full px-2 py-1.5 text-left text-xs hover:bg-panel-2 aria-[current=true]:bg-panel-2"
                      data-testid="terminal-selected-document"
                      [disabled]="editor.busy"
                      [title]="selection"
                      [attr.aria-current]="editor.current?.path === selection ? 'true' : null"
                      (click)="open(selection)"
                    >
                      <span class="flex min-w-0 items-baseline justify-between gap-x-1">
                        <span class="inline-flex min-w-0 items-center gap-1.5 font-semibold">
                          <i class="fa-solid fa-eye w-3.5 shrink-0 text-brand" aria-hidden="true"></i>
                          <span class="min-w-0 truncate">{{ filename(selection) }}</span>
                        </span>
                        <span class="shrink-0 rounded-full bg-panel-2 px-1.5 text-[0.625rem] font-semibold text-dim">{{
                          fileType(selection)
                        }}</span>
                      </span>
                      <span class="block truncate pl-5 text-[0.6875rem] text-dim"
                        >Selección del visor · {{ selection }}</span
                      >
                    </button>
                  </li>
                }
                @for (file of visibleFiles; track file.path) {
                  <li>
                    <button
                      type="button"
                      class="file-row block w-full px-2 py-1.5 text-left text-xs hover:bg-panel-2 aria-[current=true]:bg-panel-2"
                      data-testid="agent-file"
                      [disabled]="editor.busy"
                      [title]="file.path"
                      [attr.aria-current]="editor.current?.path === file.path ? 'true' : null"
                      (click)="open(file.path)"
                    >
                      <span class="flex min-w-0 items-baseline justify-between gap-x-1">
                        <span class="min-w-0 truncate font-semibold">
                          <i
                            [class]="fileIcon(file.path) + ' mr-1 inline-block w-3.5 text-center'"
                            aria-hidden="true"
                          ></i>
                          {{ filename(file.path) }}
                        </span>
                        <span class="shrink-0 rounded-full bg-panel-2 px-1.5 text-[0.625rem] font-semibold text-dim">{{
                          fileType(file.path)
                        }}</span>
                      </span>
                      @if (file.path !== filename(file.path)) {
                        <span class="block truncate pl-3 text-[0.6875rem] text-dim">{{ file.path }}</span>
                      }
                    </button>
                  </li>
                } @empty {
                  @if (!overviewLoading && !(selection && !selectionIsEdited && matchesFileQuery(selection))) {
                    <li class="p-2 text-sm text-dim">
                      {{
                        fileQuery().trim() || fileTypeFilter()
                          ? 'No hay archivos que coincidan.'
                          : intentFilter()
                            ? 'No hay archivos editados para este intent.'
                            : 'No se detectaron cambios pendientes.'
                      }}
                    </li>
                  }
                }
              </ul>
            }
          }
        </div>

        <section
          #fileViewer
          class="file-viewer flex min-h-0 min-w-0 flex-col overflow-hidden"
          aria-labelledby="file-viewer-heading"
          [class.is-expanded]="expandedViewer() && !nativeFullscreen()"
          (fullscreenchange)="onViewerFullscreenChange(fileViewer)"
        >
          <div class="min-w-0" data-testid="file-viewer-header">
            @if (tabs.paths.length > 1) {
              <nav
                class="flex h-[30px] min-w-0 items-center overflow-x-auto border-b border-border bg-[#f8fafc] px-2"
                aria-label="Archivos abiertos"
                data-testid="file-tabs"
              >
                @for (path of tabs.paths; track path) {
                  <span
                    class="inline-flex h-full shrink-0 items-center border-b-2"
                    [class.border-brand]="editor.current?.path === path"
                    [class.border-transparent]="editor.current?.path !== path"
                  >
                    <button
                      type="button"
                      class="viewer-tab-title"
                      data-testid="file-tab"
                      [title]="path"
                      [attr.aria-current]="editor.current?.path === path ? 'page' : null"
                      (click)="open(path)"
                    >
                      {{ filename(path) }}
                    </button>
                    <button
                      type="button"
                      class="viewer-tab-close"
                      data-testid="file-tab-close"
                      [title]="'Cerrar ' + filename(path)"
                      [attr.aria-label]="'Cerrar ' + path"
                      [disabled]="editor.busy || !!editor.choices.length"
                      (click)="closeTab(path)"
                    >
                      <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                    </button>
                  </span>
                }
              </nav>
            }
            <div
              class="flex h-11 min-w-0 items-center gap-2 border-b border-border px-3"
              data-testid="viewer-identity-row"
            >
              <span
                class="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[5px] bg-brand-soft text-[8px] font-bold text-brand"
                aria-hidden="true"
              >
                @if (editor.current; as file) {
                  {{ fileTypeCode(file.path) }}
                } @else {
                  <i class="fa-solid fa-eye"></i>
                }
              </span>
              <h2
                id="file-viewer-heading"
                class="flex min-w-0 items-center gap-2 truncate text-[13px] font-bold text-ink"
                [title]="editor.current?.path || ''"
              >
                @if (editor.current; as file) {
                  <span class="truncate" data-testid="viewer-file-name">{{ filename(file.path) }}</span>
                  <span
                    class="shrink-0 rounded bg-panel-2 px-1.5 py-0.5 text-[9.5px] font-semibold text-dim"
                    data-testid="viewer-file-type"
                  >
                    {{ fileType(file.path) }}
                  </span>
                } @else {
                  <span class="shrink-0">Visor de archivos</span>
                }
              </h2>
              @if (editor.current; as file) {
                @if (tabs.paths.length <= 1) {
                  <button
                    type="button"
                    class="viewer-plain-icon shrink-0"
                    data-testid="file-tab-close"
                    [title]="'Cerrar ' + filename(file.path)"
                    [attr.aria-label]="'Cerrar ' + file.path"
                    [disabled]="editor.busy || !!editor.choices.length"
                    (click)="closeTab(file.path)"
                  >
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                  </button>
                }
                @if (editor.dirty) {
                  <span
                    class="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold text-orange"
                    data-testid="viewer-dirty"
                  >
                    <i class="fa-solid fa-circle text-[0.4rem]" aria-hidden="true"></i>
                    Sin guardar
                  </span>
                }
                <span
                  class="min-w-0 flex-1 truncate font-mono text-[10.5px] text-dim"
                  data-testid="viewer-file-path"
                  [title]="file.path"
                >
                  {{ file.path }}
                </span>
                <button
                  type="button"
                  class="viewer-plain-icon shrink-0"
                  data-testid="file-copy"
                  aria-label="Copiar ruta"
                  title="Copiar ruta"
                  (click)="copyFilePath(file.path)"
                >
                  <i class="fa-regular fa-copy" aria-hidden="true"></i>
                </button>
              }
              <button
                type="button"
                class="viewer-plain-icon ms-auto shrink-0"
                data-testid="viewer-fullscreen"
                [attr.aria-pressed]="expandedViewer()"
                [attr.title]="expandedViewer() ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa'"
                [attr.aria-label]="expandedViewer() ? 'Salir de pantalla completa' : 'Pantalla completa'"
                (click)="toggleViewerFullscreen(fileViewer)"
              >
                <i
                  class="fa-solid"
                  [class.fa-expand]="!expandedViewer()"
                  [class.fa-compress]="expandedViewer()"
                  aria-hidden="true"
                ></i>
              </button>
            </div>
          </div>
          <fieldset class="m-0 flex min-h-0 min-w-0 flex-1 flex-col border-0 p-0" [disabled]="editor.busy">
            @if (editor.current; as file) {
              <div
                class="viewer-tools flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-3 py-1.5"
                data-testid="viewer-tools-row"
              >
                @if (currentLocation; as location) {
                  <div
                    class="relative min-w-0 max-w-full"
                    data-testid="file-location"
                    aria-label="Etapa del archivo en AI-DLC"
                  >
                    <button
                      type="button"
                      class="inline-flex h-7 max-w-full items-center gap-1.5 rounded-md px-1.5 text-[10.5px] text-dim hover:bg-panel-2 hover:text-ink"
                      data-testid="file-location-toggle"
                      [attr.aria-expanded]="contextOpen()"
                      aria-controls="file-location-popover"
                      (click)="contextOpen.set(!contextOpen())"
                    >
                      <span class="inline-flex min-w-0 items-baseline gap-1" data-testid="file-location-intent">
                        <span class="shrink-0 text-[9.5px] font-semibold text-[#98a2b3]">Intent</span>
                        <span class="truncate text-[#344054]" [title]="location.intent">{{ location.intent }}</span>
                      </span>
                      <span class="text-[#cbd5e1]" aria-hidden="true">·</span>
                      <span class="inline-flex min-w-0 items-baseline gap-1" data-testid="file-location-phase">
                        <span class="shrink-0 text-[9.5px] font-semibold text-[#98a2b3]">Fase</span>
                        <span class="truncate text-[#344054]" [title]="location.phase">
                          {{ location.phase || 'No identificada' }}
                        </span>
                      </span>
                      <span class="text-[#cbd5e1]" aria-hidden="true">·</span>
                      <span class="inline-flex min-w-0 items-baseline gap-1" data-testid="file-location-stage">
                        <span class="shrink-0 text-[9.5px] font-semibold text-[#98a2b3]">Etapa</span>
                        <span class="truncate text-[#344054]" [title]="location.stage">
                          {{ location.stage || 'No identificada' }}
                        </span>
                      </span>
                      <i
                        class="fa-solid fa-chevron-down text-[8px] text-[#98a2b3] transition-transform"
                        [class.rotate-180]="contextOpen()"
                        aria-hidden="true"
                      ></i>
                    </button>
                    @if (contextOpen()) {
                      <div
                        id="file-location-popover"
                        class="absolute left-0 top-full z-30 mt-1 w-[min(24rem,calc(100vw-2rem))] rounded-[10px] border border-border bg-panel p-3 shadow-lg"
                        role="region"
                        aria-label="Contexto AI-DLC"
                        data-testid="file-location-popover"
                      >
                        <p class="mb-2 text-[9.5px] font-semibold uppercase tracking-[0.06em] text-[#98a2b3]">
                          Contexto AI-DLC
                        </p>
                        <dl class="m-0">
                          <div class="flex items-baseline gap-3 border-b border-border py-1.5 text-[11px]">
                            <dt class="w-[58px] shrink-0 text-[10px] text-dim">Intent</dt>
                            <dd class="m-0 min-w-0 break-all font-semibold text-ink">{{ location.intent }}</dd>
                          </div>
                          <div class="flex items-baseline gap-3 border-b border-border py-1.5 text-[11px]">
                            <dt class="w-[58px] shrink-0 text-[10px] text-dim">Fase</dt>
                            <dd class="m-0 min-w-0 break-all font-semibold text-ink">
                              {{ location.phase || 'No identificada' }}
                            </dd>
                          </div>
                          <div class="flex items-baseline gap-3 border-b border-border py-1.5 text-[11px]">
                            <dt class="w-[58px] shrink-0 text-[10px] text-dim">Etapa</dt>
                            <dd class="m-0 min-w-0 break-all font-semibold text-ink">
                              {{ location.stage || 'No identificada' }}
                            </dd>
                          </div>
                          <div
                            class="flex items-baseline gap-3 border-b border-border py-1.5 text-[11px]"
                            data-testid="file-location-unit"
                          >
                            <dt class="w-[58px] shrink-0 text-[10px] text-dim">Unidad</dt>
                            <dd class="m-0 min-w-0 break-all font-semibold text-ink">
                              {{ location.unit || 'No aplica' }}
                            </dd>
                          </div>
                          <div class="flex items-baseline gap-3 py-1.5 text-[11px]" data-testid="file-location-bolt">
                            <dt class="w-[58px] shrink-0 text-[10px] text-dim">Bolt</dt>
                            <dd class="m-0 min-w-0 break-all font-semibold text-ink">
                              {{ location.bolt || 'No identificado' }}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    }
                  </div>
                }
                <div
                  class="ms-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5"
                  data-testid="viewer-actions-bar"
                >
                  @if (!editor.choices.length) {
                    @if (referenceHistory().length) {
                      <button
                        type="button"
                        class="btn"
                        [disabled]="editor.editing || editor.dirty"
                        (click)="backToReference()"
                      >
                        <i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Volver
                      </button>
                    }
                    @if (!editor.editing) {
                      @if (isMarkdown(file.path) || media(file.path) === 'html' || isTable(file.path)) {
                        <div role="group" aria-label="Modo de visualización" class="viewer-mode">
                          <button
                            type="button"
                            class="btn"
                            [attr.aria-pressed]="sourcePath() !== file.path"
                            (click)="sourcePath.set('')"
                          >
                            {{ isMarkdown(file.path) ? 'Lectura' : 'Vista previa' }}
                          </button>
                          <button
                            type="button"
                            class="btn"
                            [attr.aria-pressed]="sourcePath() === file.path"
                            (click)="sourcePath.set(file.path)"
                          >
                            Código fuente
                          </button>
                        </div>
                      }
                    }
                    <div role="group" aria-label="Acciones del archivo" class="viewer-actions">
                      @if (!editor.editing) {
                        @if (!file.blob) {
                          <button type="button" class="btn" data-testid="file-edit" (click)="editor.editing = true">
                            Editar
                          </button>
                        }
                      } @else {
                        <button
                          type="button"
                          class="btn primary"
                          data-testid="file-save"
                          [disabled]="!editor.dirty"
                          (click)="save()"
                        >
                          <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Guardar
                        </button>
                        <button type="button" class="btn" data-testid="file-discard" (click)="discardFile(file)">
                          <i class="fa-solid fa-xmark" aria-hidden="true"></i> Descartar
                        </button>
                      }
                      <button
                        type="button"
                        class="btn viewer-icon-btn"
                        data-testid="file-reload"
                        aria-label="Recargar"
                        title="Recargar"
                        (click)="open(file.path)"
                      >
                        <i class="fa-solid fa-rotate" aria-hidden="true"></i>
                      </button>
                    </div>
                    @if (!file.blob) {
                      <span class="viewer-toolbar-divider" aria-hidden="true"></span>
                      <div role="group" aria-label="Acciones con IA" class="viewer-actions">
                        <button
                          type="button"
                          class="btn"
                          data-testid="file-analyze"
                          (click)="ai.request({ kind: 'summarize', path: file.path, blockText: editor.text })"
                        >
                          Analizar con IA
                        </button>
                        <button
                          type="button"
                          class="btn"
                          data-testid="file-ask"
                          (click)="ai.request({ kind: 'ask', path: file.path, blockText: editor.text })"
                        >
                          Preguntar a IA
                        </button>
                      </div>
                    }
                    @if (media(file.path) !== 'pdf') {
                      <div class="viewer-actions viewer-zoom" role="group" aria-label="Zoom del visor">
                        <button
                          type="button"
                          class="btn zoom-icon"
                          title="Alejar"
                          aria-label="Alejar"
                          [disabled]="viewerZoom() <= 70"
                          (click)="changeViewerZoom(-10)"
                        >
                          <i class="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i>
                        </button>
                        <button
                          type="button"
                          class="btn tabular-nums"
                          title="Restablecer zoom"
                          [attr.aria-label]="'Restablecer zoom (actual: ' + viewerZoom() + '%)'"
                          (click)="viewerZoom.set(100)"
                        >
                          {{ viewerZoom() }}%
                        </button>
                        <button
                          type="button"
                          class="btn zoom-icon"
                          title="Acercar"
                          aria-label="Acercar"
                          [disabled]="viewerZoom() >= 200"
                          (click)="changeViewerZoom(10)"
                        >
                          <i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i>
                        </button>
                      </div>
                    }
                  } @else {
                    @if (editor.choices.includes('save-copy')) {
                      <span class="inline-flex items-center gap-1.5 text-xs font-semibold text-orange">
                        <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                        El archivo cambió en disco.
                      </span>
                      <button type="button" class="btn" data-testid="file-reload-conflict" (click)="reload()">
                        <i class="fa-solid fa-rotate" aria-hidden="true"></i>
                        Recargar desde disco (descartar local)
                      </button>
                      <button type="button" class="btn primary" data-testid="file-save-copy" (click)="saveCopy()">
                        <i class="fa-regular fa-copy" aria-hidden="true"></i>
                        Guardar como copia
                      </button>
                    } @else {
                      <button type="button" class="btn primary" data-testid="file-save-next" (click)="save()">
                        <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i>
                        Guardar
                      </button>
                      <button type="button" class="btn" data-testid="file-discard-next" (click)="reload()">
                        <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                        Descartar
                      </button>
                    }
                    <button type="button" class="btn" data-testid="file-cancel" (click)="cancelTransition()">
                      <i class="fa-solid fa-ban" aria-hidden="true"></i>
                      Cancelar
                    </button>
                  }
                </div>
              </div>
              @if (!editor.editing) {
                @if (file.blob) {
                  <app-media-viewer
                    class="terminal-viewer-scroll max-h-[65dvh]"
                    [kind]="media(file.path) === 'pdf' ? 'pdf' : 'image'"
                    [label]="filename(file.path)"
                    [blob]="file.blob"
                    [zoom]="viewerZoom()"
                  />
                } @else if (media(file.path) === 'html' && sourcePath() !== file.path) {
                  <app-media-viewer
                    class="terminal-viewer-scroll max-h-[65dvh]"
                    kind="html"
                    [label]="filename(file.path)"
                    [html]="editor.text"
                    [zoom]="viewerZoom()"
                  />
                } @else if (isMarkdown(file.path) && sourcePath() !== file.path) {
                  <div
                    class="terminal-viewer-scroll min-h-0 max-h-[65dvh] flex-1 overflow-auto"
                    tabindex="0"
                    aria-label="Lectura Markdown"
                  >
                    <article
                      data-testid="file-markdown"
                      class="md p-4 sm:p-6"
                      [style.zoom]="viewerZoom() / 100"
                      (click)="followReference($event, file.path)"
                    >
                      @for (block of markdownBlocks; track $index) {
                        @if (block.kind === 'mermaid') {
                          <app-mermaid-renderer
                            class="my-3 block"
                            [source]="block.source || ''"
                            [allowAnyDiagram]="true"
                          />
                        } @else {
                          <div class="md-block" [innerHTML]="block.html"></div>
                        }
                      }
                    </article>
                  </div>
                } @else if (isTable(file.path) && sourcePath() !== file.path) {
                  <div class="terminal-viewer-scroll min-h-0 max-h-[65dvh] flex-1 overflow-auto">
                    <div [style.zoom]="viewerZoom() / 100">
                      <app-document-content kind="table" [path]="file.path" [content]="editor.text" />
                    </div>
                  </div>
                } @else {
                  <app-source-viewer
                    class="terminal-viewer-scroll max-h-[65dvh]"
                    [path]="file.path"
                    [content]="editor.text"
                    [zoom]="viewerZoom()"
                  />
                }
              }
              <textarea
                [hidden]="!editor.editing"
                data-testid="file-text"
                aria-label="Contenido del archivo"
                spellcheck="false"
                class="mono box-border min-h-[12rem] w-full flex-1 resize-y bg-panel-2 p-3 text-xs leading-5"
                [readOnly]="!editor.editing || !!editor.choices.length"
                [value]="editor.text"
                [style.font-size.rem]="(0.75 * viewerZoom()) / 100"
                [style.line-height]="1.65"
                (input)="editor.text = $any($event.target).value"
              ></textarea>
              <p
                class="flex items-center justify-end gap-1.5 border-t border-border px-3 py-1.5 text-[0.6875rem] text-dim"
              >
                <i class="fa-solid fa-code" aria-hidden="true"></i>
                @if (file.blob) {
                  {{ fileType(file.path) }} · {{ file.blob.size }} bytes
                } @else {
                  UTF-8 · {{ fileType(file.path) }} · {{ lineCount }} {{ lineCount === 1 ? 'línea' : 'líneas' }}
                }
              </p>
            } @else {
              <div class="grid min-h-[12rem] flex-1 place-items-center p-6 text-center text-sm text-dim">
                <div class="flex flex-col items-center gap-2">
                  <i class="fa-regular fa-folder-open text-3xl opacity-50" aria-hidden="true"></i>
                  <p class="m-0">Selecciona un archivo de la lista para ver su contenido.</p>
                </div>
              </div>
            }
            @if (editor.error) {
              <p role="alert" class="flex items-center gap-1.5 px-3 py-2 text-xs text-red">
                <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
                {{ editor.error }}
              </p>
            }
          </fieldset>
        </section>
      </div>

      @if (intentDialogOpen()) {
        <div
          class="fixed inset-0 z-[80] flex items-center justify-center bg-[#0f172a]/40 p-4"
          data-testid="intent-dialog-backdrop"
          (click)="onIntentBackdropClick($event)"
        >
          <section
            class="flex max-h-[85vh] w-full max-w-[560px] flex-col overflow-hidden rounded-xl border border-border bg-panel shadow-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="intent-dialog-title"
            data-testid="intent-dialog"
          >
            <div class="flex items-start justify-between gap-4 px-5 pt-5">
              <div>
                <h2 id="intent-dialog-title" class="text-lg font-bold text-ink">Cambiar intent</h2>
                <p class="mt-1 text-xs text-dim">Selecciona el intent que quieres explorar en el árbol de archivos.</p>
              </div>
              <button
                type="button"
                class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-dim hover:bg-panel-2 hover:text-ink"
                aria-label="Cerrar"
                data-testid="intent-dialog-close"
                (click)="closeIntentDialog()"
              >
                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
              </button>
            </div>
            <div class="px-5 pt-4">
              <label class="relative block">
                <span class="sr-only">Buscar intent</span>
                <i
                  class="fa-solid fa-magnifying-glass pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[11px] text-[#98a2b3]"
                  aria-hidden="true"
                ></i>
                <input
                  type="search"
                  data-testid="intent-search"
                  class="h-[38px] w-full rounded-lg border border-[#d0d5dd] bg-panel pr-3 pl-9 text-xs text-ink placeholder:text-[#98a2b3] focus-visible:border-brand"
                  placeholder="Buscar intent…"
                  [value]="intentQuery()"
                  (input)="intentQuery.set($any($event.target).value)"
                />
              </label>
            </div>
            <div
              class="mx-5 mt-4 mb-4 flex-1 overflow-y-auto rounded-lg border border-border"
              role="listbox"
              aria-label="Intents disponibles"
              data-testid="intent-list"
            >
              @if (showAllFilesOption()) {
                <button
                  type="button"
                  role="option"
                  class="flex w-full cursor-pointer items-center gap-2.5 border-b border-border px-3 py-2.5 text-left hover:bg-panel-2"
                  data-testid="intent-option-all"
                  [attr.aria-selected]="!intentFilter()"
                  (click)="selectIntent('')"
                >
                  <span
                    class="grid h-4 w-4 shrink-0 place-items-center rounded-full border"
                    [style.border-color]="!intentFilter() ? 'var(--color-brand)' : '#d0d5dd'"
                    [style.background-color]="!intentFilter() ? 'var(--color-brand)' : 'var(--color-panel)'"
                    aria-hidden="true"
                  >
                    @if (!intentFilter()) {
                      <span class="h-1.5 w-1.5 rounded-full bg-white"></span>
                    }
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-xs font-semibold text-ink">Todos los archivos</span>
                    <span class="mt-0.5 block text-[10.5px] text-dim">
                      Ver archivos editados de todos los intents
                    </span>
                  </span>
                  @if (!intentFilter()) {
                    <span class="rounded bg-panel-2 px-2 py-0.5 text-[9px] font-semibold text-dim">Actual</span>
                  }
                </button>
              }
              @for (intent of filteredIntents(); track intent.dirName) {
                <button
                  type="button"
                  role="option"
                  class="flex w-full cursor-pointer items-center gap-2.5 border-b border-border px-3 py-2.5 text-left last:border-b-0 hover:bg-panel-2"
                  [attr.data-testid]="'intent-option-' + intent.dirName"
                  [attr.aria-selected]="intentFilter() === intent.dirName"
                  (click)="selectIntent(intent.dirName)"
                >
                  <span
                    class="grid h-4 w-4 shrink-0 place-items-center rounded-full border"
                    [style.border-color]="intentFilter() === intent.dirName ? 'var(--color-brand)' : '#d0d5dd'"
                    [style.background-color]="
                      intentFilter() === intent.dirName ? 'var(--color-brand)' : 'var(--color-panel)'
                    "
                    aria-hidden="true"
                  >
                    @if (intentFilter() === intent.dirName) {
                      <span class="h-1.5 w-1.5 rounded-full bg-white"></span>
                    }
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-xs font-semibold text-ink">
                      {{ intent.title || intent.dirName }}
                    </span>
                    @if (intent.title && intent.title !== intent.dirName) {
                      <span class="mt-0.5 block truncate font-mono text-[10.5px] text-dim">{{ intent.dirName }}</span>
                    }
                  </span>
                  @if (intentFilter() === intent.dirName) {
                    <span class="rounded bg-panel-2 px-2 py-0.5 text-[9px] font-semibold text-dim">Actual</span>
                  }
                </button>
              }
              @if (!filteredIntents().length && !showAllFilesOption()) {
                <p class="px-4 py-8 text-center text-xs text-dim" data-testid="intent-list-empty">
                  No hay intents que coincidan con la búsqueda.
                </p>
              }
            </div>
          </section>
        </div>
      }
    </section>
  `,
})
export class TerminalViewComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly viewerData = inject(ViewerDataService);
  private previousSpace = '';
  private workspaceExitConfirmed = false;
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly selectedDocument = inject(SelectedDocumentService);
  protected readonly ai = inject(AiActionsService);
  protected readonly approvals = inject(ApprovalsStateService);
  protected readonly showReviewFiles = signal(false);
  protected readonly showWorkspaceConfirmation = signal(false);
  protected readonly intentDialogOpen = signal(false);
  protected readonly intentQuery = signal('');
  protected readonly expandedViewer = signal(false);
  protected readonly nativeFullscreen = signal(false);
  protected get reviewDocumentPath(): string {
    const path = this.editor.current?.path ?? '';
    return this.prefix && path.startsWith(`${this.prefix}/`) ? path.slice(this.prefix.length + 1) : path;
  }

  protected async toggleViewerFullscreen(viewer: HTMLElement): Promise<void> {
    if (this.expandedViewer()) {
      if (document.fullscreenElement === viewer) await document.exitFullscreen().catch(() => undefined);
      else this.expandedViewer.set(false);
      return;
    }
    if (document.fullscreenEnabled && viewer.requestFullscreen) {
      try {
        await viewer.requestFullscreen();
        this.onViewerFullscreenChange(viewer);
        return;
      } catch {
        // Algunos navegadores bloquean la API de pantalla completa.
      }
    }
    this.expandedViewer.set(true);
  }

  protected onViewerFullscreenChange(viewer: HTMLElement): void {
    const active = document.fullscreenElement === viewer;
    this.nativeFullscreen.set(active);
    this.expandedViewer.set(active);
  }

  @HostListener('document:keydown.escape')
  protected closeExpandedViewer(): void {
    if (this.intentDialogOpen()) {
      this.closeIntentDialog();
      return;
    }
    this.contextOpen.set(false);
    if (!this.nativeFullscreen()) this.expandedViewer.set(false);
  }
  protected readonly editor = new FileEditor();
  protected readonly tabs = new FileTabs();
  private pendingClose = '';
  protected readonly externalPending = signal(false);
  protected readonly showTerminalOptions = signal(false);
  protected readonly showAgentTerminal = signal(false);
  private readonly agentTerminalToggle = viewChild<ElementRef<HTMLButtonElement>>('agentTerminalToggle');

  protected onAgentTerminalClosed(): void {
    this.showAgentTerminal.set(false);
    afterNextRender(
      () => {
        this.agentTerminalToggle()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }
  protected readonly externalError = signal('');
  protected readonly fileQuery = signal('');
  protected readonly showFileTypes = signal(false);
  protected readonly fileTypeFilter = signal('');
  protected readonly intentFilter = signal('');
  protected readonly expandedDirectories = signal<ReadonlySet<string>>(new Set());
  protected readonly treeLoading = signal(false);
  protected readonly treeError = signal('');
  private readonly treeDirectories = signal<Record<string, readonly { name: string; dir: boolean }[]>>({});
  private treeEpoch = 0;
  protected availableIntents: readonly {
    dirName: string;
    title?: string;
    active?: boolean;
    current?: string;
    currentPhase?: string;
    currentUnit?: string;
  }[] = [];
  private activeIntent = '';
  private intentFilterInitialized = false;
  private space = '';
  protected readonly projectCopyStatus = signal('');
  protected readonly storedDraft = signal<StoredDraft | null>(null);
  protected readonly fileType = fileTypeLabel;
  protected readonly media = mediaKind;
  protected readonly sourcePath = signal('');
  protected readonly viewerZoom = signal(100);
  protected readonly contextOpen = signal(false);

  protected changeViewerZoom(delta: number): void {
    this.viewerZoom.update((value) => Math.min(200, Math.max(70, value + delta)));
  }
  protected readonly referenceHistory = signal<readonly { path: string; scroll: number }[]>([]);
  private markdownCache?: { text: string; blocks: RenderedMarkdownBlock[] };
  private lineCache?: { source: string; count: number };
  protected agentFiles: readonly AgentFile[] = [];
  protected project = '';
  protected token = '';
  protected overviewError = '';
  protected overviewLoading = true;
  private editContext = '';
  private prefix = '';
  private overviewRequest = 0;
  private overviewRecoveryPending = false;
  private contextEpoch = 0;
  private editRevision = 0;
  private latestEdit?: { project: string; context: string; files: AgentFile[] };
  private gitFiles: AgentFile[] = [];

  protected get selection() {
    const path = this.selectedDocument.path();
    return path && this.prefix ? `${this.prefix}/${path}` : path;
  }

  protected get selectionIsEdited() {
    return this.agentFiles.some((file) => file.path === this.selection);
  }

  protected filename(path: string) {
    return path.split(/[\\/]/).at(-1) || path;
  }

  protected fileIcon(path: string): string {
    const type = this.fileType(path);
    if (type === 'Markdown' || type === 'MDX') return 'fa-brands fa-markdown text-brand';
    if (type === 'PDF') return 'fa-solid fa-file-pdf text-red';
    if (this.media(path) === 'image') return 'fa-regular fa-file-image text-green';
    if (['JSON', 'JSONC', 'YAML', 'TOML', 'CSV', 'TSV', 'SQL'].includes(type))
      return 'fa-solid fa-file-lines text-orange';
    if (['TypeScript', 'TSX', 'JavaScript', 'JSX', 'HTML', 'CSS', 'Python'].includes(type))
      return 'fa-solid fa-file-code text-brand';
    return 'fa-regular fa-file-lines text-dim';
  }

  protected fileTypeCode(path: string): string {
    const type = this.fileType(path);
    if (this.media(path) === 'image') return 'IMG';
    const codes: Record<string, string> = {
      Markdown: 'MD',
      MDX: 'MDX',
      TypeScript: 'TS',
      TSX: 'TSX',
      JavaScript: 'JS',
      JSX: 'JSX',
      HTML: 'HTML',
      CSS: 'CSS',
      SQL: 'SQL',
      JSON: 'JSON',
      JSONC: 'JSON',
      YAML: 'YML',
      TOML: 'TOML',
      CSV: 'CSV',
      TSV: 'TSV',
      Python: 'PY',
      PDF: 'PDF',
    };
    return codes[type] || type.slice(0, 3).toUpperCase() || 'FILE';
  }

  protected get currentLocation(): IntentFileLocation | null {
    const location = this.editor.current?.location;
    return location && location.intent ? location : null;
  }

  protected isMarkdown(path: string): boolean {
    return /\.(?:md|markdown)$/i.test(path);
  }

  protected isTable(path: string): boolean {
    return /\.(?:csv|tsv)$/i.test(path);
  }

  protected get markdownBlocks(): RenderedMarkdownBlock[] {
    const text = this.editor.text;
    if (this.markdownCache?.text !== text) {
      this.markdownCache = { text, blocks: renderMarkdownBlocks(text, true, true) };
    }
    return this.markdownCache.blocks;
  }

  protected get visibleFiles() {
    return this.agentFiles.filter((file) => this.matchesFileQuery(file.path));
  }

  private get intentTreeRoot(): string {
    return `spaces/${this.space}/intents/${this.intentFilter()}`;
  }

  protected get treeRows(): { name: string; dir: boolean; path: string; projectPath: string; depth: number }[] {
    const rows: { name: string; dir: boolean; path: string; projectPath: string; depth: number }[] = [];
    const directories = this.treeDirectories();
    const visit = (directory: string, depth: number): void => {
      for (const item of directories[directory] || []) {
        const path = `${directory}/${item.name}`;
        rows.push({ ...item, path, projectPath: this.prefix ? `${this.prefix}/${path}` : path, depth });
        if (item.dir && this.expandedDirectories().has(path)) visit(path, depth + 1);
      }
    };
    visit(this.intentTreeRoot, 0);
    return rows;
  }

  protected get latestEdited(): AgentFile | null {
    return this.agentFiles.find((file) => this.matchesIntent(file.path)) ?? null;
  }

  protected isModified(path: string): boolean {
    const normalized = path.replace(/\\/g, '/');
    return this.agentFiles.some((file) => file.path.replace(/\\/g, '/') === normalized);
  }

  protected isLatestModified(path: string): boolean {
    const latest = this.latestEdited;
    return !!latest && latest.path.replace(/\\/g, '/') === path.replace(/\\/g, '/');
  }

  protected activeIntentLabel(): string {
    const selected = this.intentFilter();
    if (!selected) return 'Todos los archivos';
    const intent = this.availableIntents.find((item) => item.dirName === selected);
    return intent?.title || intent?.dirName || selected;
  }

  protected filteredIntents(): readonly {
    dirName: string;
    title?: string;
    active?: boolean;
    current?: string;
    currentPhase?: string;
    currentUnit?: string;
  }[] {
    const query = this.intentQuery().trim().toLowerCase();
    if (!query) return this.availableIntents;
    return this.availableIntents.filter(
      (intent) => (intent.title || '').toLowerCase().includes(query) || intent.dirName.toLowerCase().includes(query),
    );
  }

  protected showAllFilesOption(): boolean {
    const query = this.intentQuery().trim().toLowerCase();
    if (!query) return true;
    const label = 'todos los archivos';
    return label.startsWith(query) || label.split(' ').some((word) => word.startsWith(query));
  }

  protected openIntentDialog(): void {
    this.intentQuery.set('');
    this.intentDialogOpen.set(true);
  }

  protected closeIntentDialog(): void {
    this.intentDialogOpen.set(false);
    this.intentQuery.set('');
  }

  protected onIntentBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) this.closeIntentDialog();
  }

  protected selectIntent(intent: string): void {
    this.closeIntentDialog();
    this.changeIntent(intent);
  }

  protected changeIntent(intent: string): void {
    if (intent === this.intentFilter()) return;
    this.intentFilter.set(intent);
    this.resetTree();
    this.fileQuery.set('');
    this.fileTypeFilter.set('');
    if (!this.editor.dirty && !this.editor.busy) {
      this.editor.current = null;
      this.editor.text = '';
      this.referenceHistory.set([]);
    }
    if (intent) this.loadTree();
  }

  private resetTree(): void {
    this.treeEpoch++;
    this.treeDirectories.set({});
    this.expandedDirectories.set(new Set());
    this.treeLoading.set(false);
    this.treeError.set('');
  }

  protected loadTree(): void {
    if (!this.intentFilter()) return;
    this.resetTree();
    this.loadDirectory(this.intentTreeRoot, (items) => this.expandCurrentStage(items));
  }

  private sameFolder(name: string, target: string): boolean {
    const normalize = (value: string) => value.trim().toLowerCase().replace(/_/g, '-');
    return normalize(name) === normalize(target);
  }

  private matchesUnitFolder(name: string, unit: string): boolean {
    const normalize = (value: string) => value.trim().toLowerCase().replace(/_/g, '-');
    const folder = normalize(name);
    const target = normalize(unit);
    return folder === target || folder.startsWith(`${target}-`);
  }

  private expandFolder(path: string): void {
    const expanded = new Set(this.expandedDirectories());
    if (expanded.has(path)) return;
    expanded.add(path);
    this.expandedDirectories.set(expanded);
  }

  private expandCurrentStage(rootItems: readonly { name: string; dir: boolean }[]): void {
    const intent = this.availableIntents.find((item) => item.dirName === this.intentFilter());
    const phase = (intent?.currentPhase || '').trim();
    const stage = (intent?.current || '').trim();
    if (!phase || !stage) return;
    const phaseEntry = rootItems.find((entry) => entry.dir && this.sameFolder(entry.name, phase));
    if (!phaseEntry) return;
    const phasePath = `${this.intentTreeRoot}/${phaseEntry.name}`;
    this.expandFolder(phasePath);
    this.loadDirectory(phasePath, (items) => {
      const stageEntry = items.find((entry) => entry.dir && this.sameFolder(entry.name, stage));
      if (stageEntry) {
        const stagePath = `${phasePath}/${stageEntry.name}`;
        this.expandFolder(stagePath);
        this.loadDirectory(stagePath);
        return;
      }
      const unit = (intent?.currentUnit || '').trim();
      if (!unit) return;
      const unitEntry = items.find((entry) => entry.dir && this.matchesUnitFolder(entry.name, unit));
      if (!unitEntry) return;
      const unitPath = `${phasePath}/${unitEntry.name}`;
      this.expandFolder(unitPath);
      this.loadDirectory(unitPath, (unitItems) => {
        const unitStage = unitItems.find((entry) => entry.dir && this.sameFolder(entry.name, stage));
        if (!unitStage) return;
        const stagePath = `${unitPath}/${unitStage.name}`;
        this.expandFolder(stagePath);
        this.loadDirectory(stagePath);
      });
    });
  }

  protected toggleDirectory(path: string): void {
    const expanded = new Set(this.expandedDirectories());
    if (expanded.has(path)) expanded.delete(path);
    else {
      expanded.add(path);
      if (!this.treeDirectories()[path]) this.loadDirectory(path);
    }
    this.expandedDirectories.set(expanded);
  }

  private loadDirectory(path: string, onLoaded?: (items: readonly { name: string; dir: boolean }[]) => void): void {
    const epoch = this.treeEpoch;
    this.treeLoading.set(true);
    this.treeError.set('');
    this.http
      .get<{ items: { name: string; dir: boolean }[] }>('/api/ls', { params: this.spaceParams({ path }) })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (epoch !== this.treeEpoch) return;
          const items = response.items || [];
          this.treeDirectories.update((directories) => ({ ...directories, [path]: items }));
          this.treeLoading.set(false);
          onLoaded?.(items);
          this.changeDetector.markForCheck();
        },
        error: () => {
          if (epoch !== this.treeEpoch) return;
          this.treeLoading.set(false);
          this.treeError.set('No se pudieron cargar las carpetas del intent.');
          this.changeDetector.markForCheck();
        },
      });
  }

  protected get availableFileTypes() {
    const paths = [...this.agentFiles.map((file) => file.path), ...(this.selection ? [this.selection] : [])];
    const active = this.fileTypeFilter();
    return [...new Set([...paths.map(this.fileType), ...(active ? [active] : [])])].sort((a, b) => a.localeCompare(b));
  }

  protected matchesFileQuery(path: string): boolean {
    const query = this.fileQuery().trim().toLowerCase();
    const type = this.fileType(path);
    const filter = this.fileTypeFilter();
    return (
      this.matchesIntent(path) &&
      (!filter || filter === type) &&
      (!query || path.toLowerCase().includes(query) || type.toLowerCase().includes(query))
    );
  }

  private matchesIntent(path: string): boolean {
    const intent = this.intentFilter();
    if (!intent) return true;
    const root = this.prefix ? `${this.prefix.replace(/\\/g, '/').replace(/\/$/, '')}/` : '';
    const expected = `${root}spaces/${this.space}/intents/${intent}/`;
    return path.replace(/\\/g, '/').startsWith(expected);
  }

  protected get lineCount(): number {
    const source = this.editor.editing ? (this.editor.current?.content ?? '') : this.editor.text;
    if (this.lineCache?.source !== source) this.lineCache = { source, count: source.split(/\r\n|\n|\r/).length };
    return this.lineCache.count;
  }

  protected async copyProjectPath() {
    try {
      await navigator.clipboard.writeText(this.project);
      this.projectCopyStatus.set('Ruta copiada.');
    } catch {
      this.projectCopyStatus.set('No se pudo copiar la ruta.');
    }
  }

  private activeSpace(): string {
    const service = this.viewerData as { activeSpace?: () => string };
    return typeof service.activeSpace === 'function' ? service.activeSpace() : 'default';
  }

  private spaceParams(extra: Record<string, string> = {}): Record<string, string> {
    const space = this.activeSpace();
    return space && space !== 'default' ? { ...extra, space } : extra;
  }

  private connectEvents(): void {
    this.viewerData
      .subscribeEventOpenings()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ space, reconnected }) => {
        if (space !== this.activeSpace() || (!reconnected && this.overviewLoading)) return;
        // Agrupa los cortes durante una consulta sin perder la recuperación al terminar, incluso con error.
        if (this.overviewLoading) this.overviewRecoveryPending = true;
        else this.refreshOverview();
      });
    this.viewerData
      .subscribeEvents()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((event) => {
        if (
          event.type === 'agent' &&
          event['event'] === 'edited' &&
          typeof event['project'] === 'string' &&
          typeof event['context'] === 'string' &&
          Array.isArray(event['files']) &&
          (!this.project || event['project'] === this.project)
        ) {
          const edit = { project: event['project'], context: event['context'], files: event['files'] as AgentFile[] };
          this.latestEdit = edit;
          this.editRevision++;
          if (this.project) this.applyEditedFiles(edit.context, edit.files, false);
          if (this.intentFilter()) this.loadTree();
        }
      });
  }

  constructor() {
    effect(() => {
      const space = this.activeSpace();
      if (this.previousSpace && space !== this.previousSpace) {
        this.overviewRecoveryPending = false;
        this.clearEditorState();
        this.resetTree();
        this.refreshOverview();
      }
      this.previousSpace = space;
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.overviewRecoveryPending = false;
    });
    this.refreshOverview();
    this.connectEvents();
  }

  canDeactivate(): boolean {
    if (this.editor.busy) return false;
    if (this.workspaceExitConfirmed) {
      this.clearStoredDraftForProject(this.project);
      return true;
    }
    if (!this.editor.dirty) return true;
    if (!window.confirm('Hay cambios sin guardar. ¿Descartarlos y salir?')) return false;
    this.clearStoredDraftForProject(this.project);
    return true;
  }

  protected async changeWorkspace(): Promise<void> {
    if (this.editor.busy) return;
    this.workspaceExitConfirmed = true;
    this.showWorkspaceConfirmation.set(false);
    try {
      await this.router.navigateByUrl('/project');
    } finally {
      this.workspaceExitConfirmed = false;
    }
  }

  @HostListener('window:beforeunload', ['$event'])
  protected warnBeforeUnload(event: Event): void {
    if (this.editor.dirty) event.preventDefault();
  }

  @HostListener('window:focus')
  protected refreshOnFocus() {
    if (!this.overviewLoading) this.refreshOverview();
  }

  protected refreshOverview(): void {
    const request = ++this.overviewRequest;
    const requestSpace = this.activeSpace();
    const revision = this.editRevision;
    this.overviewLoading = true;
    this.overviewError = '';
    this.http
      .get<{
        token: string;
        project: string;
        documentRoot: string;
        editedFiles: AgentFile[];
        gitEditedFiles?: AgentFile[];
        editContext: string;
        space?: string;
        intents?: { dirName: string; title?: string; active?: boolean }[];
      }>('/api/overview', { params: this.spaceParams({ edited: '1' }) })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          if (this.destroyRef.destroyed || request !== this.overviewRequest || requestSpace !== this.activeSpace())
            return;
          this.overviewLoading = false;
          if (this.overviewRecoveryPending) {
            this.overviewRecoveryPending = false;
            this.refreshOverview();
          }
        }),
      )
      .subscribe({
        next: (r) => {
          if (request !== this.overviewRequest || requestSpace !== this.activeSpace()) return;
          this.overviewLoading = false;
          const firstLoad = !this.project;
          const projectChanged = !firstLoad && this.project !== r.project;
          const previousToken = this.token;
          if (projectChanged && this.editor.dirty) {
            if (!window.confirm('El proyecto ha cambiado. ¿Descartar los cambios sin guardar?')) {
              const saved = this.persistDraft();
              this.overviewError = saved
                ? 'El proyecto ha cambiado. El borrador se conservó localmente; puedes copiarlo o volver al proyecto anterior para recuperarlo.'
                : 'El proyecto ha cambiado. No se pudo guardar una copia local; copia el borrador antes de recargar.';
              this.changeDetector.markForCheck();
              return;
            }
            this.clearStoredDraftForProject(this.project);
          }
          this.token = r.token || '';
          if (projectChanged) {
            this.clearEditorState();
            this.projectCopyStatus.set('');
          }
          this.project = r.project;
          this.prefix = r.documentRoot === '.' ? '' : r.documentRoot || '';
          const space = r.space || 'default';
          this.availableIntents = (r.intents || []).filter((intent) => !!intent.dirName);
          const activeIntent = this.availableIntents.find((intent) => intent.active)?.dirName || '';
          const previousFilter = this.intentFilter();
          if (
            !this.intentFilterInitialized ||
            projectChanged ||
            this.space !== space ||
            this.activeIntent !== activeIntent
          ) {
            this.intentFilter.set(activeIntent);
            this.intentFilterInitialized = true;
          }
          this.activeIntent = activeIntent;
          this.space = space;
          this.gitFiles = r.gitEditedFiles || [];
          if (firstLoad || projectChanged || this.token !== previousToken) this.contextEpoch++;
          if (firstLoad || projectChanged) this.restoreStoredDraft(r.project);
          else this.syncStoredDraft();
          const latest = this.latestEdit;
          if (revision !== this.editRevision && latest?.project === r.project) {
            this.applyEditedFiles(latest.context, latest.files, true);
          } else this.applyEditedFiles(r.editContext, r.editedFiles || [], true);
          if (previousFilter !== this.intentFilter()) {
            this.resetTree();
            if (this.intentFilter()) this.loadTree();
          } else if (this.intentFilter()) {
            this.loadTree();
          }
        },
        error: () => {
          if (request !== this.overviewRequest || requestSpace !== this.activeSpace()) return;
          this.overviewLoading = false;
          this.overviewError = 'No se pudo actualizar la lista de archivos.';
          this.changeDetector.markForCheck();
        },
      });
  }

  private clearEditorState(): void {
    this.editor.current = null;
    this.editor.text = '';
    this.editor.editing = false;
    this.editor.cancel();
    this.pendingClose = '';
    this.tabs.paths = [];
    this.tabs.active = '';
    this.editContext = '';
    this.sourcePath.set('');
    this.referenceHistory.set([]);
    this.markdownCache = undefined;
    this.lineCache = undefined;
  }

  private readStoredDraft(): StoredDraft | null {
    try {
      return parseStoredDraft(localStorage.getItem(DRAFT_STORAGE_KEY));
    } catch {
      return null;
    }
  }

  private syncStoredDraft(): void {
    this.storedDraft.set(this.readStoredDraft());
  }

  private persistDraft(): boolean {
    const file = this.editor.current;
    const draft = file ? createStoredDraft(this.project, file, this.editor.text) : null;
    if (!draft) return false;
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      this.storedDraft.set(draft);
      return true;
    } catch {
      return false;
    }
  }

  private restoreStoredDraft(project: string): void {
    const draft = this.readStoredDraft();
    this.storedDraft.set(draft);
    if (!draft || draft.project !== project || this.editor.current || this.editor.dirty) return;
    this.editor.load({ path: draft.path, version: draft.version, content: draft.baseContent });
    this.editor.text = draft.content;
    this.tabs.open(draft.path);
    this.projectCopyStatus.set(`Se recuperó el borrador local de ${draft.path}.`);
  }

  private isCurrentContext(epoch: number): boolean {
    return epoch === this.contextEpoch;
  }

  private runEditorInContext(operation: (epoch: number) => Promise<void>): void {
    const epoch = this.contextEpoch;
    this.runEditor(async () => {
      try {
        await operation(epoch);
      } catch (error) {
        if (this.isCurrentContext(epoch)) throw error;
      }
    });
  }

  private clearStoredDraft(): void {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // El almacenamiento local puede estar deshabilitado; el borrador sigue en memoria.
    }
    this.storedDraft.set(null);
  }

  private clearStoredDraftForProject(project: string): void {
    const stored = this.readStoredDraft();
    if (stored && stored.project === project) this.clearStoredDraft();
    else this.storedDraft.set(stored);
  }

  private clearStoredDraftForCurrent(path?: string): void {
    const stored = this.storedDraft();
    if (!stored || stored.project !== this.project || (path && stored.path !== path)) return;
    this.clearStoredDraft();
  }

  protected copyStoredDraft(): void {
    const draft = this.storedDraft();
    if (!draft) return;
    this.runEditor(() => navigator.clipboard.writeText(draft.content));
  }

  protected discardStoredDraft(): void {
    this.clearStoredDraft();
  }

  protected discardFile(file: FileSnapshot): void {
    this.editor.load(file);
    this.clearStoredDraftForCurrent(file.path);
  }

  private applyEditedFiles(context: string, files: AgentFile[], snapshot: boolean): void {
    if (context !== this.editContext) {
      this.editContext = context;
      if (!this.editor.dirty && !this.editor.busy) this.editor.current = null;
    }
    const merged = new Map(this.gitFiles.map((file) => [file.path, file]));
    for (const file of files) merged.set(file.path, file);
    this.agentFiles = [...merged.values()].sort((a, b) => b.editedAt - a.editedAt);
    const path = this.editor.current?.path;
    if (!this.editor.editing && !this.editor.dirty) {
      const first = this.selection && this.matchesIntent(this.selection) ? this.selection : this.visibleFiles[0]?.path;
      if (!path && first) this.open(first);
      else if (path && (!snapshot ? files.some((file) => file.path === path) : true)) this.open(path);
    }
    this.changeDetector.markForCheck();
  }

  protected openWindowsTerminal(mode: 'window' | 'tab'): void {
    if (!this.token || this.externalPending()) return;
    this.externalPending.set(true);
    this.externalError.set('');
    this.http
      .post<void>('/api/windows-terminal', { mode }, { headers: { 'x-viewer-token': this.token } })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.externalPending.set(false)),
      )
      .subscribe({
        error: ({ error }) => {
          const detail = error?.detail;
          this.externalError.set(
            typeof detail === 'string' && detail ? detail : 'No se pudo solicitar la apertura de Windows Terminal.',
          );
        },
      });
  }

  private request(path: string, write?: { content: string; version: string | null; copy?: string }) {
    return firstValueFrom(
      this.http
        .post<FileSnapshot>(
          '/api/agent/file',
          {
            action: write ? 'write' : 'read',
            project: this.project,
            path,
            ...write,
          },
          { headers: { 'x-viewer-token': this.token } },
        )
        .pipe(takeUntilDestroyed(this.destroyRef)),
    );
  }

  protected open(path: string) {
    const e = this.editor;
    if (!this.project || !this.token || e.choices.length) return;
    this.runEditorInContext(async (epoch) => {
      if (e.dirty && e.current) {
        try {
          const version = (await this.request(e.current.path)).version;
          if (!this.isCurrentContext(epoch)) return;
          e.check(path, version);
        } catch (error) {
          if (!this.isCurrentContext(epoch)) return;
          if ((error as { status: number }).status !== 404) {
            this.pendingClose = '';
            throw error;
          }
          e.check(path, '');
          e.error = 'El archivo ya no existe. Puedes guardar el borrador como copia.';
        }
      } else {
        const changed = e.current?.path !== path;
        const file = await this.loadFile(path);
        if (!this.isCurrentContext(epoch)) return;
        this.loadEditor(file);
        if (changed) this.referenceHistory.set([]);
      }
    });
  }

  protected openReviewFile(documentPath: string) {
    const path = documentPath.replace(/\\/g, '/');
    if (!path) return;
    this.open(this.prefix && !path.startsWith(`${this.prefix}/`) ? `${this.prefix}/${path}` : path);
  }

  protected followReference(event: MouseEvent, documentPath: string): void {
    const target = markdownReferenceFromClick(event);
    if (!target || this.editor.busy || !this.project || !this.token) return;
    this.runEditorInContext(async (epoch) => {
      const destination = resolveMarkdownReference(documentPath, target, {
        projectRoot: this.project,
        documentRoot: this.prefix,
      });
      if (!destination) throw new Error('El enlace no apunta a un archivo dentro del proyecto.');
      const origin = { path: documentPath, scroll: this.viewerScroll()?.scrollTop ?? 0 };
      if (destination.path === documentPath) {
        this.scrollAfterRender(destination.anchor);
        return;
      }
      const file = await this.loadFile(destination.path);
      if (!this.isCurrentContext(epoch)) return;
      this.referenceHistory.update((history) => [...history.slice(-49), origin]);
      this.sourcePath.set('');
      this.loadEditor(file);
      this.scrollAfterRender(destination.anchor);
    });
  }

  protected backToReference(): void {
    const origin = this.referenceHistory().at(-1);
    if (!origin || this.editor.editing || this.editor.dirty) return;
    this.runEditorInContext(async (epoch) => {
      const file = await this.loadFile(origin.path);
      if (!this.isCurrentContext(epoch)) return;
      this.referenceHistory.update((history) => history.slice(0, -1));
      this.sourcePath.set('');
      this.loadEditor(file);
      this.scrollAfterRender('', origin.scroll);
    });
  }

  private viewerScroll(): HTMLElement | null {
    return this.host.nativeElement.querySelector('.terminal-viewer-scroll');
  }

  private scrollAfterRender(anchor: string, top = 0): void {
    afterNextRender(
      () => {
        const scroll = this.viewerScroll();
        if (!scroll) return;
        scroll.scrollTop = top;
        if (anchor) {
          const headings = scroll.querySelectorAll<HTMLElement>('article :is(h1,h2,h3,h4,h5,h6)');
          const seen = new Map<string, number>();
          for (const heading of Array.from(headings)) {
            const slug = slugifyHeading(heading.textContent ?? '');
            const count = seen.get(slug) ?? 0;
            seen.set(slug, count + 1);
            if (heading.id === anchor || (count ? `${slug}-${count}` : slug) === anchor) {
              scroll.scrollTop += heading.getBoundingClientRect().top - scroll.getBoundingClientRect().top;
              break;
            }
          }
        }
      },
      { injector: this.injector },
    );
  }

  protected reload() {
    const e = this.editor;
    this.runEditorInContext(async (epoch) => {
      if (e.current) this.clearStoredDraftForCurrent(e.current.path);
      if (this.pendingClose) {
        await this.finishClose(this.pendingClose, epoch);
      } else {
        const file = await this.loadFile(e.next || e.current!.path);
        if (!this.isCurrentContext(epoch)) return;
        this.loadEditor(file);
      }
    });
  }

  protected save() {
    const e = this.editor;
    this.runEditorInContext(async (epoch) => {
      const file = e.current!,
        next = e.next;
      try {
        const saved = await this.request(file.path, { content: e.text, version: file.version });
        if (!this.isCurrentContext(epoch)) return;
        this.loadEditor(saved);
      } catch (error) {
        if (!this.isCurrentContext(epoch)) return;
        if ([404, 409].includes((error as { status: number }).status)) e.check(next, '');
        throw error;
      }
      if (this.pendingClose) await this.finishClose(this.pendingClose, epoch);
      else if (next && next !== file.path) {
        const nextFile = await this.loadFile(next);
        if (!this.isCurrentContext(epoch)) return;
        this.loadEditor(nextFile);
      }
    });
  }

  private async loadFile(path: string): Promise<FileSnapshot> {
    const kind = this.media(path);
    if (kind !== 'pdf' && kind !== 'image') return this.request(path);
    try {
      const blob = await firstValueFrom(
        this.http
          .post(
            '/api/agent/file',
            { action: 'preview', project: this.project, path },
            { headers: { 'x-viewer-token': this.token }, responseType: 'blob' },
          )
          .pipe(takeUntilDestroyed(this.destroyRef)),
      );
      const valid = kind === 'pdf' ? blob.type === 'application/pdf' : blob.type.startsWith('image/');
      if (!valid) throw new Error('El tipo recibido no coincide con el archivo.');
      return { path, version: '', content: '', blob };
    } catch (error) {
      const body = (error as { error?: unknown }).error;
      if (body instanceof Blob && body.size <= 8192) {
        const problem = JSON.parse(await body.text());
        throw new Error(problem.detail || problem.title || 'No se pudo abrir la vista previa.');
      }
      throw error;
    }
  }

  protected saveCopy() {
    const e = this.editor;
    const copy = window.prompt('Ruta de la copia dentro del proyecto')?.trim();
    if (!copy) return;
    this.runEditorInContext(async (epoch) => {
      const path = e.current!.path;
      let version: string | null = null;
      try {
        version = (await this.request(copy)).version;
        if (!this.isCurrentContext(epoch)) return;
      } catch (err) {
        if (!this.isCurrentContext(epoch)) return;
        if ((err as { status: number }).status !== 404) throw err;
      }
      if (version && !window.confirm(`¿Sobrescribir ${copy}?`)) return;
      if (!this.isCurrentContext(epoch)) return;
      const saved = await this.request(path, { content: e.text, version, copy });
      if (!this.isCurrentContext(epoch)) return;
      this.loadEditor(saved);
      this.pendingClose = '';
    });
  }

  protected copyFilePath(path: string) {
    this.runEditor(() => navigator.clipboard.writeText(path));
  }

  protected copyDraft(): void {
    this.runEditor(() => navigator.clipboard.writeText(this.editor.text));
  }

  private loadEditor(file: FileSnapshot): void {
    this.editor.load(file);
    this.tabs.open(file.path);
    this.clearStoredDraftForCurrent(file.path);
  }

  protected cancelTransition(): void {
    this.pendingClose = '';
    this.editor.cancel();
  }

  protected closeTab(path: string): void {
    if (this.editor.busy || this.editor.choices.length) return;
    if (path !== this.editor.current?.path) {
      this.tabs.close(path);
      return;
    }
    if (this.editor.dirty) {
      this.pendingClose = path;
      this.open(path);
      return;
    }
    this.runEditorInContext((epoch) => this.finishClose(path, epoch));
  }

  private async finishClose(path: string, epoch = this.contextEpoch): Promise<void> {
    if (!this.isCurrentContext(epoch)) return;
    const remaining = this.tabs.paths.filter((item) => item !== path);
    const next = remaining[Math.min(this.tabs.paths.indexOf(path), remaining.length - 1)];
    const file = next ? await this.loadFile(next) : null;
    if (!this.isCurrentContext(epoch)) return;
    this.tabs.close(path);
    this.pendingClose = '';
    if (file) this.loadEditor(file);
    else {
      this.editor.current = null;
      this.editor.text = '';
      this.editor.editing = false;
      this.editor.cancel();
    }
  }

  private runEditor(operation: () => Promise<void>) {
    const action = this.editor.run(operation);
    this.changeDetector.markForCheck();
    void action.finally(() => {
      if (!this.destroyRef.destroyed) this.changeDetector.markForCheck();
    });
  }
}
