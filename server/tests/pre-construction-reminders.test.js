'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { config } = require('../../dist/server/infra/config');
const reminders = require('../../dist/server/services/pre-construction-reminders');

const DATABASE_PROMPT =
  '(Opcional) Antes de escribir código o migraciones en Construction, genera el diseño lógico de la base de datos en ' +
  'database-schema.md con un diagrama mermaid erDiagram y el diccionario de datos (tablas, columnas, PK/FK y relaciones).';

const HTML_PROTOTYPE_PROMPT =
  '(Opcional) Antes de pasar al código definitivo, genera un prototipo navegable (HTML/CSS) con las pantallas ' +
  'principales y sus estados.';

function mockupsPrompt(tool) {
  return (
    '(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ' +
    `ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en ${tool}.`
  );
}

function artifacts({ database = false, uiMockups = false } = {}) {
  return {
    intent: 'intent-a',
    database: {
      path: 'inception/pre-construction/database-schema.md',
      kind: 'database-schema',
      exists: database,
      content: database ? '# Esquema' : null,
    },
    uiMockups: {
      path: 'inception/pre-construction/ui-mockups.md',
      kind: 'ui-mockups',
      exists: uiMockups,
      content: uiMockups ? '# Mockups' : null,
    },
  };
}

function memoryStore(initial = {}) {
  const data = JSON.parse(JSON.stringify(initial));
  const writes = [];
  return {
    data,
    writes,
    getJSON(key, fallback) {
      return Object.prototype.hasOwnProperty.call(data, key) ? JSON.parse(JSON.stringify(data[key])) : fallback;
    },
    setJSON(key, value) {
      data[key] = JSON.parse(JSON.stringify(value));
      writes.push(key);
    },
  };
}

function fakeDesign(byIntent = {}) {
  return {
    listDesignArtifacts(intent) {
      return Object.prototype.hasOwnProperty.call(byIntent, intent) ? byIntent[intent] : null;
    },
  };
}

function serviceWith({ stored, design } = {}) {
  const store = memoryStore(stored ? { [config.preConstructionRemindersKey]: stored } : {});
  const events = [];
  const service = reminders.createPreConstructionReminders({
    store,
    design: fakeDesign(design || { 'intent-a': artifacts() }),
  });
  service.subscribe((change) => events.push(change));
  return { service, store, events };
}

test('define la clave de persistencia y la carpeta canónica de artefactos', () => {
  assert.equal(config.preConstructionRemindersKey, 'preconstruction.reminders');
  assert.equal(config.preConstructionArtifactsDir, 'inception/pre-construction');
});

test('BR1.1: normaliza una configuración ausente con los valores por defecto', () => {
  const normalized = reminders.normalizeConfiguration(null);
  assert.deepEqual(normalized, {
    scope: 'project',
    database: {
      enabled: true,
      mode: 'optional',
      artifact: 'database-schema.md',
      format: 'mermaid-er',
      status: 'pending',
    },
    uiMockups: {
      enabled: true,
      mode: 'optional',
      tool: 'penpot',
      artifact: 'ui-mockups.md',
      externalUrl: '',
      status: 'pending',
    },
  });
});

test('BR1.1: fusiona campo a campo los valores inválidos y conserva los válidos', () => {
  const normalized = reminders.normalizeConfiguration({
    scope: 'intent',
    database: {
      enabled: false,
      mode: 'required',
      artifact: 'otro.md',
      format: 'plantuml',
      status: 'approved',
    },
    uiMockups: {
      enabled: 'sí',
      mode: 'optional',
      tool: 'excalidraw',
      artifact: 'mockups.md',
      externalUrl: 'javascript:alert(1)',
      status: 'desconocido',
    },
  });
  assert.equal(normalized.scope, 'project');
  assert.deepEqual(normalized.database, {
    enabled: false,
    mode: 'optional',
    artifact: 'database-schema.md',
    format: 'mermaid-er',
    status: 'approved',
  });
  assert.deepEqual(normalized.uiMockups, {
    enabled: true,
    mode: 'optional',
    tool: 'excalidraw',
    artifact: 'ui-mockups.md',
    externalUrl: '',
    status: 'pending',
  });
});

