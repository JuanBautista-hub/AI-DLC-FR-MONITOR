import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

const HTML_POLICY = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">`;

@Component({
  selector: 'app-media-viewer',
  standalone: true,
  host: { class: 'flex min-h-0 min-w-0 flex-1 flex-col' },
  template: `
    @switch (kind()) {
      @case ('html') {
        <iframe
          class="min-h-64 w-full flex-1 border-0 bg-white"
          sandbox=""
          referrerpolicy="no-referrer"
          [title]="label()"
          [srcdoc]="htmlDocument()"
          [style.zoom]="zoom() / 100"
          [style.width.%]="10000 / zoom()"
          data-testid="html-preview"
        ></iframe>
      }
      @case ('image') {
        @if (url(); as src) {
          <div class="min-h-0 flex-1 overflow-auto p-3">
            <img
              class="mx-auto"
              [style.max-width.%]="zoom() < 100 ? 10000 / zoom() : 100"
              [style.zoom]="zoom() / 100"
              [src]="src"
              [alt]="label()"
              (error)="imageError.set(true)"
              data-testid="image-preview"
            />
            @if (imageError()) {
              <p role="status">El navegador no puede mostrar esta imagen.</p>
            }
          </div>
        }
      }
      @case ('pdf') {
        @if (pdfUrl(); as src) {
          <iframe
            class="min-h-64 w-full flex-1 border-0 bg-panel"
            [title]="label()"
            [src]="src"
            data-testid="pdf-preview"
          ></iframe>
          <a class="self-end px-3 py-1 text-sm text-brand" [href]="url()" [download]="label()">Descargar PDF</a>
        }
      }
    }
  `,
})
export class MediaViewerComponent {
  private readonly sanitizer = inject(DomSanitizer);
  readonly kind = input.required<'html' | 'image' | 'pdf'>();
  readonly label = input.required<string>();
  readonly blob = input<Blob>();
  readonly html = input('');
  readonly zoom = input(100);
  protected readonly url = signal('');
  protected readonly imageError = signal(false);
  protected readonly pdfUrl = computed(() => {
    const url = this.url();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });
  // La plantilla impone sandbox sin permisos y antepone una política fija al documento.
  protected readonly htmlDocument = computed(() => this.sanitizer.bypassSecurityTrustHtml(HTML_POLICY + this.html()));

  constructor() {
    effect((cleanup) => {
      const file = this.blob();
      const url = file ? URL.createObjectURL(file) : '';
      this.url.set(url);
      this.imageError.set(false);
      if (url) cleanup(() => URL.revokeObjectURL(url));
    });
  }
}
