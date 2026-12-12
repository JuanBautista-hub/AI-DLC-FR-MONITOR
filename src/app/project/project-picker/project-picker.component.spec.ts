import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProjectPickerComponent } from './project-picker.component';

describe('ProjectPickerComponent', () => {
  let http: HttpTestingController;
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectPickerComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());
  it('explora carpetas y muestra errores del servidor', () => {
    const fixture = TestBed.createComponent(ProjectPickerComponent);
    fixture.detectChanges();
    http.expectOne('/api/project').flush({ project: 'C:/repo' });
    http.expectOne('/api/overview').flush({ token: 't' });
    http
      .expectOne((r) => r.url === '/api/fs')
      .flush({ path: 'C:/', parent: null, roots: [], dirs: [], hasAidlc: false, isAidlc: false, project: 'C:/repo' });
    fixture.componentInstance.browse('missing');
    http
      .expectOne((r) => r.url === '/api/fs' && r.params.get('path') === 'missing')
      .flush({ error: 'carpeta inválida' }, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('carpeta inválida');
    expect(fixture.nativeElement.querySelector('[aria-label="Explorador de carpetas"]')).not.toBeNull();
  });
});
