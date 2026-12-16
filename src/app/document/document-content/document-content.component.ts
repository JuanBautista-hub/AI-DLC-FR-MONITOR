import { Component, Input, inject } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { documentFileLabel, tableRows } from '../models/document-view.models';
import { sourceProfile } from '../models/source-file-type';
import { SourceViewerComponent } from '../source-viewer/source-viewer.component';
import { isSafeDocumentPath, rawUrl } from '../../intents/models/intent-view.models';

/** Presentación compartida de formatos no Markdown. */
@Component({
  selector: 'app-document-content',
  standalone: true,
  imports: [SourceViewerComponent],
  template: `
    @switch (kind) {
      @case ('image') {
        @if (safeResource) {
          <img
            data-testid="document-image"
            class="max-w-full rounded-lg border border-border m-3"
            [attr.src]="resourceUrl"
            [attr.alt]="fileName"
          />
        } @else {
          <p role="alert">Ruta de documento no permitida.</p>
        }
      }
      @case ('html') {
        @if (safeResource) {
          <iframe
            data-testid="document-html"
            class="h-[60vh] w-full border-0 bg-white"
            [src]="safeHtmlUrl"
            sandbox=""
            [attr.title]="fileName"
          ></iframe>
        } @else {
          <p role="alert">Ruta de documento no permitida.</p>
        }
      }
      @case ('json') {
        <app-source-viewer data-testid="document-json" [path]="path" [content]="content" format="json" />
      }
      @case ('table') {
        <div class="m-3 overflow-auto">
          <table data-testid="document-table" class="text-[13px]">
            <thead>
              <tr>
                @for (cell of rows[0] ?? []; track $index) {
                  <th>{{ cell }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (row of rows.slice(1); track $index) {
                <tr>
                  @for (cell of row; track $index) {
                    <td>{{ cell }}</td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
      @default {
        @if (isSource) {
          <app-source-viewer [path]="path" [content]="content" />
        } @else {
          <pre data-testid="document-text" class="m-3 whitespace-pre-wrap break-words text-[12.5px]">{{ content }}</pre>
        }
      }
    }
  `,
})
export class DocumentContentComponent {
  private readonly sanitizer = inject(DomSanitizer);
  @Input() kind = 'text';
  @Input() content = '';
  @Input() path = '';

  get safeResource(): boolean {
    return isSafeDocumentPath(this.path);
  }
  get resourceUrl(): string {
    return rawUrl(this.path);
  }
  get safeHtmlUrl() {
    return this.sanitizer.bypassSecurityTrustResourceUrl(this.safeResource ? this.resourceUrl : 'about:blank');
  }
  get fileName(): string {
    return documentFileLabel(this.path);
  }
  get isSource(): boolean {
    return !!sourceProfile(this.path);
  }
  get rows(): string[][] {
    return tableRows(this.content, this.path.toLowerCase().endsWith('.csv') ? ',' : '\t');
  }
}
