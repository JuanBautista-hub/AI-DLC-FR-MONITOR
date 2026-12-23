import '@angular/compiler';

import assert from 'node:assert/strict';

import { Injector, runInInjectionContext, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { After, Before, Given, Then, When } from '@cucumber/cucumber';

import { DesignViewComponent } from '../../src/app/pre-construction/design-view/design-view.component';
import {
  defaultConfiguration,
  defaultDesignArtifacts,
  type Applicability,
  type DesignArtifact,
  type Problem,
  type Prompts,
  type ReminderConfiguration,
  type ReminderKey,
  type ReminderStatus,
} from '../../src/app/pre-construction/models/pre-construction.models';
import { MermaidRendererComponent } from '../../src/app/pre-construction/mermaid-renderer/mermaid-renderer.component';
import { PreConstructionRemindersService } from '../../src/app/pre-construction/services/pre-construction-reminders.service';

interface MermaidBlockShape {
  readonly index: number;
  readonly source: string;
}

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
  readonly approveCalls: ReminderKey[] = [];
  readonly loadCalls: string[] = [];
  approveBehavior: ((key: ReminderKey) => Promise<void>) | null = null;

  async approveReminder(key: ReminderKey): Promise<void> {
    this.approveCalls.push(key);
    if (this.approveBehavior) {
      await this.approveBehavior(key);
      return;
    }
    const current = this.configuration();
    if (key === 'database') {
      this.configuration.set({ ...current, database: { ...current.database, status: 'approved' } });
    } else {
      this.configuration.set({ ...current, uiMockups: { ...current.uiMockups, status: 'approved' } });
    }
    this.error.set(null);
  }

  load(slug: string): void {
    this.loadCalls.push(slug);
  }

  retry(): void {
    this.load(this.intent());
  }

  async copyPrompt(_key: ReminderKey): Promise<void> {
    // Sin efecto en los escenarios de la vista.
  }

  async continueToConstruction(): Promise<void> {
    // Sin efecto en los escenarios de la vista.
  }

  async disableReminder(_key: ReminderKey): Promise<void> {
    // Sin efecto en los escenarios de la vista.
  }
}

interface DesignState {
  readonly stub: RemindersStub;
  readonly view: DesignViewComponent;
  renderer: MermaidRendererComponent | null;
  source: string;
  persistedSnapshot: string;
}

let state: DesignState | undefined;
let mermaidFail = false;
let mermaidSvg = '<svg data-diagram="erDiagram"></svg>';
let mermaidCalls: { id: string; source: string }[] = [];
let previousMermaid: PropertyDescriptor | undefined;
let previousDomParser: PropertyDescriptor | undefined;
let previousXmlSerializer: PropertyDescriptor | undefined;

/** Narrow test double for the one benign Mermaid SVG used by this Node-only BDD path. */
class BenignSvgDomParser {
  parseFromString(markup: string): Document {
    if (markup !== '<svg data-diagram="erDiagram"></svg>') {
      throw new Error('El doble BDD solo admite el SVG benigno de este escenario');
    }
    const attributes = [{ name: 'data-diagram', value: 'erDiagram' }];
    const root = {
      localName: 'svg',
      namespaceURI: 'http://www.w3.org/2000/svg',
      attributes,
      setAttribute: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      removeAttribute: () => {},
      remove: () => {},
    };
    return { documentElement: root, querySelector: () => null } as unknown as Document;
  }
}

class BenignSvgXmlSerializer {
  serializeToString(): string {
    return '<svg xmlns="http://www.w3.org/2000/svg" data-diagram="erDiagram"></svg>';
  }
}

function requireState(): DesignState {
  assert.ok(state, 'No hay una vista de Diseño preparada en el escenario');
  return state;
}

function installMermaidStub(): void {
  Object.defineProperty(globalThis, 'mermaid', {
    configurable: true,
    writable: true,
    value: {
      initialize: () => {},
      render: async (id: string, text: string) => {
        mermaidCalls.push({ id, source: text });
        if (mermaidFail) throw new Error('Sintaxis Mermaid inválida');
        return { svg: mermaidSvg };
      },
    },
  });
}

function mermaidBlock(source: string): string {
  return '```mermaid\n' + source + '\n```';
}

function createRenderer(): MermaidRendererComponent {
  const injector = Injector.create({
    providers: [
      {
        provide: DomSanitizer,
        useValue: { bypassSecurityTrustHtml: (value: string) => value },
      },
    ],
  });
  return runInInjectionContext(injector, () => new MermaidRendererComponent());
}

function sectionKey(sectionName: string): ReminderKey {
  if (sectionName === 'Base de datos') return 'database';
  if (sectionName === 'Mockups') return 'uiMockups';
  assert.fail(`Sección desconocida: ${sectionName}`);
}