test('BR1.1: conserva una URL http/https válida y descarta esquemas no permitidos', () => {
  assert.equal(
    reminders.normalizeConfiguration({ uiMockups: { externalUrl: 'https://figma.com/file/abc' } }).uiMockups
      .externalUrl,
    'https://figma.com/file/abc',
  );
  assert.equal(
    reminders.normalizeConfiguration({ uiMockups: { externalUrl: 'ftp://ejemplo.test/archivo' } }).uiMockups
      .externalUrl,
    '',
  );
});

test('BR1.2 y BR1.3: valida cada campo de database y uiMockups en una actualización', () => {
  const invalidCases = [
    { database: { enabled: 'true' } },
    { database: { mode: 'required' } },
    { database: { artifact: 'otro.md' } },
    { database: { format: 'json' } },
    { database: { status: 'pending' } },
    { uiMockups: { enabled: 1 } },
    { uiMockups: { mode: 'required' } },
    { uiMockups: { tool: 'sketch' } },
    { uiMockups: { artifact: 'ui-mockups.txt' } },
    { uiMockups: { externalUrl: 'javascript:alert(1)' } },
    { uiMockups: { status: 'approved' } },
    { scope: 'project' },
    { intent: 'intent-a' },
    { database: { extra: true } },
  ];
  for (const candidate of invalidCases) {
    const result = reminders.validateConfigurationUpdate(candidate);
    assert.equal(result.ok, false, `Debió rechazar ${JSON.stringify(candidate)}`);
    assert.ok(result.errors.length > 0);
  }
});

