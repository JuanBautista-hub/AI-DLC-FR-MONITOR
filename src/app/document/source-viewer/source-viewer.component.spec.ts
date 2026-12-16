import { TestBed } from '@angular/core/testing';
import { fileTypeLabel, mediaKind } from '../models/source-file-type';
import { formatJsonSource, SourceViewerComponent } from './source-viewer.component';

describe('SourceViewerComponent', () => {
  it('formatea JSON sin alterar números grandes, claves repetidas ni cadenas y rechaza JSON inválido', () => {
    const input = '{"n":9007199254740993,"n":1,"s":"[a, b]"}';
    expect(formatJsonSource(input)).toBe('{\n  "n": 9007199254740993,\n  "n": 1,\n  "s": "[a, b]"\n}');
    expect(formatJsonSource('{"a":}')).toBeNull();
  });

  it('reconoce formatos por extensión y muestra el código sin interpretar sus etiquetas', () => {
    expect([fileTypeLabel('app.PY'), fileTypeLabel('lib.rs'), mediaKind('f.PDF'), mediaKind('m.webp')]).toEqual([
      'Python',
      'Rust',
      'pdf',
      'image',
    ]);
    const fixture = TestBed.createComponent(SourceViewerComponent);
    fixture.componentRef.setInput('path', 'app.ts');
    fixture.componentRef.setInput('content', `const tag = '<b>literal</b>';`);
    fixture.detectChanges();
    const code: HTMLElement = fixture.nativeElement.querySelector('.source-code');
    expect(code.querySelector('.source-token-keyword')?.textContent).toBe('const');
    expect(code.querySelector('b')).toBeNull();
    expect(code.textContent).toContain('<b>literal</b>');
  });
});
