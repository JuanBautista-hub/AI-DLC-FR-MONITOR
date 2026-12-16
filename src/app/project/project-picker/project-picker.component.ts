import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';

interface ProjectListing {
  path: string;
  parent: string | null;
  roots: Array<{ name: string; path: string }>;
  dirs: Array<{ name: string; path: string }>;
  hasAidlc: boolean;
  isAidlc: boolean;
  project: string;
}

@Component({
  selector: 'app-project-picker',
  standalone: true,
  template: `<section class="mx-auto max-w-5xl space-y-5 p-4 sm:p-6">
    <div>
      <p class="text-sm font-semibold text-brand">Espacio de trabajo</p>
      <h1 class="text-2xl font-bold">Carpeta del proyecto</h1>
      <p class="mt-1 text-dim">Elige la raíz que quieres explorar en el visor.</p>
    </div>
    <p class="rounded-xl border border-border bg-panel p-4 shadow-sm break-all">
      Proyecto activo: <strong>{{ project || 'Cargando…' }}</strong>
    </p>
    <section
      aria-label="Explorador de carpetas"
      class="space-y-4 rounded-xl border border-border bg-panel p-4 shadow-sm sm:p-6"
    >
      <div class="flex gap-2">
        <button class="btn" (click)="goParent()" [disabled]="!listing?.parent">Subir</button>
        <span class="self-center break-all">{{ listing?.path }}</span>
      </div>
      <nav aria-label="Unidades disponibles" class="flex flex-wrap gap-2">
        @for (root of listing?.roots ?? []; track root.path) {
          <button class="btn" (click)="browse(root.path)">{{ root.name }}</button>
        }
      </nav>
      @if (error) {
        <p role="alert" class="text-red-600">{{ error }}</p>
      }
      <ul class="max-h-96 space-y-1 overflow-auto rounded-lg border border-border bg-panel-2 p-2">
        @for (dir of listing?.dirs ?? []; track dir.path) {
          <li>
            <button class="btn w-full justify-start break-all text-left" (click)="browse(dir.path)">
              📁 {{ dir.name }}
            </button>
          </li>
        }
      </ul>
      @if (listing?.hasAidlc || listing?.isAidlc) {
        <button class="btn primary" (click)="select(listing!.path)" [disabled]="!token">Usar esta carpeta</button>
      } @else {
        <p class="text-sm text-dim">Selecciona una carpeta que contenga AI-DLC.</p>
      }
    </section>
  </section>`,
})
export class ProjectPickerComponent implements OnInit {
  private readonly http = inject(HttpClient);
  listing: ProjectListing | null = null;
  project = '';
  error = '';
  token = '';

  ngOnInit(): void {
    this.http
      .get<{ project: string }>('/api/project')
      .subscribe({ next: (r) => (this.project = r.project), error: (e) => this.fail(e) });
    this.http.get<{ token: string }>('/api/overview').subscribe({ next: (r) => (this.token = r.token || '') });
    this.browse('');
  }
  browse(path: string): void {
    this.error = '';
    this.http
      .get<ProjectListing>('/api/fs', { params: { path } })
      .subscribe({ next: (r) => (this.listing = r), error: (e) => this.fail(e) });
  }
  goParent(): void {
    if (this.listing?.parent) this.browse(this.listing.parent);
  }
  select(path: string): void {
    this.error = '';
    this.http
      .post<{ project: string }>('/api/root', { path }, { headers: { 'x-viewer-token': this.token } })
      .subscribe({
        next: (r) => {
          this.project = r.project;
          window.dispatchEvent(new Event('viewer-project-changed'));
          this.browse(path);
        },
        error: (e) => this.fail(e),
      });
  }
  private fail(error: { error?: { error?: string }; message?: string }): void {
    this.error = error.error?.error || error.message || 'No se pudo completar la operación.';
  }
}
