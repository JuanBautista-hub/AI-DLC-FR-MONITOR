import {
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  OnInit,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { documentViewStatus, renderMarkdownBlocks } from '../../document/models/document-view.models';
import { eventTriggersRefresh } from '../../intents/models/intent-view.models';
import { ViewerDataService, ViewerProblemError } from '../../intents/services/viewer-data.service';
import { MermaidRendererComponent } from '../../pre-construction/mermaid-renderer/mermaid-renderer.component';
import {
  codekbCategoryIcon,
  codekbIndexStatus,
  emptyCodekbIndex,
  filterCodekbDocuments,
  formatCodekbDate,
  formatCodekbSize,
  groupCodekbDocuments,
  relatedCodekbDocuments,
  scopeKindLabel,
  type CodekbDocument,
  type CodekbFile,
  type CodekbIndex,
} from '../models/codekb.models';
import { CodekbService } from '../services/codekb.service';
import type { ViewStatus } from '../../intents/models/intent-view.models';

/**
 * Visor dinámico del CodeKB del espacio activo. Descubre proyectos y documentos
 * desde `/api/codekb` (sin nombres ni grupos fijos), renderiza Markdown/Mermaid
 * y muestra frescura/alcance cuando el proyecto incluye un timestamp de
 * ingeniería inversa.
 */
@Component({
  selector: 'app-codekb-view',
  standalone: true,
  imports: [MermaidRendererComponent],
  template: `
    <div data-testid="codekb-view" class="codekb-view flex min-h-0 flex-col gap-3 p-3 sm:p-4">
      <section class="flex flex-wrap items-center gap-2.5">
        <span class="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand" aria-hidden="true">
          <i class="fa-solid fa-book-open"></i>
        </span>
        <div class="min-w-0 flex-1">
          <h1 class="m-0 text-xl font-semibold leading-tight text-ink">CodeKB</h1>
          <p class="m-0 mt-0.5 truncate text-[0.72rem] text-dim" data-testid="codekb-subtitle">
            @if (project(); as active) {
              Base de conocimiento de {{ active.name }} · {{ documents().length }}
              {{ documents().length === 1 ? 'documento' : 'documentos' }}
            } @else {
              Base de conocimiento del repositorio
            }
          </p>
        </div>

        <div
          class="flex min-w-[12rem] flex-[1_1_17rem] items-center gap-2 rounded-[0.65rem] border border-border bg-panel px-2.5 py-1.5 text-dim transition-[border-color,box-shadow] duration-150 focus-within:border-brand focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]"
        >
          <i class="fa-solid fa-magnifying-glass shrink-0 text-[0.72rem]" aria-hidden="true"></i>
          <label class="sr-only" for="codekb-search">Buscar en CodeKB</label>
          <input
            id="codekb-search"
            data-testid="codekb-search"
            type="search"
            class="min-w-0 flex-1 border-0 bg-transparent text-[0.8rem] text-ink outline-0 placeholder:text-dim"
            placeholder="Buscar en documentos o secciones…"
            [value]="searchQuery()"
            (input)="onSearchInput($event)"
          />
          @if (searchQuery()) {
            <button
              type="button"
              data-testid="codekb-search-clear"
              class="inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-dim hover:bg-panel-2 hover:text-ink"
              aria-label="Limpiar búsqueda"
              title="Limpiar búsqueda"
              (click)="clearSearch()"
            >
              <i class="fa-solid fa-xmark text-[0.68rem]" aria-hidden="true"></i>
            </button>
          }
        </div>

        @if (run(); as activeRun) {
          <span
            data-testid="codekb-run-pill"
            class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-panel px-2.5 py-1.5 text-[0.7rem] font-medium text-ink"
          >
            <i class="fa-regular fa-clock text-dim" aria-hidden="true"></i>
            Run {{ date(activeRun.date) || 'sin fecha' }} · {{ activeRun.shortCommit || '—' }}
          </span>
        } @else if (project(); as active) {
          <span
            data-testid="codekb-updated-pill"
            class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-panel px-2.5 py-1.5 text-[0.7rem] font-medium text-dim"
          >
            <i class="fa-regular fa-clock" aria-hidden="true"></i>
            Actualizado {{ date(active.updatedAt) || '—' }}
          </span>
        }

        <button
          type="button"
          data-testid="codekb-mobile-docs"
          class="btn gap-1.5 lg:hidden"
          aria-label="Abrir documentos"
          (click)="toggleMobileDocs()"
        >
          <i class="fa-solid fa-bars" aria-hidden="true"></i>
          <span>Documentos</span>
        </button>
        <button
          type="button"
          data-testid="codekb-refresh"
          class="btn px-2!"
          aria-label="Actualizar CodeKB"
          title="Actualizar CodeKB"
          (click)="refresh()"
        >
          <i class="fa-solid fa-rotate-right" [class.fa-spin]="status() === 'loading'" aria-hidden="true"></i>
        </button>
      </section>

      @switch (status()) {
        @case ('loading') {
          <div
            data-testid="codekb-loading"
            class="flex items-center gap-2.5 rounded-xl border border-border bg-panel p-4 text-[13px] text-dim"
          >
            <i class="fa-solid fa-circle-notch fa-spin text-brand" aria-hidden="true"></i>
            <span>Cargando CodeKB…</span>
          </div>
        }
        @case ('error') {
          <div data-testid="codekb-error" class="rounded-xl border border-red/40 bg-red-soft p-4">
            <p class="m-0 flex items-start gap-2 text-[13px] text-red">
              <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0" aria-hidden="true"></i>
              <span>{{ error() || 'No se pudo cargar el CodeKB.' }}</span>
            </p>
            <button data-testid="codekb-retry" class="btn mt-3" type="button" (click)="loadIndex()">
              <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
              <span>Reintentar</span>
            </button>
          </div>
        }
        @case ('empty') {
          <div
            data-testid="codekb-empty"
            class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-panel-2 p-6 text-center text-dim"
          >
            <i class="fa-solid fa-book-open text-2xl opacity-45" aria-hidden="true"></i>
            <p class="m-0 text-[13px] font-semibold text-ink">Este proyecto todavía no tiene CodeKB.</p>
            <p class="m-0 text-[12px]">
              Cuando existan documentos Markdown en
              <span class="mono">{{ index().codekbRoot || 'aidlc/spaces/&lt;espacio&gt;/codekb' }}</span>
              aparecerán aquí automáticamente.
            </p>
          </div>
        }
        @default {
          <div class="codekb-layout" data-testid="codekb-layout">
            @if (mobileDocsOpen()) {
              <button
                type="button"
                class="codekb-backdrop lg:hidden"
                aria-label="Cerrar documentos"
                (click)="mobileDocsOpen.set(false)"
              ></button>
            }

            <aside
              data-testid="codekb-sidebar"
              class="codekb-sidebar flex flex-col gap-2 rounded-xl border border-border bg-panel p-3"
              [class.open]="mobileDocsOpen()"
            >
              <div class="flex items-start gap-2">
                <span
                  class="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
                  aria-hidden="true"
                >
                  <i class="fa-solid fa-file-lines text-[0.7rem]"></i>
                </span>
                <div class="min-w-0 flex-1">
                  <h2 class="m-0 text-[0.85rem] font-semibold text-ink">Documentos</h2>
                  <p class="m-0 text-[0.66rem] text-dim" data-testid="codekb-doc-count">
                    {{ documents().length }} {{ documents().length === 1 ? 'archivo Markdown' : 'archivos Markdown' }}
                  </p>
                </div>
                <button
                  type="button"
                  class="btn px-2! lg:hidden"
                  aria-label="Cerrar documentos"
                  (click)="mobileDocsOpen.set(false)"
                >
                  <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
              </div>

              @if (index().projects.length > 1) {
                <label class="sr-only" for="codekb-project-select">Proyecto del CodeKB</label>
                <select
                  id="codekb-project-select"
                  data-testid="codekb-project-select"
                  class="w-full rounded-lg border border-border bg-panel-2 px-2 py-1.5 text-[0.75rem] text-ink"
                  [value]="selectedProjectId()"
                  (change)="onProjectSelect($event)"
                >
                  @for (item of index().projects; track item.id) {
                    <option [value]="item.id" [selected]="item.id === selectedProjectId()">{{ item.name }}</option>
                  }
                </select>
              } @else if (project(); as active) {
                <span class="mono truncate text-[0.68rem] text-dim" data-testid="codekb-project-name">{{
                  active.name
                }}</span>
              }

              <div
                class="flex items-center gap-2 rounded-lg border border-border bg-panel-2 px-2.5 py-1.5 text-dim focus-within:border-brand"
              >
                <i class="fa-solid fa-filter shrink-0 text-[0.68rem]" aria-hidden="true"></i>
                <label class="sr-only" for="codekb-filter">Filtrar documentos</label>
                <input
                  id="codekb-filter"
                  data-testid="codekb-filter"
                  type="search"
                  class="min-w-0 flex-1 border-0 bg-transparent text-[0.75rem] text-ink outline-0 placeholder:text-dim"
                  placeholder="Filtrar por título…"
                  [value]="filterQuery()"
                  (input)="onFilterInput($event)"
                />
              </div>

              @if (filteredGroups().length === 0) {
                <div
                  data-testid="codekb-no-results"
                  class="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-4 text-center text-[0.72rem] text-dim"
                >
                  <i class="fa-solid fa-magnifying-glass text-base opacity-45" aria-hidden="true"></i>
                  <span>Sin resultados.</span>
                  <button type="button" class="btn" (click)="clearFilters()">Limpiar filtros</button>
                </div>
              } @else {
                @for (group of filteredGroups(); track group.category + ':' + group.label) {
                  <section data-testid="codekb-group" class="mt-1">
                    <p class="m-0 mb-1 px-1 text-[0.58rem] font-semibold uppercase tracking-wider text-dim">
                      {{ group.label }}
                    </p>
                    <ul class="m-0 flex list-none flex-col gap-0.5 p-0">
                      @for (doc of group.documents; track doc.path) {
                        <li>
                          <button
                            type="button"
                            data-testid="codekb-doc-item"
                            class="codekb-doc-item flex w-full cursor-pointer items-start gap-2 rounded-lg border border-transparent px-2 py-1.5 text-left"
                            [class.codekb-doc-item-active]="doc.path === selectedPath()"
                            [attr.data-path]="doc.path"
                            [attr.aria-current]="doc.path === selectedPath() ? 'true' : null"
                            (click)="selectDocument(doc)"
                          >
                            <span
                              class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-panel-2 text-[0.65rem] text-dim"
                              aria-hidden="true"
                            >
                              <i [class]="categoryIcon(doc.category)"></i>
                            </span>
                            <span class="min-w-0 flex-1">
                              <span class="block truncate text-[0.76rem] font-semibold text-ink">{{ doc.title }}</span>
                              <span class="block truncate text-[0.62rem] text-dim">{{ meta(doc) }}</span>
                            </span>
                            @if (doc.path === selectedPath()) {
                              <i
                                class="fa-solid fa-chevron-right mt-1 text-[0.55rem] text-brand"
                                aria-hidden="true"
                              ></i>
                            }
                          </button>
                        </li>
                      }
                    </ul>
                  </section>
                }
              }

              @if (run(); as activeRun) {
                <section
                  data-testid="codekb-run"
                  class="mt-auto flex flex-col gap-1.5 rounded-lg border border-border bg-panel-2 p-2.5"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[0.58rem] font-semibold uppercase tracking-wider text-dim">Último run</span>
                    <span
                      data-testid="codekb-run-scope"
                      class="inline-flex items-center rounded-full border border-yellow bg-yellow-soft px-1.5 py-[0.05rem] text-[0.6rem] font-semibold text-yellow"
                    >
                      {{ scopeLabel(activeRun.scopeKind) }}
                    </span>
                  </div>
                  <p class="m-0 text-[0.7rem] font-semibold text-ink">{{ date(activeRun.date) || 'Sin fecha' }}</p>
                  <p class="m-0 text-[0.64rem] text-dim">
                    Commit <span class="mono">{{ activeRun.shortCommit || '—' }}</span>
                  </p>
                  <div class="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <p class="m-0 text-[0.95rem] font-bold leading-none text-brand">{{ activeRun.analyzedPaths }}</p>
                      <p class="m-0 mt-0.5 text-[0.58rem] text-dim">rutas analizadas</p>
                    </div>
                    <div>
                      <p class="m-0 text-[0.95rem] font-bold leading-none text-ink">{{ activeRun.shallowPaths }}</p>
                      <p class="m-0 mt-0.5 text-[0.58rem] text-dim">rutas superficiales</p>
                    </div>
                  </div>
                  @if (activeRun.sourcePath) {
                    <button
                      type="button"
                      data-testid="codekb-open-timestamp"
                      class="mt-1 inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-left text-[0.66rem] font-semibold text-brand hover:underline"
                      (click)="openRunSource()"
                    >
                      Abrir {{ activeRun.sourceTitle || 'Reverse Engineering Timestamp' }}
                      <i class="fa-solid fa-chevron-right text-[0.5rem]" aria-hidden="true"></i>
                    </button>
                  }
                </section>
              } @else if (project(); as active) {
                <section
                  data-testid="codekb-run-empty"
                  class="mt-auto flex flex-col gap-1 rounded-lg border border-dashed border-border bg-panel-2 p-2.5"
                >
                  <span class="text-[0.58rem] font-semibold uppercase tracking-wider text-dim">Último run</span>
                  <p class="m-0 text-[0.68rem] text-dim">
                    Sin timestamp de ingeniería inversa en este proyecto. Última actualización:
                    {{ date(active.updatedAt) || '—' }}.
                  </p>
                </section>
              }
            </aside>

            <section class="min-w-0" aria-label="Documento CodeKB">
              @if (fileStatus() === 'loading' || fileStatus() === 'idle') {
                <div
                  data-testid="codekb-file-loading"
                  class="flex items-center gap-2.5 rounded-xl border border-border bg-panel p-4 text-[13px] text-dim"
                >
                  <i class="fa-solid fa-circle-notch fa-spin text-brand" aria-hidden="true"></i>
                  <span>Cargando documento…</span>
                </div>
              } @else if (fileStatus() === 'error') {
                <div data-testid="codekb-file-error" class="rounded-xl border border-red/40 bg-red-soft p-4">
                  <p class="m-0 flex items-start gap-2 text-[13px] text-red">
                    <i class="fa-solid fa-triangle-exclamation mt-0.5 shrink-0" aria-hidden="true"></i>
                    <span>{{ fileError() || 'No se pudo cargar el documento.' }}</span>
                  </p>
                  <button data-testid="codekb-file-retry" class="btn mt-3" type="button" (click)="retryFile()">
                    <i class="fa-solid fa-rotate-right" aria-hidden="true"></i>
                    <span>Reintentar</span>
                  </button>
                </div>
              } @else if (fileStatus() === 'empty') {
                <div
                  data-testid="codekb-file-empty"
                  class="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border bg-panel-2 p-6 text-center text-dim"
                >
                  <i class="fa-regular fa-file-lines text-xl opacity-45" aria-hidden="true"></i>
                  <p class="m-0 text-[0.8rem] font-semibold text-ink">El documento está vacío.</p>
                  <p class="m-0 text-[0.72rem]">No hay contenido Markdown para mostrar.</p>
                </div>
              } @else if (file(); as current) {
                <article data-testid="codekb-document" class="overflow-hidden rounded-xl border border-border bg-panel">
                  <div class="border-b border-border px-4 pb-3 pt-4 sm:px-5">
                    <p
                      data-testid="codekb-breadcrumb"
                      class="mono m-0 truncate text-[0.66rem] text-dim"
                      [attr.title]="index().codekbRoot + ' / ' + projectName() + ' / ' + current.path"
                    >
                      CodeKB / {{ projectName() }} / {{ current.path }}
                    </p>
                    <div class="mt-1 flex min-w-0 flex-wrap items-start gap-2">
                      <h2
                        data-testid="codekb-doc-title"
                        class="m-0 min-w-0 flex-1 text-[1.25rem] font-bold leading-tight text-ink"
                      >
                        {{ current.title }}
                      </h2>
                      <div class="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          data-testid="codekb-copy-path"
                          class="btn px-2!"
                          aria-label="Copiar ruta"
                          title="Copiar ruta"
                          (click)="copyPath()"
                        >
                          <i [class]="copiedPath() ? 'fa-solid fa-check text-green' : 'fa-regular fa-copy'"></i>
                        </button>
                        <button
                          type="button"
                          data-testid="codekb-open-workspace"
                          class="btn px-2!"
                          aria-label="Abrir en workspace"
                          title="Abrir en workspace"
                          (click)="openInWorkspace()"
                        >
                          <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
                        </button>
                      </div>
                    </div>
                    <div class="mt-2 flex flex-wrap items-center gap-1.5">
                      <span
                        class="inline-flex items-center rounded-full border border-border bg-panel-2 px-2 py-[0.08rem] text-[0.65rem] font-medium text-dim"
                        >Markdown</span
                      >
                      <span
                        class="inline-flex items-center rounded-full border border-border bg-panel-2 px-2 py-[0.08rem] text-[0.65rem] font-medium text-dim"
                        >{{ size(current.size) }}</span
                      >
                      <span
                        class="inline-flex items-center gap-1 rounded-full border border-green bg-green-soft px-2 py-[0.08rem] text-[0.65rem] font-medium text-green"
                      >
                        <i class="fa-regular fa-clock text-[0.6rem]" aria-hidden="true"></i>
                        Actualizado {{ date(current.mtimeMs) }}
                      </span>
                    </div>
                  </div>

                  <div class="codekb-content md p-4 sm:p-5" data-testid="codekb-content" data-codekb-document>
                    @for (block of blocks(); track $index) {
                      @if (block.kind === 'mermaid') {
                        <div data-testid="codekb-mermaid" class="my-3">
                          <app-mermaid-renderer [source]="block.source ?? ''" [allowAnyDiagram]="true" />
                        </div>
                      } @else {
                        <div class="codekb-block" [innerHTML]="block.html"></div>
                      }
                    }
                    @if (blocks().length === 0) {
                      <p class="text-[0.8rem] text-dim">Documento vacío.</p>
                    }
                  </div>
                </article>
              } @else {
                <div
                  data-testid="codekb-file-empty"
                  class="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-border bg-panel-2 p-6 text-center text-dim"
                >
                  <i class="fa-regular fa-file-lines text-xl opacity-45" aria-hidden="true"></i>
                  <p class="m-0 text-[0.8rem] font-semibold text-ink">Selecciona un documento.</p>
                </div>
              }
            </section>

            <aside
              class="codekb-context flex min-w-0 flex-col gap-3 lg:sticky lg:top-4"
              data-testid="codekb-context"
              aria-label="Contexto del documento"
            >
              <section class="rounded-xl border border-border bg-panel p-3" data-testid="codekb-outline">
                <button
                  type="button"
                  class="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-left lg:cursor-default"
                  [attr.aria-expanded]="outlineOpen()"
                  (click)="toggleOutline()"
                >
                  <span
                    class="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
                    aria-hidden="true"
                  >
                    <i class="fa-solid fa-list-ul text-[0.65rem]"></i>
                  </span>
                  <span class="min-w-0 flex-1 text-[0.82rem] font-semibold text-ink">En este documento</span>
                  <i
                    class="fa-solid text-[0.6rem] text-dim lg:hidden"
                    [class.fa-chevron-down]="outlineOpen()"
                    [class.fa-chevron-right]="!outlineOpen()"
                    aria-hidden="true"
                  ></i>
                </button>
                <div class="codekb-outline-list mt-2" [class.open]="outlineOpen()">
                  @if (outline().length === 0) {
                    <p class="m-0 px-1 text-[0.7rem] text-dim">Este documento no tiene secciones con encabezados.</p>
                  } @else {
                    <nav aria-label="Secciones del documento">
                      <ul class="m-0 flex list-none flex-col gap-0.5 p-0">
                        @for (heading of outline(); track heading.id) {
                          <li>
                            <button
                              type="button"
                              data-testid="codekb-outline-item"
                              class="codekb-outline-item w-full cursor-pointer rounded-md border-0 bg-transparent py-1 pr-2 text-left text-[0.72rem]"
                              [class.codekb-outline-item-active]="heading.id === activeHeadingId()"
                              [class.pl-5]="heading.level >= 3"
                              [class.pl-2]="heading.level < 3"
                              [attr.data-heading-id]="heading.id"
                              (click)="scrollToHeading(heading.id)"
                            >
                              {{ heading.text }}
                            </button>
                          </li>
                        }
                      </ul>
                    </nav>
                  }
                </div>
              </section>

              <section class="rounded-xl border border-border bg-panel p-3" data-testid="codekb-related">
                <div class="flex items-center gap-2">
                  <span
                    class="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
                    aria-hidden="true"
                  >
                    <i class="fa-solid fa-link text-[0.65rem]"></i>
                  </span>
                  <h3 class="m-0 text-[0.68rem] font-semibold uppercase tracking-wider text-dim">
                    Documentos relacionados
                  </h3>
                </div>
                @if (related().length === 0) {
                  <p class="m-0 mt-2 text-[0.7rem] text-dim">No hay otros documentos en este CodeKB.</p>
                } @else {
                  <ul class="m-0 mt-2 flex list-none flex-col gap-1.5 p-0">
                    @for (doc of related(); track doc.path) {
                      <li>
                        <button
                          type="button"
                          data-testid="codekb-related-item"
                          class="codekb-related-item flex w-full cursor-pointer items-start gap-2 rounded-lg border border-border bg-panel-2 px-2 py-1.5 text-left"
                          (click)="selectDocument(doc)"
                        >
                          <span
                            class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-panel text-[0.62rem] text-brand"
                            aria-hidden="true"
                          >
                            <i [class]="categoryIcon(doc.category)"></i>
                          </span>
                          <span class="min-w-0 flex-1">
                            <span class="block truncate text-[0.72rem] font-semibold text-ink">{{ doc.title }}</span>
                            <span class="block truncate text-[0.62rem] text-dim">{{ doc.categoryLabel }}</span>
                          </span>
                          <i class="fa-solid fa-chevron-right mt-1 text-[0.5rem] text-dim" aria-hidden="true"></i>
                        </button>
                      </li>
                    }
                  </ul>
                }
              </section>

              @if (run(); as activeRun) {
                <section class="rounded-xl border border-border bg-panel-2 p-3" data-testid="codekb-run-detail">
                  <div class="flex items-center gap-2">
                    <span
                      class="grid size-6 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand"
                      aria-hidden="true"
                    >
                      <i class="fa-solid fa-clock-rotate-left text-[0.65rem]"></i>
                    </span>
                    <div class="min-w-0 flex-1">
                      <h3 class="m-0 text-[0.82rem] font-semibold text-ink">Último run</h3>
                      <p class="m-0 text-[0.64rem] text-dim">Ingeniería inversa</p>
                    </div>
                  </div>
                  <div class="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-2">
                    <div>
                      <p class="m-0 text-[0.58rem] font-semibold uppercase tracking-wider text-dim">Fecha</p>
                      <p class="m-0 mt-0.5 text-[0.74rem] font-semibold text-ink">
                        {{ date(activeRun.date) || 'Sin fecha' }}
                      </p>
                    </div>
                    <div>
                      <p class="m-0 text-[0.58rem] font-semibold uppercase tracking-wider text-dim">Commit</p>
                      <p
                        class="mono m-0 mt-0.5 inline-flex rounded-md border border-border bg-panel px-1.5 py-[0.05rem] text-[0.68rem] font-semibold text-brand"
                      >
                        {{ activeRun.shortCommit || '—' }}
                      </p>
                    </div>
                  </div>
                  <div class="mt-2 flex flex-wrap items-center gap-2">
                    <span
                      class="inline-flex items-center rounded-full border border-yellow bg-yellow-soft px-2 py-[0.05rem] text-[0.62rem] font-semibold text-yellow"
                    >
                      {{ scopeLabel(activeRun.scopeKind) }}
                    </span>
                    @if (activeRun.intent) {
                      <span class="mono truncate text-[0.64rem] text-dim">{{ activeRun.intent }}</span>
                    }
                  </div>
                  <div class="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-2">
                    <div>
                      <p class="m-0 text-[1.05rem] font-bold leading-none text-brand">{{ activeRun.analyzedPaths }}</p>
                      <p class="m-0 mt-1 text-[0.62rem] text-dim">rutas analizadas</p>
                    </div>
                    <div>
                      <p class="m-0 text-[1.05rem] font-bold leading-none text-ink">{{ activeRun.shallowPaths }}</p>
                      <p class="m-0 mt-1 text-[0.62rem] text-dim">rutas superficiales</p>
                    </div>
                  </div>
                  @if (activeRun.sourcePath) {
                    <button
                      type="button"
                      data-testid="codekb-run-detail-open"
                      class="btn mt-3 w-full justify-center text-[0.68rem]"
                      (click)="openRunSource()"
                    >
                      Abrir {{ activeRun.sourceTitle || 'Reverse Engineering Timestamp' }}
                      <i class="fa-solid fa-chevron-right text-[0.5rem]" aria-hidden="true"></i>
                    </button>
                  }
                </section>
              }
            </aside>
          </div>
        }
      }
    </div>
  `,
})
export class CodekbViewComponent implements OnInit, OnDestroy {
  private readonly codekb = inject(CodekbService);
  private readonly viewerData = inject(ViewerDataService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly index = signal<CodekbIndex>(emptyCodekbIndex());
  protected readonly status = signal<ViewStatus>('loading');
  protected readonly error = signal<string | null>(null);
  protected readonly selectedProjectId = signal('');
  protected readonly selectedPath = signal('');
  protected readonly file = signal<CodekbFile | null>(null);
  protected readonly fileStatus = signal<ViewStatus>('idle');
  protected readonly fileError = signal<string | null>(null);
  protected readonly searchQuery = signal('');
  protected readonly filterQuery = signal('');
  protected readonly mobileDocsOpen = signal(false);
  protected readonly outlineOpen = signal(false);
  protected readonly activeHeadingId = signal('');
  protected readonly copiedPath = signal(false);

  protected readonly project = computed(
    () =>
      this.index().projects.find((item) => item.id === this.selectedProjectId()) ?? this.index().projects[0] ?? null,
  );
  protected readonly projectName = computed(() => this.project()?.name ?? '');
  protected readonly documents = computed(() => this.project()?.documents ?? []);
  protected readonly run = computed(() => this.project()?.run ?? null);
  protected readonly filteredGroups = computed(() =>
    groupCodekbDocuments(filterCodekbDocuments(this.documents(), this.searchQuery() || this.filterQuery())),
  );
  protected readonly blocks = computed(() => {
    const current = this.file();
    return current ? renderMarkdownBlocks(current.content, false, true) : [];
  });
  protected readonly outline = computed(() => {
    const headings =
      this.file()?.headings ?? this.documents().find((doc) => doc.path === this.selectedPath())?.headings ?? [];
    return headings.filter((heading) => heading.level >= 2 && heading.level <= 3);
  });
  protected readonly related = computed(() => relatedCodekbDocuments(this.documents(), this.selectedPath()));

  private indexSubscription: Subscription | null = null;
  private fileSubscription: Subscription | null = null;
  private eventsSubscription: Subscription | null = null;
  private pendingHeading = '';
  private copiedTimer: ReturnType<typeof setTimeout> | null = null;
  private previousSpace = '';
  private readonly onProjectChanged = (): void => this.loadIndex(true);

  constructor() {
    effect(() => {
      const service = this.viewerData as { activeSpace?: () => string };
      const space = typeof service.activeSpace === 'function' ? service.activeSpace() : '';
      if (space && this.previousSpace && space !== this.previousSpace) {
        this.indexSubscription?.unsubscribe();
        this.fileSubscription?.unsubscribe();
        this.selectedProjectId.set('');
        this.selectedPath.set('');
        this.file.set(null);
        this.fileStatus.set('idle');
        this.fileError.set(null);
        this.searchQuery.set('');
        this.filterQuery.set('');
        this.mobileDocsOpen.set(false);
        this.loadIndex();
      }
      if (space) this.previousSpace = space;
    });
  }

  ngOnInit(): void {
    this.loadIndex();
    this.eventsSubscription = this.viewerData.subscribeEvents().subscribe((event) => {
      if (eventTriggersRefresh(event)) this.loadIndex(true);
    });
    window.addEventListener('viewer-project-changed', this.onProjectChanged);
  }

  ngOnDestroy(): void {
    this.indexSubscription?.unsubscribe();
    this.fileSubscription?.unsubscribe();
    this.eventsSubscription?.unsubscribe();
    window.removeEventListener('viewer-project-changed', this.onProjectChanged);
    if (this.copiedTimer !== null) clearTimeout(this.copiedTimer);
  }

  protected loadIndex(background = false): void {
    if (!background || this.index().projects.length === 0) this.status.set('loading');
    this.error.set(null);
    this.indexSubscription?.unsubscribe();
    this.indexSubscription = this.codekb.getIndex().subscribe({
      next: (index) => this.applyIndex(index, background),
      error: (failure: unknown) => {
        this.status.set('error');
        this.error.set(errorMessage(failure));
      },
    });
  }

  protected refresh(): void {
    this.loadIndex(true);
  }

  protected onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement | null)?.value ?? '');
  }

  protected onFilterInput(event: Event): void {
    this.filterQuery.set((event.target as HTMLInputElement | null)?.value ?? '');
  }

  protected clearSearch(): void {
    this.searchQuery.set('');
  }

  protected clearFilters(): void {
    this.searchQuery.set('');
    this.filterQuery.set('');
  }

  protected onProjectSelect(event: Event): void {
    this.selectProject((event.target as HTMLSelectElement | null)?.value ?? '');
  }

  protected selectProject(projectId: string): void {
    if (!projectId || projectId === this.selectedProjectId()) return;
    this.selectedProjectId.set(projectId);
    this.mobileDocsOpen.set(false);
    const project = this.index().projects.find((item) => item.id === projectId);
    const first = project?.documents[0]?.path ?? '';
    this.selectedPath.set(first);
    this.file.set(null);
    this.fileStatus.set('idle');
    this.activeHeadingId.set('');
    this.pendingHeading = '';
    if (first) this.loadFile(projectId, first);
    else this.fileStatus.set('empty');
  }

  protected selectDocument(doc: CodekbDocument): void {
    this.mobileDocsOpen.set(false);
    this.outlineOpen.set(false);
    this.pendingHeading = '';
    this.selectedPath.set(doc.path);
    this.loadFile(this.selectedProjectId(), doc.path);
  }

  protected retryFile(): void {
    if (this.selectedPath()) this.loadFile(this.selectedProjectId(), this.selectedPath());
  }

  protected openRunSource(): void {
    const source = this.run()?.sourcePath;
    if (!source) return;
    const doc = this.documents().find((item) => item.path === source);
    if (doc) this.selectDocument(doc);
  }

  protected toggleMobileDocs(): void {
    this.mobileDocsOpen.update((open) => !open);
  }

  protected toggleOutline(): void {
    this.outlineOpen.update((open) => !open);
  }

  protected scrollToHeading(id: string): void {
    if (!id) return;
    this.activeHeadingId.set(id);
    const container = this.host.nativeElement.querySelector<HTMLElement>('[data-codekb-document]');
    const heading = container?.querySelector<HTMLElement>(`#${id}`);
    heading?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  protected copyPath(): void {
    const current = this.file();
    if (!current) return;
    const project = this.project();
    const prefix = project && project.id !== '@root' ? `${project.id}/` : '';
    const fullPath = `${this.index().codekbRoot}/${prefix}${current.path}`;
    const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
    const done = (): void => {
      this.copiedPath.set(true);
      if (this.copiedTimer !== null) clearTimeout(this.copiedTimer);
      this.copiedTimer = setTimeout(() => this.copiedPath.set(false), 1500);
    };
    if (clipboard?.writeText) {
      void clipboard
        .writeText(fullPath)
        .then(done)
        .catch(() => undefined);
    }
  }

  protected openInWorkspace(): void {
    const current = this.file();
    if (!current) return;
    const project = this.project();
    const prefix = project && project.id !== '@root' ? `${project.id}/` : '';
    const fullPath = `${this.index().codekbRoot}/${prefix}${current.path}`;
    void this.router.navigate(['/workspace'], { queryParams: { path: fullPath, returnTo: '/codekb' } });
  }

  protected categoryIcon(category: string): string {
    return codekbCategoryIcon(category);
  }

  protected meta(doc: CodekbDocument): string {
    return `${formatCodekbSize(doc.size)} · ${formatCodekbDate(doc.mtimeMs)}`;
  }

  protected size(bytes: number): string {
    return formatCodekbSize(bytes);
  }

  protected date(value: string | number | null | undefined): string {
    return formatCodekbDate(value);
  }

  protected scopeLabel(kind: string): string {
    return scopeKindLabel(kind);
  }

  private applyIndex(index: CodekbIndex, background: boolean): void {
    const previousProject = this.selectedProjectId();
    const previousPath = this.selectedPath();
    this.index.set(index);
    const nextStatus = codekbIndexStatus(index);
    this.status.set(nextStatus);
    if (nextStatus !== 'success') {
      this.selectedPath.set('');
      this.file.set(null);
      this.fileStatus.set('empty');
      this.activeHeadingId.set('');
      return;
    }
    const available = index.projects.some((item) => item.id === previousProject);
    const preferred =
      (available ? previousProject : '') ||
      index.projects.find((item) => item.id === index.activeProject)?.id ||
      index.projects[0].id;
    const project = index.projects.find((item) => item.id === preferred) ?? index.projects[0];
    const projectChanged = preferred !== previousProject;
    this.selectedProjectId.set(preferred);
    const keepPath = !projectChanged && project.documents.some((doc) => doc.path === previousPath);
    const nextPath = keepPath ? previousPath : (project.documents[0]?.path ?? '');
    this.selectedPath.set(nextPath);
    if (!nextPath) {
      this.file.set(null);
      this.fileStatus.set('empty');
      return;
    }
    if (projectChanged) {
      this.file.set(null);
      this.fileStatus.set('idle');
      this.activeHeadingId.set('');
      this.pendingHeading = '';
    }
    this.loadFile(preferred, nextPath, background && !projectChanged);
  }

  private loadFile(projectId: string, path: string, background = false): void {
    if (!path) {
      this.file.set(null);
      this.fileStatus.set('empty');
      return;
    }
    if (!background || !this.file()) this.fileStatus.set('loading');
    this.fileError.set(null);
    this.fileSubscription?.unsubscribe();
    this.fileSubscription = this.codekb.getFile(projectId, path).subscribe({
      next: (current) => {
        if (this.selectedProjectId() !== projectId || this.selectedPath() !== path) return;
        this.file.set(current);
        this.fileStatus.set(documentViewStatus(current.content));
        const firstHeading = this.outline()[0]?.id ?? '';
        this.activeHeadingId.set(firstHeading);
        if (this.pendingHeading) {
          const target = this.pendingHeading;
          this.pendingHeading = '';
          afterNextRender(() => this.scrollToHeading(target), { injector: this.injector });
        }
      },
      error: (failure: unknown) => {
        if (this.selectedProjectId() !== projectId || this.selectedPath() !== path) return;
        this.fileStatus.set('error');
        this.fileError.set(errorMessage(failure));
      },
    });
  }
}

function errorMessage(failure: unknown): string {
  if (failure instanceof ViewerProblemError) {
    return failure.problem.detail || failure.problem.title;
  }
  if (failure instanceof Error) return failure.message;
  return 'No se pudo completar la operación.';
}