function sectionState(sectionName: string): string {
  const view = requireState().view;
  return sectionKey(sectionName) === 'database' ? view.databaseSection() : view.uiMockupsSection();
}

function sectionContent(sectionName: string): string {
  const view = requireState().view;
  return sectionKey(sectionName) === 'database' ? view.databaseContent() : view.uiMockupsContent();
}

function applyArtifact(fileName: string, content: string): void {
  const stub = requireState().stub;
  if (fileName === 'database-schema.md') {
    stub.databaseArtifact.set({ ...stub.databaseArtifact(), exists: true, content });
    stub.applicability.set({ ...stub.applicability(), database: 'applies' });
    return;
  }
  if (fileName === 'ui-mockups.md') {
    stub.uiMockupsArtifact.set({ ...stub.uiMockupsArtifact(), exists: true, content });
    stub.applicability.set({ ...stub.applicability(), uiMockups: 'applies' });
    return;
  }
  assert.fail(`Artefacto desconocido: ${fileName}`);
}

function setStatus(key: ReminderKey, status: ReminderStatus): void {
  const stub = requireState().stub;
  const current = stub.configuration();
  if (key === 'database') {
    stub.configuration.set({ ...current, database: { ...current.database, status } });
  } else {
    stub.configuration.set({ ...current, uiMockups: { ...current.uiMockups, status } });
  }
}

function statusOf(key: ReminderKey): ReminderStatus {
  const configuration = requireState().stub.configuration();
  return configuration[key].status;
}

function setExternalUrl(value: string): void {
  const stub = requireState().stub;
  const current = stub.configuration();
  stub.configuration.set({ ...current, uiMockups: { ...current.uiMockups, externalUrl: value } });
}

async function renderDatabaseBlocks(): Promise<void> {
  const current = requireState();
  const blocks = current.view.databaseBlocks() as MermaidBlockShape[];
  assert.ok(blocks.length > 0, 'La vista no extrajo bloques mermaid del artefacto');
  current.source = blocks[0].source;
  const renderer = createRenderer();
  await renderer.renderSource(blocks[0].source);
  current.renderer = renderer;
}

Before({ tags: '@design-view' }, function () {
  state = undefined;
  mermaidFail = false;
  mermaidSvg = '<svg data-diagram="erDiagram"></svg>';
  mermaidCalls = [];
  previousMermaid = Object.getOwnPropertyDescriptor(globalThis, 'mermaid');
  previousDomParser = Object.getOwnPropertyDescriptor(globalThis, 'DOMParser');
  previousXmlSerializer = Object.getOwnPropertyDescriptor(globalThis, 'XMLSerializer');
  Object.defineProperty(globalThis, 'DOMParser', { configurable: true, value: BenignSvgDomParser });
  Object.defineProperty(globalThis, 'XMLSerializer', { configurable: true, value: BenignSvgXmlSerializer });
  installMermaidStub();
});

After({ tags: '@design-view' }, function () {
  state = undefined;
  if (previousMermaid) Object.defineProperty(globalThis, 'mermaid', previousMermaid);
  else delete (globalThis as { mermaid?: unknown }).mermaid;
  if (previousDomParser) Object.defineProperty(globalThis, 'DOMParser', previousDomParser);
  else delete (globalThis as { DOMParser?: unknown }).DOMParser;
  if (previousXmlSerializer) Object.defineProperty(globalThis, 'XMLSerializer', previousXmlSerializer);
  else delete (globalThis as { XMLSerializer?: unknown }).XMLSerializer;
});

Given('la vista de Diseño con el servicio de recordatorios configurado', function () {
  const stub = new RemindersStub();
  const injector = Injector.create({
    providers: [{ provide: PreConstructionRemindersService, useValue: stub }],
  });
  const view = runInInjectionContext(injector, () => new DesignViewComponent());
  state = { stub, view, renderer: null, source: '', persistedSnapshot: '' };
});

Given('el artefacto {string} con un bloque mermaid {string} válido', function (fileName: string, kind: string) {
  assert.equal(kind, 'erDiagram');
  applyArtifact(fileName, mermaidBlock('erDiagram\n  CLIENTE ||--o{ PEDIDO : tiene'));
});

Given('el artefacto {string} con un bloque mermaid {string} inválido', function (fileName: string, kind: string) {
  assert.equal(kind, 'erDiagram');
  applyArtifact(fileName, mermaidBlock('erDiagram\n  ESTO NO ES UN DIAGRAMA VALIDO'));
});

Given('el artefacto {string} con un bloque mermaid {string}', function (fileName: string, kind: string) {
  assert.equal(kind, 'graph TD');
  applyArtifact(fileName, mermaidBlock('graph TD\n  A --> B'));
});

Given('el vendor Mermaid renderiza un SVG', function () {
  mermaidFail = false;
});

Given('el vendor Mermaid falla al renderizar', function () {
  mermaidFail = true;
});

