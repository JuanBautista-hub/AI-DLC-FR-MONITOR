import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  ProjectPickerComponent,
  WorkspaceSummary,
  formatWorkspaceOpened,
  workspaceErrorMessage,
  workspaceMonogram,
} from './project-picker.component';

const SMARTVOL: WorkspaceSummary = {
  path: 'C:\\repo\\smartvol',
  name: 'smartvol',
  root: 'C:\\repo\\smartvol\\aidlc',
  createdAt: '2026-12-01T10:00:00.000Z',
  lastOpenedAt: new Date().toISOString(),
  current: true,
};

const VIEWER: WorkspaceSummary = {
  path: 'C:\\repo\\aidlc-viewer',
  name: 'aidlc-viewer',
  root: 'C:\\repo\\aidlc-viewer\\aidlc',
  createdAt: '2026-12-01T10:00:00.000Z',
  lastOpenedAt: '2026-12-20T18:10:00.000Z',
  current: false,
};

function payload(overrides: Record<string, unknown> = {}) {
  return {
    project: SMARTVOL.path,
    root: SMARTVOL.root,
    space: 'default',
    active: SMARTVOL,
    workspaces: [SMARTVOL, VIEWER],
    ...overrides,
  };
}

describe('ProjectPickerComponent', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<ProjectPickerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProjectPickerComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function createLoaded(initial = payload()): void {
    fixture = TestBed.createComponent(ProjectPickerComponent);
    fixture.detectChanges();
    http.expectOne('/api/workspaces').flush(initial);
    http.expectOne('/api/overview').flush({ token: 'tok' });
    fixture.detectChanges();
  }

  function openDialog(): void {
    const trigger = fixture.nativeElement.querySelector('[data-testid="change-workspace-open"]') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();
  }

  it('muestra el workspace activo con su ruta fija y sin explorador de carpetas', () => {
    fixture = TestBed.createComponent(ProjectPickerComponent);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('[data-testid="change-workspace-open"]') as HTMLButtonElement;
    expect(trigger.disabled).toBeTrue();
    expect(fixture.nativeElement.querySelector('[data-testid="workspace-loading"]')).not.toBeNull();

    http.expectOne('/api/workspaces').flush(payload());
    http.expectOne('/api/overview').flush({ token: 'tok' });
    fixture.detectChanges();

    const root: HTMLElement = fixture.nativeElement;
    expect(root.textContent).toContain('Workspace del proyecto');
    expect(root.querySelector('[data-testid="active-workspace-name"]')?.textContent).toContain('smartvol');
    expect(root.querySelector('[data-testid="active-workspace-path"]')?.textContent).toContain(SMARTVOL.path);
    expect(root.querySelector('[data-testid="active-workspace-root"]')?.textContent).toContain(SMARTVOL.root);
    expect(root.querySelector('[data-testid="active-workspace-space"]')?.textContent).toContain('default');
    expect(root.querySelector('[data-testid="active-workspace-opened"]')?.textContent).toContain('Hoy ·');
    expect(root.querySelector('[data-testid="workspace-fixed-hint"]')?.textContent).toContain(
      'La ruta se mantiene fija',
    );
    expect(root.querySelectorAll('button').length).toBe(1);
    expect(root.textContent).not.toContain('Subir');
    expect(root.querySelector('[aria-label="Explorador de carpetas"]')).toBeNull();
    expect(trigger.disabled).toBeFalse();
  });

  it('abre el selector, filtra por texto, cambia de workspace y avisa al visor', () => {
    createLoaded();
    const events: Event[] = [];
    const listener = (event: Event) => events.push(event);
    window.addEventListener('viewer-project-changed', listener);

    openDialog();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[data-testid="workspace-dialog"]')).not.toBeNull();
    expect(root.querySelectorAll('[role="radio"]').length).toBe(2);
    const currentOption = root.querySelector('[data-testid="workspace-option-smartvol"]') as HTMLButtonElement;
    expect(currentOption.getAttribute('aria-checked')).toBe('true');
    expect(currentOption.textContent).toContain('Actual');
    const confirm = root.querySelector('[data-testid="workspace-dialog-confirm"]') as HTMLButtonElement;
    expect(confirm.disabled).toBeTrue();

    const search = root.querySelector('[data-testid="workspace-search"]') as HTMLInputElement;
    search.value = 'viewer';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('[role="radio"]').length).toBe(1);
    expect(root.textContent).not.toContain('Actual');

    const viewerOption = root.querySelector('[data-testid="workspace-option-aidlc-viewer"]') as HTMLButtonElement;
    viewerOption.click();
    fixture.detectChanges();
    expect(viewerOption.getAttribute('aria-checked')).toBe('true');
    expect(confirm.disabled).toBeFalse();

    confirm.click();
    fixture.detectChanges();
    expect(confirm.textContent).toContain('Cambiando');
    const request = http.expectOne('/api/workspaces/activate');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ path: VIEWER.path });
    expect(request.request.headers.get('x-viewer-token')).toBe('tok');

    const updated = [SMARTVOL, VIEWER].map((item) => ({ ...item, current: item.path === VIEWER.path }));
    request.flush(payload({ project: VIEWER.path, root: VIEWER.root, active: updated[1], workspaces: updated }));
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-dialog"]')).toBeNull();
    expect(root.querySelector('[data-testid="active-workspace-name"]')?.textContent).toContain('aidlc-viewer');
    expect(root.querySelector('[data-testid="active-workspace-path"]')?.textContent).toContain(VIEWER.path);
    expect(events.length).toBe(1);

    window.removeEventListener('viewer-project-changed', listener);
  });

  it('muestra el error de activación dentro del diálogo y permite cancelar o cerrar', () => {
    createLoaded();
    openDialog();
    const root: HTMLElement = fixture.nativeElement;
    const viewerOption = root.querySelector('[data-testid="workspace-option-aidlc-viewer"]') as HTMLButtonElement;
    viewerOption.click();
    fixture.detectChanges();
    (root.querySelector('[data-testid="workspace-dialog-confirm"]') as HTMLButtonElement).click();
    const request = http.expectOne('/api/workspaces/activate');
    request.flush(
      { type: 'about:blank', title: 'Conflicto', status: 409, detail: 'La carpeta ya no está disponible.' },
      { status: 409, statusText: 'Conflict' },
    );
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-dialog"]')).not.toBeNull();
    expect(root.querySelector('[data-testid="workspace-action-error"]')?.textContent).toContain(
      'La carpeta ya no está disponible.',
    );
    const confirm = root.querySelector('[data-testid="workspace-dialog-confirm"]') as HTMLButtonElement;
    expect(confirm.textContent).toContain('Cambiar workspace');
    expect(confirm.disabled).toBeFalse();

    (root.querySelector('[data-testid="workspace-dialog-cancel"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-dialog"]')).toBeNull();

    openDialog();
    const backdrop = root.querySelector('[data-testid="workspace-dialog-backdrop"]') as HTMLElement;
    backdrop.click();
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-dialog"]')).toBeNull();

    openDialog();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    const search = root.querySelector('[data-testid="workspace-search"]') as HTMLInputElement;
    expect(document.activeElement).toBe(search);
    search.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-dialog"]')).toBeNull();
  });

  // Dado un proyecto no registrado, cuando abro su ruta, entonces queda activo en el visor.
  it('registra y activa una carpeta nueva por ruta sin usar el filtro de búsqueda', () => {
    createLoaded();
    openDialog();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector('[data-testid="workspace-path"]') as HTMLInputElement;
    const open = root.querySelector('[data-testid="workspace-path-open"]') as HTMLButtonElement;
    expect(open.disabled).toBeTrue();
    const path = 'C:\\Users\\fullstack\\Documents\\PROYECTOS\\SMARVOL\\AGENTES\\AgenteSCD';
    input.value = `  ${path}  `;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelectorAll('[role="radio"]').length).toBe(2);
    expect(open.disabled).toBeFalse();
    const listener = jasmine.createSpy('projectChanged');
    window.addEventListener('viewer-project-changed', listener);
    try {
      open.click();
      fixture.detectChanges();
      expect(open.disabled).toBeTrue();
      const request = http.expectOne('/api/workspaces/activate');
      expect(request.request.body).toEqual({ path });
      expect(request.request.headers.get('x-viewer-token')).toBe('tok');
      const active = { ...VIEWER, name: 'AgenteSCD', path, root: `${path}\\aidlc`, current: true };
      request.flush(payload({ active, project: path, root: active.root, workspaces: [active] }));
      fixture.detectChanges();
      expect(root.querySelector('[data-testid="workspace-dialog"]')).toBeNull();
      expect(root.querySelector('[data-testid="active-workspace-path"]')?.textContent).toContain(path);
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('viewer-project-changed', listener);
    }
  });

  // Dada una ruta inválida, cuando el servidor la rechaza, entonces se conserva el proyecto activo.
  it('mantiene la ruta y el proyecto activo ante un error y permite corregirla', () => {
    createLoaded();
    openDialog();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector('[data-testid="workspace-path"]') as HTMLInputElement;
    input.value = 'C:\\sin-aidlc';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (root.querySelector('[data-testid="workspace-path-open"]') as HTMLButtonElement).click();
    http
      .expectOne('/api/workspaces/activate')
      .flush({ detail: 'la carpeta seleccionada no contiene aidlc/' }, { status: 400, statusText: 'Bad Request' });
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-action-error"]')?.textContent).toContain('no contiene aidlc/');
    expect(input.value).toBe('C:\\sin-aidlc');
    expect(fixture.componentInstance.active()?.path).toBe(SMARTVOL.path);
    input.value = '   ';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect((root.querySelector('[data-testid="workspace-path-open"]') as HTMLButtonElement).disabled).toBeTrue();
    expect(root.querySelector('[data-testid="workspace-action-error"]')).toBeNull();
  });

  // Dado que no hay token, cuando ingreso una ruta, entonces no se permite activar el proyecto.
  it('impide abrir rutas sin token y limpia la ruta al reabrir el diálogo', () => {
    fixture = TestBed.createComponent(ProjectPickerComponent);
    fixture.detectChanges();
    http.expectOne('/api/workspaces').flush(payload());
    http.expectOne('/api/overview').flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    openDialog();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector('[data-testid="workspace-path"]') as HTMLInputElement;
    input.value = 'C:\\repo\\nuevo';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect((root.querySelector('[data-testid="workspace-path-open"]') as HTMLButtonElement).disabled).toBeTrue();
    (root.querySelector('[data-testid="workspace-dialog-cancel"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    openDialog();
    expect((root.querySelector('[data-testid="workspace-path"]') as HTMLInputElement).value).toBe('');
    http.expectNone('/api/workspaces/activate');
  });

  it('filtra sin resultados y cierra con la X', () => {
    createLoaded();
    openDialog();
    const root: HTMLElement = fixture.nativeElement;
    const search = root.querySelector('[data-testid="workspace-search"]') as HTMLInputElement;
    search.value = 'no-existe';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-list-empty"]')?.textContent).toContain('No hay workspaces');
    expect((root.querySelector('[data-testid="workspace-dialog-confirm"]') as HTMLButtonElement).disabled).toBeTrue();

    (root.querySelector('[data-testid="workspace-dialog-close"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="workspace-dialog"]')).toBeNull();
  });

  it('muestra el error de carga y reintenta', () => {
    fixture = TestBed.createComponent(ProjectPickerComponent);
    fixture.detectChanges();
    http
      .expectOne('/api/workspaces')
      .flush(
        { type: 'about:blank', title: 'Error interno', status: 500, detail: 'Base de datos no disponible' },
        { status: 500, statusText: 'Server Error' },
      );
    http.expectOne('/api/overview').flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[data-testid="workspace-load-error"]')?.textContent).toContain(
      'No se pudieron cargar los workspaces',
    );
    expect(root.textContent).toContain('Base de datos no disponible');

    const retry = root.querySelector('[data-testid="workspace-load-error"] button') as HTMLButtonElement;
    retry.click();
    fixture.detectChanges();
    http.expectOne('/api/workspaces').flush(payload({ active: null, workspaces: [{ ...SMARTVOL, current: true }] }));
    http.expectOne('/api/overview').flush({ token: 'tok' });
    fixture.detectChanges();
    expect(root.querySelector('[data-testid="active-workspace-name"]')?.textContent).toContain('smartvol');
  });

  it('formatea iniciales, fechas y mensajes de error', () => {
    expect(workspaceMonogram('smartvol')).toBe('SM');
    expect(workspaceMonogram('MULTI SASS SMARTVOL-CORPORATIVE')).toBe('MS');
    expect(workspaceMonogram('aidlc-viewer')).toBe('AV');
    expect(workspaceMonogram('')).toBe('WS');

    const now = new Date(2026, 11, 22, 12, 0, 0);
    expect(formatWorkspaceOpened(new Date(2026, 11, 22, 9, 42).toISOString(), now)).toBe('Hoy · 09:42');
    expect(formatWorkspaceOpened(new Date(2026, 11, 21, 18, 10).toISOString(), now)).toBe('Ayer · 18:10');
    expect(formatWorkspaceOpened(new Date(2026, 11, 18, 12, 5).toISOString(), now)).toMatch(/^18 \w+ · 12:05$/);
    expect(formatWorkspaceOpened('no-es-fecha', now)).toBe('—');

    expect(workspaceErrorMessage({ error: { detail: 'detalle' } })).toBe('detalle');
    expect(workspaceErrorMessage({ error: { error: 'legacy' } })).toBe('legacy');
    expect(workspaceErrorMessage({ error: { title: 'Título' } })).toBe('Título');
    expect(workspaceErrorMessage({ message: 'sin red' })).toBe('sin red');
    expect(workspaceErrorMessage('otro')).toBe('No se pudo completar la operación.');
  });
});