test('BR1.2 y BR1.3: acepta una actualización parcial válida y devuelve solo los campos presentes', () => {
  const result = reminders.validateConfigurationUpdate({
    database: { enabled: false },
    uiMockups: { tool: 'html-prototype', externalUrl: '' },
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.update, {
    database: { enabled: false },
    uiMockups: { tool: 'html-prototype', externalUrl: '' },
  });
  for (const tool of ['penpot', 'figma', 'html-prototype', 'excalidraw']) {
    assert.equal(reminders.validateConfigurationUpdate({ uiMockups: { tool } }).ok, true);
  }
  assert.equal(reminders.validateConfigurationUpdate({}).ok, true);
});

test('BR1.5: une la actualización parcial sobre la configuración actual sin tocar status', () => {
  const current = reminders.normalizeConfiguration({
    database: { enabled: true, status: 'approved' },
    uiMockups: { enabled: true, tool: 'figma', status: 'drafted' },
  });
  const merged = reminders.applyConfigurationUpdate(current, {
    database: { enabled: false },
    uiMockups: { tool: 'penpot', externalUrl: 'https://penpot.app/proyecto' },
  });
  assert.equal(merged.database.enabled, false);
  assert.equal(merged.database.status, 'approved');
  assert.equal(merged.uiMockups.enabled, true);
  assert.equal(merged.uiMockups.tool, 'penpot');
  assert.equal(merged.uiMockups.externalUrl, 'https://penpot.app/proyecto');
  assert.equal(merged.uiMockups.status, 'drafted');
});

test('BR1.3: rechaza externalUrl que no sea vacío ni URL http/https válida', () => {
  assert.equal(reminders.validateConfigurationUpdate({ uiMockups: { externalUrl: 'no-es-url' } }).ok, false);
  assert.equal(reminders.validateConfigurationUpdate({ uiMockups: { externalUrl: 'http://ejemplo.test' } }).ok, true);
  assert.equal(
    reminders.validateConfigurationUpdate({ uiMockups: { externalUrl: 'https://ejemplo.test/ruta?x=1' } }).ok,
    true,
  );
});

test('BR1.4: persiste solo bajo preconstruction.reminders sin otras claves', () => {
  const { service, store } = serviceWith();
  service.updateConfiguration({ database: { enabled: false } }, 'intent-a');
  assert.deepEqual(store.writes, ['preconstruction.reminders']);
  assert.equal(store.data['preconstruction.reminders'].database.enabled, false);
  assert.deepEqual(Object.keys(store.data), ['preconstruction.reminders']);
});

test('BR1.2 y BR1.5: una actualización inválida devuelve error 400 y no altera el almacén', () => {
  const { service, store } = serviceWith();
  assert.throws(
    () => service.updateConfiguration({ database: { status: 'approved' } }, 'intent-a'),
    (error) => error.status === 400,
  );
  assert.throws(
    () => service.updateConfiguration({ uiMockups: { tool: 'inventada' } }, 'intent-a'),
    (error) => error.status === 400,
  );
  assert.equal(store.writes.length, 0);
});

test('BR3.1: genera el prompt exacto de database y de uiMockups según la herramienta', () => {
  const prompts = reminders.buildPrompts(reminders.defaultConfiguration());
  assert.equal(prompts.database, DATABASE_PROMPT);
  assert.equal(prompts.uiMockups, mockupsPrompt('penpot'));

  for (const tool of ['penpot', 'figma']) {
    const configByTool = reminders.defaultConfiguration();
    configByTool.uiMockups.tool = tool;
    assert.equal(reminders.buildPrompts(configByTool).uiMockups, mockupsPrompt(tool));
  }

  const prototype = reminders.defaultConfiguration();
  prototype.uiMockups.tool = 'html-prototype';
  assert.equal(reminders.buildPrompts(prototype).uiMockups, HTML_PROTOTYPE_PROMPT);

  const excalidraw = reminders.defaultConfiguration();
  excalidraw.uiMockups.tool = 'excalidraw';
  assert.equal(reminders.buildPrompts(excalidraw).uiMockups, mockupsPrompt('Excalidraw'));
});

test('BR2.1 y BR2.2: pending pasa a drafted con el artefacto y drafted vuelve a pending al desaparecer', () => {
  const current = reminders.defaultConfiguration();
  const withArtifact = reminders.applyArtifactTransitions(current, artifacts({ database: true }));
  assert.equal(withArtifact.changed, true);
  assert.equal(withArtifact.configuration.database.status, 'drafted');
  assert.equal(current.database.status, 'pending');

  const withoutArtifact = reminders.applyArtifactTransitions(
    withArtifact.configuration,
    artifacts({ database: false }),
  );
  assert.equal(withoutArtifact.changed, true);
  assert.equal(withoutArtifact.configuration.database.status, 'pending');
});

test('BR2.1 y BR2.2: no modifica approved, skipped ni enabled false al cambiar los artefactos', () => {
  const approved = reminders.defaultConfiguration();
  approved.database.status = 'approved';
  const approvedGone = reminders.applyArtifactTransitions(approved, artifacts({ database: false }));
  assert.equal(approvedGone.changed, false);
  assert.equal(approvedGone.configuration.database.status, 'approved');

  const skipped = reminders.defaultConfiguration();
  skipped.uiMockups.status = 'skipped';
  const skippedWithArtifact = reminders.applyArtifactTransitions(skipped, artifacts({ uiMockups: true }));
  assert.equal(skippedWithArtifact.configuration.uiMockups.status, 'skipped');

  const disabled = reminders.defaultConfiguration();
  disabled.database.enabled = false;
  const disabledWithArtifact = reminders.applyArtifactTransitions(disabled, artifacts({ database: true }));
  assert.equal(disabledWithArtifact.changed, false);
  assert.equal(disabledWithArtifact.configuration.database.status, 'pending');
  assert.equal(disabledWithArtifact.configuration.database.enabled, false);
});

test('BR2.6: aplicabilidad no aplica con enabled false, skipped o approved sin artefacto; pending sin artefacto sí aplica', () => {
  const base = reminders.defaultConfiguration();
  assert.deepEqual(reminders.computeApplicability(base, 'intent-a', artifacts()), {
    intent: 'intent-a',
    database: 'applies',
    uiMockups: 'applies',
  });

  const disabled = reminders.defaultConfiguration();
  disabled.database.enabled = false;
  disabled.uiMockups.status = 'skipped';
  assert.deepEqual(reminders.computeApplicability(disabled, 'intent-a', artifacts()), {
    intent: 'intent-a',
    database: 'not-applicable',
    uiMockups: 'not-applicable',
  });

  const approved = reminders.defaultConfiguration();
  approved.database.status = 'approved';
  approved.uiMockups.status = 'approved';
  const missingBoth = reminders.computeApplicability(approved, 'intent-a', artifacts());
  assert.equal(missingBoth.database, 'not-applicable');
  assert.equal(missingBoth.uiMockups, 'not-applicable');
  const withDb = reminders.computeApplicability(approved, 'intent-a', artifacts({ database: true }));
  assert.equal(withDb.database, 'applies');
  assert.equal(withDb.uiMockups, 'not-applicable');
});

test('BR2.7: el banner solo es visible con un recordatorio aplicable, habilitado y pending', () => {
  const base = reminders.defaultConfiguration();
  const applicability = reminders.computeApplicability(base, 'intent-a', artifacts());
  assert.equal(reminders.isBannerVisible(base, applicability), true);

  const skipped = reminders.defaultConfiguration();
  skipped.database.status = 'skipped';
  skipped.uiMockups.status = 'approved';
  assert.equal(
    reminders.isBannerVisible(skipped, reminders.computeApplicability(skipped, 'intent-a', artifacts())),
    false,
  );

  const disabled = reminders.defaultConfiguration();
  disabled.database.enabled = false;
  disabled.uiMockups.enabled = false;
  assert.equal(
    reminders.isBannerVisible(disabled, reminders.computeApplicability(disabled, 'intent-a', artifacts())),
    false,
  );
});

test('BR2.3: continuar a Construction marca skipped los aplicables pending o drafted', () => {
  const config = reminders.defaultConfiguration();
  config.uiMockups.status = 'drafted';
  const applicability = reminders.computeApplicability(config, 'intent-a', artifacts({ uiMockups: true }));
  const result = reminders.markContinuation(config, applicability);
  assert.equal(result.changed, true);
  assert.equal(result.configuration.database.status, 'skipped');
  assert.equal(result.configuration.uiMockups.status, 'skipped');
});

test('BR2.3: continuar a Construction no toca recordatorios deshabilitados ni no aplicables', () => {
  const config = reminders.defaultConfiguration();
  config.database.enabled = false;
  config.uiMockups.status = 'approved';
  const applicability = reminders.computeApplicability(config, 'intent-a', artifacts({ uiMockups: true }));
  const result = reminders.markContinuation(config, applicability);
  assert.equal(result.changed, false);
  assert.equal(result.configuration.database.status, 'pending');
  assert.equal(result.configuration.uiMockups.status, 'approved');
});

test('BR2.4: no volver a recordar pone enabled false sin modificar status y es idempotente', () => {
  const config = reminders.defaultConfiguration();
  config.database.status = 'drafted';
  const first = reminders.disableReminderInConfiguration(config, 'database');
  assert.equal(first.changed, true);
  assert.equal(first.configuration.database.enabled, false);
  assert.equal(first.configuration.database.status, 'drafted');
  const second = reminders.disableReminderInConfiguration(first.configuration, 'database');
  assert.equal(second.changed, false);
  assert.equal(second.configuration.database.enabled, false);
  assert.equal(second.configuration.database.status, 'drafted');
});

test('BR2.5: aprobar pasa drafted a approved, es idempotente en approved y conflicto en pending/skipped', () => {
  const drafted = reminders.defaultConfiguration();
  drafted.database.status = 'drafted';
  const approved = reminders.applyApproval(drafted, 'database');
  assert.equal(approved.outcome, 'approved');
  assert.equal(approved.configuration.database.status, 'approved');
  const repeated = reminders.applyApproval(approved.configuration, 'database');
  assert.equal(repeated.outcome, 'unchanged');
  assert.equal(repeated.configuration.database.status, 'approved');

  const pending = reminders.defaultConfiguration();
  assert.equal(reminders.applyApproval(pending, 'database').outcome, 'conflict');
  const skipped = reminders.defaultConfiguration();
  skipped.uiMockups.status = 'skipped';
  assert.equal(reminders.applyApproval(skipped, 'uiMockups').outcome, 'conflict');
});

test('BR2.1 y BR2.2 en servicio: getState detecta aparición y desaparición de artefactos por intent', () => {
  const designArtifacts = { 'intent-a': artifacts() };
  const { service, store, events } = serviceWith({
    design: designArtifacts,
  });
  const initial = service.getState('intent-a');
  assert.equal(initial.configuration.database.status, 'pending');

  designArtifacts['intent-a'] = artifacts({ database: true });
  const drafted = service.getState('intent-a');
  assert.equal(drafted.configuration.database.status, 'drafted');
  assert.equal(store.data[config.preConstructionRemindersKey].database.status, 'drafted');
  assert.ok(events.some((event) => event.reminders === true));

  designArtifacts['intent-a'] = artifacts({ database: false });
  const reverted = service.getState('intent-a');
  assert.equal(reverted.configuration.database.status, 'pending');
});

test('BR2.3 en servicio: continuar a Construction es idempotente y devuelve null si el intent no existe', () => {
  const { service, store } = serviceWith();
  const first = service.continueToConstruction('intent-a');
  assert.equal(first.configuration.database.status, 'skipped');
  assert.equal(first.configuration.uiMockups.status, 'skipped');
  assert.equal(store.data[config.preConstructionRemindersKey].database.status, 'skipped');
  const second = service.continueToConstruction('intent-a');
  assert.equal(second.configuration.database.status, 'skipped');
  assert.equal(second.configuration.uiMockups.status, 'skipped');
  assert.equal(service.continueToConstruction('no-existe'), null);
});

test('BR2.4 en servicio: disable cambia enabled sin tocar status y rechaza claves inválidas', () => {
  const { service, store } = serviceWith();
  const state = service.disableReminder('database', 'intent-a');
  assert.equal(state.configuration.database.enabled, false);
  assert.equal(state.configuration.database.status, 'pending');
  assert.equal(store.data[config.preConstructionRemindersKey].database.enabled, false);
  assert.throws(
    () => service.disableReminder('otro', 'intent-a'),
    (error) => error.status === 400,
  );
});

test('BR2.5 en servicio: approve detecta el artefacto, aprueba y responde 409 fuera de drafted/approved', () => {
  const designArtifacts = { 'intent-a': artifacts({ database: true }) };
  const { service } = serviceWith({ design: designArtifacts });
  const state = service.approveReminder('database', 'intent-a');
  assert.equal(state.configuration.database.status, 'approved');
  const repeated = service.approveReminder('database', 'intent-a');
  assert.equal(repeated.configuration.database.status, 'approved');

  const pendingService = serviceWith({ design: { 'intent-a': artifacts({ uiMockups: false }) } }).service;
  assert.throws(
    () => pendingService.approveReminder('uiMockups', 'intent-a'),
    (error) => error.status === 409,
  );
  const skippedService = serviceWith({
    stored: {
      database: { status: 'skipped' },
      uiMockups: { status: 'pending' },
    },
  }).service;
  assert.throws(
    () => skippedService.approveReminder('database', 'intent-a'),
    (error) => error.status === 409,
  );
  assert.equal(service.approveReminder('database', 'no-existe'), null);
});

test('BR2.6 en servicio: cambiar de intent recalcula aplicabilidad sin mutar el estado persistido', () => {
  const designArtifacts = {
    'intent-a': artifacts({ database: true }),
    'intent-b': artifacts({ database: false }),
  };
  const { service, store } = serviceWith({
    stored: {
      database: { status: 'approved', enabled: true },
      uiMockups: { status: 'skipped', enabled: true },
    },
    design: designArtifacts,
  });
  const stateA = service.getState('intent-a');
  assert.equal(stateA.applicability.database, 'applies');
  const stateB = service.getState('intent-b');
  assert.equal(stateB.applicability.database, 'not-applicable');
  assert.equal(store.data[config.preConstructionRemindersKey].database.status, 'approved');
  assert.equal(store.data[config.preConstructionRemindersKey].uiMockups.status, 'skipped');
});

test('BR4.3: getState devuelve null para un intent inexistente', () => {
  const { service } = serviceWith();
  assert.equal(service.getState('no-existe'), null);
});

test('persistencia: updateConfiguration valida, fusiona, persiste y devuelve RemindersState', () => {
  const { service, store } = serviceWith();
  const state = service.updateConfiguration({ uiMockups: { tool: 'figma' }, database: { enabled: false } }, 'intent-a');
  assert.equal(state.intent, 'intent-a');
  assert.equal(state.configuration.database.enabled, false);
  assert.equal(state.configuration.uiMockups.tool, 'figma');
  assert.equal(state.configuration.uiMockups.status, 'pending');
  assert.equal(store.data[config.preConstructionRemindersKey].uiMockups.tool, 'figma');
  assert.equal(typeof state.prompts.database, 'string');
  assert.ok(state.prompts.database.length > 0);
  assert.ok(state.prompts.uiMockups.length > 0);
  assert.equal(state.applicability.database, 'not-applicable');
  assert.equal(state.applicability.uiMockups, 'applies');
});
