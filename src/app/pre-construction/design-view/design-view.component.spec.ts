import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { routes } from '../../app.routes';
import {
  defaultConfiguration,
  defaultDesignArtifacts,
  type Applicability,
  type DesignArtifact,
  type Problem,
  type Prompts,
  type ReminderConfiguration,
  type ReminderKey,
} from '../models/pre-construction.models';
import { PreConstructionRemindersService } from '../services/pre-construction-reminders.service';
import { DesignViewComponent } from './design-view.component';

class RemindersStub {
  readonly configuration = signal<ReminderConfiguration>(defaultConfiguration());
  readonly applicability = signal<Applicability>({ database: 'applies', uiMockups: 'applies' });
  readonly prompts = signal<Prompts>({ database: '', uiMockups: '' });
  readonly databaseArtifact = signal<DesignArtifact>(defaultDesignArtifacts('261217-demo').database);
  readonly uiMockupsArtifact = signal<DesignArtifact>(defaultDesignArtifacts('261217-demo').uiMockups);
  readonly intent = signal('261217-demo');
  readonly loading = signal(false);
  readonly error = signal<Problem | null>(null);
  readonly bannerVisible = signal(false);

  readonly approveReminder = jasmine.createSpy('approveReminder').and.resolveTo();
  readonly load = jasmine.createSpy('load');
  readonly retry = jasmine.createSpy('retry');
  readonly copyPrompt = jasmine.createSpy('copyPrompt').and.resolveTo();
  readonly continueToConstruction = jasmine.createSpy('continueToConstruction').and.resolveTo();
  readonly disableReminder = jasmine.createSpy('disableReminder').and.resolveTo();
}