When('la vista renderiza la sección de base de datos', async function () {
  await renderDatabaseBlocks();
});

When('la vista extrae y renderiza los bloques mermaid', async function () {
  await renderDatabaseBlocks();
});

When('pulso {string} en {string}', async function (action: string, key: string) {
  assert.equal(action, 'Marcar como aprobado');
  await requireState().view.approve(key as ReminderKey);
});

When('la vista calcula la sección de mockups', function () {
  requireState().view.uiMockupsSection();
});

When('la vista calcula las secciones', function () {
  const view = requireState().view;
  view.databaseSection();
  view.uiMockupsSection();
});

When('el servicio cambia al intent {string} con otro contenido de base de datos', function (intent: string) {
  const stub = requireState().stub;
  stub.intent.set(intent);
  applyArtifact('database-schema.md', mermaidBlock(`erDiagram\n  ${intent} ||--o{ PEDIDO : tiene`));
});

Then('el renderer queda en estado {string}', function (expected: string) {
  const renderer = requireState().renderer;
  assert.ok(renderer, 'No se renderizó ningún bloque mermaid');
  assert.equal(renderer.renderState(), expected);
});

Then('el SVG contiene {string}', function (expected: string) {
  const renderer = requireState().renderer;
  assert.ok(renderer, 'No se renderizó ningún bloque mermaid');
  assert.ok((renderer.svg() ?? '').includes(expected));
});

Then('el renderer permite acercar, alejar y restablecer con límites', function () {
  const renderer = requireState().renderer;
  assert.ok(renderer, 'No se renderizó ningún bloque mermaid');
  for (let i = 0; i < 20; i += 1) renderer.zoomIn();
  assert.equal(renderer.zoom(), 3);
  assert.equal(renderer.zoomPercent(), 300);
  for (let i = 0; i < 20; i += 1) renderer.zoomOut();
  assert.equal(renderer.zoom(), 0.5);
  assert.equal(renderer.zoomPercent(), 50);
  renderer.zoomIn();
  renderer.panBy(40, -30);
  renderer.resetView();
  assert.equal(renderer.zoom(), 1);
  assert.equal(renderer.panX(), 0);
  assert.equal(renderer.panY(), 0);
  assert.equal(renderer.zoomPercent(), 100);
});

Then('el renderer permite desplazar el diagrama con teclado', function () {
  const renderer = requireState().renderer;
  assert.ok(renderer, 'No se renderizó ningún bloque mermaid');
  renderer.resetView();
  assert.equal(renderer.handleKey('ArrowRight'), true);
  assert.equal(renderer.panX(), 20);
  assert.equal(renderer.handleKey('ArrowDown'), true);
  assert.equal(renderer.panY(), 20);
  assert.equal(renderer.handleKey('ArrowLeft'), true);
  assert.equal(renderer.panX(), 0);
});

Then('el renderer muestra el código fuente original', function () {
  const current = requireState();
  assert.ok(current.renderer, 'No se renderizó ningún bloque mermaid');
  assert.equal(current.renderer.renderState(), 'fallback');
  assert.equal(current.renderer.svg(), null);
  assert.ok(current.source.length > 0);
  assert.ok(current.view.databaseBlocks().some((block) => block.source === current.source));
});

Then('la sección {string} sigue disponible', function (sectionName: string) {
  assert.equal(sectionState(sectionName), 'ready');
  assert.equal(requireState().view.error(), null);
});

Then('la sección {string} muestra el contenido {string}', function (sectionName: string, expected: string) {
  assert.equal(sectionState(sectionName), 'ready');
  assert.ok(sectionContent(sectionName).includes(expected));
});

Then('el enlace externo apunta a {string}', function (expected: string) {
  assert.equal(requireState().view.externalLink(), expected);
});

Then('el enlace externo se abre en {string} con rel {string}', function (target: string, rel: string) {
  const view = requireState().view;
  assert.equal(view.externalLinkTarget, target);
  assert.equal(view.externalLinkRel, rel);
});

Then('no hay enlace externo', function () {
  assert.equal(requireState().view.externalLink(), null);
});

Then('el contenido de mockups sigue visible', function () {
  assert.equal(requireState().view.uiMockupsSection(), 'ready');
  assert.ok(requireState().view.uiMockupsContent().includes('Pantallas principales'));
});

Then('no hay enlace externo configurado', function () {
  assert.equal(requireState().stub.configuration().uiMockups.externalUrl, '');
  assert.equal(requireState().view.externalLink(), null);
});

Then('la sección {string} está {string}', function (sectionName: string, expected: string) {
  assert.equal(sectionState(sectionName), expected);
});