describe('DesignViewComponent', () => {
  let stub: RemindersStub;
  let fixture: ComponentFixture<DesignViewComponent>;
  let renderSpy: jasmine.Spy;
  let failMermaid: boolean;
  let previousMermaid: PropertyDescriptor | undefined;

  beforeEach(async () => {
    failMermaid = false;
    stub = new RemindersStub();
    previousMermaid = Object.getOwnPropertyDescriptor(globalThis, 'mermaid');
    renderSpy = jasmine.createSpy('render').and.callFake(async (_id: string, source: string) => {
      if (failMermaid) throw new Error('Sintaxis Mermaid inválida');
      return { svg: `<svg data-source="${source.replace(/\s+/g, ' ')}"></svg>` };
    });
    Object.defineProperty(globalThis, 'mermaid', {
      configurable: true,
      writable: true,
      value: { initialize: () => {}, render: renderSpy },
    });
    await TestBed.configureTestingModule({
      imports: [DesignViewComponent],
      providers: [{ provide: PreConstructionRemindersService, useValue: stub }],
    }).compileComponents();
    fixture = TestBed.createComponent(DesignViewComponent);
  });

  afterEach(() => {
    if (previousMermaid) Object.defineProperty(globalThis, 'mermaid', previousMermaid);
    else delete (globalThis as { mermaid?: unknown }).mermaid;
  });

  function query<T extends HTMLElement = HTMLElement>(testId: string): T | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as T | null;
  }

  function queryAll(testId: string): NodeListOf<HTMLElement> {
    return fixture.nativeElement.querySelectorAll(`[data-testid="${testId}"]`) as NodeListOf<HTMLElement>;
  }

  async function settle(): Promise<void> {
    await Promise.resolve();
    await fixture.whenStable();
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
  }

  function setDatabaseArtifact(content: string): void {
    stub.databaseArtifact.set({
      path: 'inception/pre-construction/database-schema.md',
      kind: 'database-schema',
      exists: true,
      content,
    });
  }

  function setUiMockupsArtifact(content: string): void {
    stub.uiMockupsArtifact.set({
      path: 'inception/pre-construction/ui-mockups.md',
      kind: 'ui-mockups',
      exists: true,
      content,
    });
  }

  function updateConfiguration(update: (current: ReminderConfiguration) => ReminderConfiguration): void {
    stub.configuration.set(update(stub.configuration()));
  }

  function setExternalUrl(externalUrl: string): void {
    updateConfiguration((current) => ({ ...current, uiMockups: { ...current.uiMockups, externalUrl } }));
  }

  function setStatus(key: ReminderKey, status: ReminderConfiguration['database']['status']): void {
    updateConfiguration((current) =>
      key === 'database'
        ? { ...current, database: { ...current.database, status } }
        : { ...current, uiMockups: { ...current.uiMockups, status } },
    );
  }

  it('renderiza el título y las secciones «Base de datos» y «Mockups» con estados vacíos', () => {
    fixture.detectChanges();

    const view = query('design-view');
    expect(view).not.toBeNull();
    expect(view?.textContent).toContain('Diseño (Pre-Construction)');
    expect(query('design-section-database')?.textContent).toContain('Base de datos');
    expect(query('design-section-mockups')?.textContent).toContain('Mockups');
    expect(query('design-empty-database')?.textContent).toContain('database-schema.md');
    expect(query('design-empty-uiMockups')?.textContent).toContain('ui-mockups.md');
    expect(query('design-external-link')).toBeNull();
    expect(query('design-external-empty')?.textContent).toContain('Sin enlace externo configurado');
    expect(query('design-approve-database')).toBeNull();
    expect(query('design-approve-uiMockups')).toBeNull();
  });

  it('muestra un estado de carga accesible en cada sección', () => {
    stub.loading.set(true);
    fixture.detectChanges();

    for (const key of ['database', 'uiMockups']) {
      const loading = query(`design-loading-${key}`);
      expect(loading).not.toBeNull();
      expect(loading?.getAttribute('role')).toBe('status');
      expect(loading?.getAttribute('aria-busy')).toBe('true');
      expect(loading?.textContent).toContain('Cargando');
    }
  });

  it('renderiza como SVG los bloques erDiagram extraídos de database-schema.md', async () => {
    setDatabaseArtifact(['# Esquema', '```mermaid', 'erDiagram', '  CLIENTE ||--o{ PEDIDO : tiene', '```'].join('\n'));
    fixture.detectChanges();
    await settle();

    expect(queryAll('mermaid-block').length).toBe(1);
    const svg = query('mermaid-svg');
    expect(svg).not.toBeNull();
    expect(svg?.querySelector('svg')).not.toBeNull();
    expect(renderSpy).toHaveBeenCalledTimes(1);
    expect(query('design-database-content')).toBeNull();
  });

  it('muestra el contenido como código si database-schema.md no tiene bloques mermaid', () => {
    setDatabaseArtifact('# Solo diccionario\nSin bloques Mermaid.');
    fixture.detectChanges();

    expect(query('design-database-content')?.textContent).toContain('Sin bloques Mermaid.');
    expect(query('design-database-no-erd')?.textContent).toContain('Sin diagrama ERD');
    expect(queryAll('mermaid-block').length).toBe(0);
  });

  it('muestra el contenido de ui-mockups.md y un enlace externo https validado', () => {
    setUiMockupsArtifact('Pantallas principales del flujo de compra.');
    setExternalUrl('https://ejemplo.test/mockups');
    fixture.detectChanges();

    expect(query('design-mockups-content')?.textContent).toContain('Pantallas principales del flujo de compra.');
    const link = query<HTMLAnchorElement>('design-external-link');
    expect(link).not.toBeNull();
    expect(link?.tagName.toLowerCase()).toBe('a');
    expect(link?.getAttribute('href')).toBe('https://ejemplo.test/mockups');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect((link?.textContent ?? '').trim().length).toBeGreaterThan(0);
    expect(query('design-external-empty')).toBeNull();
  });

  it('acepta un enlace externo http válido', () => {
    setUiMockupsArtifact('Mockups');
    setExternalUrl('http://ejemplo.test/mockups');
    fixture.detectChanges();

    const link = query<HTMLAnchorElement>('design-external-link');
    expect(link?.getAttribute('href')).toBe('http://ejemplo.test/mockups');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('no renderiza enlace externo con externalUrl vacío o no permitido', () => {
    setUiMockupsArtifact('Pantallas principales');
    for (const url of ['', 'javascript:alert(1)', 'data:text/html,hola', 'texto inválido', 'ftp://ejemplo.test/x']) {
      setExternalUrl(url);
      fixture.detectChanges();
      expect(query('design-external-link')).toBeNull();
      expect(query('design-external-empty')?.textContent).toContain('Sin enlace externo configurado');
      expect(query('design-mockups-content')?.textContent).toContain('Pantallas principales');
    }
  });

  it('muestra «No aplica» según applicability sin modificar la configuración persistida', () => {
    setDatabaseArtifact('# Esquema');
    setUiMockupsArtifact('Pantallas principales');
    fixture.detectChanges();
    const persisted = JSON.stringify(stub.configuration());

    stub.applicability.set({ database: 'not-applicable', uiMockups: 'applies' });
    fixture.detectChanges();
    const databaseLabel = query('design-not-applicable-database');
    expect(databaseLabel).not.toBeNull();
    expect(databaseLabel?.textContent).toContain('No aplica');
    expect(databaseLabel?.getAttribute('role')).toBe('status');
    expect(query('design-empty-database')).toBeNull();
    expect(query('design-mockups-content')?.textContent).toContain('Pantallas principales');

    stub.applicability.set({ database: 'applies', uiMockups: 'not-applicable' });
    fixture.detectChanges();
    expect(query('design-not-applicable-uiMockups')?.textContent).toContain('No aplica');
    expect(query('design-database-content')?.textContent).toContain('# Esquema');
    expect(JSON.stringify(stub.configuration())).toBe(persisted);
  });

  it('muestra un error no intrusivo con reintento y conserva la otra sección', () => {
    setUiMockupsArtifact('Pantallas principales');
    stub.error.set({
      type: '/problems/internal-error',
      title: 'Error interno',
      status: 500,
      detail: 'No se pudo leer el artefacto.',
      instance: '/api/pre-construction/artifacts',
    });
    fixture.detectChanges();

    const alert = query('design-error');
    expect(alert).not.toBeNull();
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toContain('No se pudo leer el artefacto.');
    expect(query('design-section-error-database')).not.toBeNull();
    expect(query('design-mockups-content')?.textContent).toContain('Pantallas principales');

    (query<HTMLButtonElement>('design-retry') as HTMLButtonElement).click();
    expect(stub.load).toHaveBeenCalledWith('261217-demo');
  });

  it('marca como aprobado un recordatorio drafted y muestra el estado textual «Aprobado»', async () => {
    setDatabaseArtifact('# Esquema');
    setStatus('database', 'drafted');
    fixture.detectChanges();

    const button = query<HTMLButtonElement>('design-approve-database') as HTMLButtonElement;
    expect(button).not.toBeNull();
    expect(button.textContent).toContain('Marcar como aprobado');
    expect(query('design-status-database')).toBeNull();
    button.click();
    await settle();

    expect(stub.approveReminder).toHaveBeenCalledWith('database' as ReminderKey);

    setStatus('database', 'approved');
    fixture.detectChanges();
    expect(query('design-status-database')?.textContent).toContain('Aprobado');
    expect(query('design-approve-database')).toBeNull();
  });

  it('ofrece la acción de aprobar en Mockups cuando está drafted y la deshabilita mientras dura', async () => {
    setUiMockupsArtifact('Mockups');
    setStatus('uiMockups', 'drafted');
    let resolveApprove!: () => void;
    stub.approveReminder.and.returnValue(
      new Promise<void>((resolve) => {
        resolveApprove = resolve;
      }),
    );
    fixture.detectChanges();

    const button = query<HTMLButtonElement>('design-approve-uiMockups') as HTMLButtonElement;
    expect(button).not.toBeNull();
    expect(button.disabled).toBeFalse();
    button.click();
    fixture.detectChanges();
    expect(stub.approveReminder).toHaveBeenCalledWith('uiMockups' as ReminderKey);
    expect((query<HTMLButtonElement>('design-approve-uiMockups') as HTMLButtonElement).disabled).toBeTrue();

    resolveApprove();
    await settle();
    expect((query<HTMLButtonElement>('design-approve-uiMockups') as HTMLButtonElement).disabled).toBeFalse();
  });

  it('ante un 409 muestra error no intrusivo y conserva el estado mostrado', async () => {
    setDatabaseArtifact('# Esquema');
    setStatus('database', 'drafted');
    stub.approveReminder.and.callFake(async () => {
      stub.error.set({
        type: '/problems/conflict',
        title: 'Conflicto',
        status: 409,
        detail: 'El recordatorio no está en estado drafted o approved.',
        instance: '/api/pre-construction/reminders/database/approve',
      });
    });
    fixture.detectChanges();

    (query<HTMLButtonElement>('design-approve-database') as HTMLButtonElement).click();
    await settle();

    const alert = query('design-error');
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toContain('El recordatorio no está en estado drafted o approved.');
    expect(stub.configuration().database.status).toBe('drafted');
    expect(query('design-approve-database')).not.toBeNull();
    expect(query('design-status-database')).toBeNull();
  });

  it('reacciona al cambio de intent y a eventos del servicio sin modificar la configuración persistida', () => {
    setDatabaseArtifact('# Esquema del intent 261217-demo');
    fixture.detectChanges();
    expect(query('design-database-content')?.textContent).toContain('261217-demo');
    const persisted = JSON.stringify(stub.configuration());

    stub.intent.set('261217-otro');
    setDatabaseArtifact('# Esquema del intent 261217-otro');
    fixture.detectChanges();

    expect(query('design-database-content')?.textContent).toContain('261217-otro');
    expect(query('design-database-content')?.textContent).not.toContain('261217-demo');
    expect(stub.approveReminder).not.toHaveBeenCalled();
    expect(JSON.stringify(stub.configuration())).toBe(persisted);
  });

  it('aísla el fallo de render de un bloque sin romper la sección de Mockups', async () => {
    failMermaid = true;
    setDatabaseArtifact(['```mermaid', 'erDiagram', '  ESTO NO ES VALIDO', '```'].join('\n'));
    setUiMockupsArtifact('Pantallas principales');
    fixture.detectChanges();
    await settle();

    expect(query('design-error')).toBeNull();
    expect(query('mermaid-svg')).toBeNull();
    expect(query('mermaid-fallback')?.textContent).toContain('ESTO NO ES VALIDO');
    expect(query('design-mockups-content')?.textContent).toContain('Pantallas principales');
  });

  it('declara la ruta perezosa /design que carga DesignViewComponent', async () => {
    const route = routes.find((candidate) => candidate.path === 'design');
    expect(route).toBeDefined();
    expect(typeof route?.loadComponent).toBe('function');
    const loaded = await (route?.loadComponent as () => Promise<unknown>)();
    expect(loaded).toBe(DesignViewComponent);
  });
});