Given(
  'el artefacto {string} con contenido y aplicabilidad {string} para {string}',
  function (fileName: string, applicability: string, key: string) {
    const stub = requireState().stub;
    assert.ok(applicability === 'applies' || applicability === 'not-applicable');
    applyArtifact(fileName, fileName === 'ui-mockups.md' ? 'Pantallas principales' : '# Esquema');
    if (key === 'database') {
      stub.applicability.set({ ...stub.applicability(), database: applicability });
    } else {
      assert.equal(key, 'uiMockups');
      stub.applicability.set({ ...stub.applicability(), uiMockups: applicability });
    }
  },
);

Then('la etiqueta {string} está disponible para {string}', function (label: string, key: string) {
  const view = requireState().view;
  assert.equal(label, 'No aplica');
  assert.equal(view.notApplicableLabel, label);
  const actual = key === 'database' ? view.databaseSection() : view.uiMockupsSection();
  assert.equal(actual, 'not-applicable');
});

Given('el servicio sin artefactos de diseño', function () {
  const stub = requireState().stub;
  const defaults = defaultDesignArtifacts('261217-demo');
  stub.databaseArtifact.set(defaults.database);
  stub.uiMockupsArtifact.set(defaults.uiMockups);
  stub.applicability.set({ database: 'applies', uiMockups: 'applies' });
  stub.configuration.set(defaultConfiguration());
});

Given('la configuración con externalUrl {string}', function (url: string) {
  setExternalUrl(url);
});

Given('el artefacto {string} con contenido {string}', function (fileName: string, content: string) {
  applyArtifact(fileName, content);
});

Given('el artefacto {string} con contenido y status {string}', function (fileName: string, status: string) {
  applyArtifact(fileName, fileName === 'ui-mockups.md' ? 'Pantallas principales' : '# Esquema de base de datos');
  const key: ReminderKey = fileName === 'database-schema.md' ? 'database' : 'uiMockups';
  assert.ok(['pending', 'drafted', 'approved', 'skipped'].includes(status));
  setStatus(key, status as ReminderStatus);
});

Given('el artefacto {string} con contenido para el intent {string}', function (fileName: string, intent: string) {
  assert.equal(fileName, 'database-schema.md');
  const stateValue = requireState();
  stateValue.stub.intent.set(intent);
  applyArtifact(fileName, mermaidBlock(`erDiagram\n  ${intent} ||--o{ PEDIDO : tiene`));
  stateValue.persistedSnapshot = JSON.stringify(stateValue.stub.configuration());
});

Given('approveReminder falla con un problema RFC 9457 {string}', function (status: string) {
  const stub = requireState().stub;
  const code = Number(status);
  assert.equal(code, 409);
  stub.approveBehavior = async () => {
    stub.error.set({
      type: '/problems/conflict',
      title: 'Conflicto',
      status: code,
      detail: 'El recordatorio no está en estado drafted o approved.',
      instance: '/api/pre-construction/reminders/database/approve',
    });
  };
});

Then('se llamó a approveReminder con {string}', function (key: string) {
  assert.ok(requireState().stub.approveCalls.includes(key as ReminderKey));
});

Then('el recordatorio {string} queda en estado {string}', function (key: string, expected: string) {
  assert.equal(statusOf(key as ReminderKey), expected);
});

Then('la vista expone el error no intrusivo con status {int}', function (status: number) {
  const problem = requireState().view.error();
  assert.ok(problem, 'La vista no expone el error del servicio');
  assert.equal(problem.status, status);
  assert.ok(problem.detail.length > 0);
});

Then('el recordatorio {string} conserva estado {string}', function (key: string, expected: string) {
  assert.equal(statusOf(key as ReminderKey), expected);
});

Then('la sección {string} muestra los bloques del intent {string}', function (sectionName: string, intent: string) {
  assert.equal(sectionName, 'Base de datos');
  assert.equal(sectionState(sectionName), 'ready');
  assert.ok(
    requireState()
      .view.databaseBlocks()
      .some((block) => block.source.includes(intent)),
  );
});

Then('no se llamó a approveReminder', function () {
  assert.equal(requireState().stub.approveCalls.length, 0);
});

Then('la configuración persistida conserva su estado', function () {
  const current = requireState();
  assert.equal(JSON.stringify(current.stub.configuration()), current.persistedSnapshot);
});

Then(
  'la sección {string} sigue {string} con fallback de código fuente',
  function (sectionName: string, expected: string) {
    const current = requireState();
    assert.equal(sectionState(sectionName), expected);
    assert.ok(current.renderer, 'No se renderizó ningún bloque mermaid');
    assert.equal(current.renderer.renderState(), 'fallback');
    assert.ok(current.source.length > 0);
  },
);

Then(
  'la sección {string} está {string} y muestra {string}',
  function (sectionName: string, expected: string, expectedText: string) {
    assert.equal(sectionState(sectionName), expected);
    assert.ok(sectionContent(sectionName).includes(expectedText));
  },
);
