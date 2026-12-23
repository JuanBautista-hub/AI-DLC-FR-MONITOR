'use strict';
export {};
// Dominio y persistencia de los recordatorios opcionales de Pre-Construction (U1):
// configuración de proyecto, defaults/validación, máquina de estados, aplicabilidad
// derivada por intent y prompts autogenerados. La fuente de verdad de estado del
// intent sigue siendo el árbol `aidlc/`; aquí solo se persiste configuración local
// bajo la clave `preconstruction.reminders` del almacén del visor.
const { config } = require('../infra/config');
const db = require('../infra/db');
const designDefault = require('./pre-construction-design');

const REMINDER_KEYS = ['database', 'uiMockups'];
const REMINDER_STATUSES = ['pending', 'drafted', 'approved', 'skipped'];
const REMINDER_TOOLS = ['penpot', 'figma', 'html-prototype', 'excalidraw'];
const DATABASE_ARTIFACT = 'database-schema.md';
const UI_MOCKUPS_ARTIFACT = 'ui-mockups.md';

const PROMPT_TEXTS = {
  database:
    '(Opcional) Antes de escribir código o migraciones en Construction, genera el diseño lógico de la base de datos en ' +
    'database-schema.md con un diagrama mermaid erDiagram y el diccionario de datos (tablas, columnas, PK/FK y relaciones).',
  uiMockups:
    '(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ' +
    'ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en [tool].',
  htmlPrototype:
    '(Opcional) Antes de pasar al código definitivo, genera un prototipo navegable (HTML/CSS) con las pantallas ' +
    'principales y sus estados.',
  excalidraw:
    '(Opcional) Antes de implementar componentes en Construction, genera la especificación de mockups refinados en ' +
    'ui-mockups.md (jerarquía visual, estados y tokens) lista para enlazar en Excalidraw.',
};

class PreConstructionError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'PreConstructionError';
    this.status = status;
    Object.setPrototypeOf(this, PreConstructionError.prototype);
  }
}

function defaultConfiguration() {
  return {
    scope: 'project',
    database: {
      enabled: true,
      mode: 'optional',
      artifact: DATABASE_ARTIFACT,
      format: 'mermaid-er',
      status: 'pending',
    },
    uiMockups: {
      enabled: true,
      mode: 'optional',
      tool: 'penpot',
      artifact: UI_MOCKUPS_ARTIFACT,
      externalUrl: '',
      status: 'pending',
    },
  };
}

function isValidExternalUrl(value) {
  if (typeof value !== 'string') return false;
  if (value === '') return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function cloneConfiguration(configuration) {
  return {
    scope: 'project',
    database: { ...configuration.database },
    uiMockups: { ...configuration.uiMockups },
  };
}

// BR1.1: si falta un campo o contiene un valor no permitido, se usa el default de
// ese campo y se conservan los campos válidos; la lectura nunca falla.
function normalizeConfiguration(raw) {
  const defaults = defaultConfiguration();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const database = raw.database && typeof raw.database === 'object' && !Array.isArray(raw.database) ? raw.database : {};
  const uiMockups =
    raw.uiMockups && typeof raw.uiMockups === 'object' && !Array.isArray(raw.uiMockups) ? raw.uiMockups : {};
  return {
    scope: 'project',
    database: {
      enabled: typeof database.enabled === 'boolean' ? database.enabled : defaults.database.enabled,
      mode: 'optional',
      artifact: DATABASE_ARTIFACT,
      format: 'mermaid-er',
      status: REMINDER_STATUSES.includes(database.status) ? database.status : defaults.database.status,
    },
    uiMockups: {
      enabled: typeof uiMockups.enabled === 'boolean' ? uiMockups.enabled : defaults.uiMockups.enabled,
      mode: 'optional',
      tool: REMINDER_TOOLS.includes(uiMockups.tool) ? uiMockups.tool : defaults.uiMockups.tool,
      artifact: UI_MOCKUPS_ARTIFACT,
      externalUrl: isValidExternalUrl(uiMockups.externalUrl) ? uiMockups.externalUrl : '',
      status: REMINDER_STATUSES.includes(uiMockups.status) ? uiMockups.status : defaults.uiMockups.status,
    },
  };
}

function validateDatabaseUpdate(value, errors) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    errors.push('database debe ser un objeto.');
    return undefined;
  }
  const allowed = ['enabled', 'mode', 'artifact', 'format'];
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`Propiedad no permitida en database: ${key}.`);
  }
  const update: Record<string, unknown> = {};
  if (Object.prototype.hasOwnProperty.call(value, 'enabled')) {
    if (typeof value.enabled !== 'boolean') errors.push('database.enabled debe ser booleano.');
    else update.enabled = value.enabled;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'mode')) {
    if (value.mode !== 'optional') errors.push('database.mode debe ser "optional".');
    else update.mode = value.mode;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'artifact')) {
    if (value.artifact !== DATABASE_ARTIFACT) errors.push('database.artifact debe ser "database-schema.md".');
    else update.artifact = value.artifact;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'format')) {
    if (value.format !== 'mermaid-er') errors.push('database.format debe ser "mermaid-er".');
    else update.format = value.format;
  }
  return update;
}

function validateUiMockupsUpdate(value, errors) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    errors.push('uiMockups debe ser un objeto.');
    return undefined;
  }
  const allowed = ['enabled', 'mode', 'tool', 'artifact', 'externalUrl'];
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) errors.push(`Propiedad no permitida en uiMockups: ${key}.`);
  }
  const update: Record<string, unknown> = {};
  if (Object.prototype.hasOwnProperty.call(value, 'enabled')) {
    if (typeof value.enabled !== 'boolean') errors.push('uiMockups.enabled debe ser booleano.');
    else update.enabled = value.enabled;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'mode')) {
    if (value.mode !== 'optional') errors.push('uiMockups.mode debe ser "optional".');
    else update.mode = value.mode;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'tool')) {
    if (!REMINDER_TOOLS.includes(value.tool)) {
      errors.push('uiMockups.tool debe ser penpot, figma, html-prototype o excalidraw.');
    } else update.tool = value.tool;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'artifact')) {
    if (value.artifact !== UI_MOCKUPS_ARTIFACT) errors.push('uiMockups.artifact debe ser "ui-mockups.md".');
    else update.artifact = value.artifact;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'externalUrl')) {
    if (!isValidExternalUrl(value.externalUrl)) {
      errors.push('uiMockups.externalUrl debe estar vacío o ser una URL http/https válida.');
    } else update.externalUrl = value.externalUrl;
  }
  return update;
}

// BR1.2, BR1.3 y BR1.5: validación estricta de ReminderConfigurationUpdate; status
// no se admite en actualizaciones (es gestionado solo por el servidor).
function validateConfigurationUpdate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: ['El cuerpo debe ser un objeto JSON.'], update: undefined };
  }
  const errors: string[] = [];
  const update: Record<string, unknown> = {};
  for (const key of Object.keys(body)) {
    if (key !== 'database' && key !== 'uiMockups') errors.push(`Propiedad no permitida: ${key}.`);
  }
  if (Object.prototype.hasOwnProperty.call(body, 'database')) {
    const database = validateDatabaseUpdate(body.database, errors);
    if (database) update.database = database;
  }
  if (Object.prototype.hasOwnProperty.call(body, 'uiMockups')) {
    const uiMockups = validateUiMockupsUpdate(body.uiMockups, errors);
    if (uiMockups) update.uiMockups = uiMockups;
  }
  if (errors.length > 0) return { ok: false, errors, update: undefined };
  return { ok: true, errors: [], update };
}

function applyConfigurationUpdate(current, update) {
  const next = cloneConfiguration(normalizeConfiguration(current));
  if (update && typeof update === 'object') {
    if (update.database && typeof update.database === 'object') {
      for (const field of ['enabled', 'mode', 'artifact', 'format']) {
        if (Object.prototype.hasOwnProperty.call(update.database, field)) next.database[field] = update.database[field];
      }
    }
    if (update.uiMockups && typeof update.uiMockups === 'object') {
      for (const field of ['enabled', 'mode', 'tool', 'artifact', 'externalUrl']) {
        if (Object.prototype.hasOwnProperty.call(update.uiMockups, field)) {
          next.uiMockups[field] = update.uiMockups[field];
        }
      }
    }
  }
  return next;
}

function uiMockupsPrompt(tool) {
  if (tool === 'html-prototype') return PROMPT_TEXTS.htmlPrototype;
  if (tool === 'excalidraw') return PROMPT_TEXTS.excalidraw;
  return PROMPT_TEXTS.uiMockups.replace('[tool]', tool === 'figma' ? 'figma' : 'penpot');
}

function buildPrompts(configuration) {
  const normalized = normalizeConfiguration(configuration);
  return {
    database: PROMPT_TEXTS.database,
    uiMockups: uiMockupsPrompt(normalized.uiMockups.tool),
  };
}

function artifactExists(artifacts, key) {
  if (!artifacts || typeof artifacts !== 'object') return false;
  const artifact = artifacts[key];
  return Boolean(artifact && artifact.exists === true);
}

// BR2.6: derivada por intent; no muta el estado persistido.
function computeApplicability(configuration, intent, artifacts) {
  const normalized = normalizeConfiguration(configuration);
  const applies = (key) => {
    const reminder = normalized[key];
    if (!reminder.enabled) return false;
    if (reminder.status === 'skipped') return false;
    if (reminder.status === 'approved' && !artifactExists(artifacts, key)) return false;
    return true;
  };
  return {
    intent: String(intent || ''),
    database: applies('database') ? 'applies' : 'not-applicable',
    uiMockups: applies('uiMockups') ? 'applies' : 'not-applicable',
  };
}

// BR2.1 y BR2.2: solo pending->drafted y drafted->pending; nunca cambia approved,
// skipped ni recordatorios deshabilitados.
function applyArtifactTransitions(configuration, artifacts) {
  const next = cloneConfiguration(normalizeConfiguration(configuration));
  let changed = false;
  for (const key of REMINDER_KEYS) {
    const reminder = next[key];
    if (!reminder.enabled) continue;
    const exists = artifactExists(artifacts, key);
    if (reminder.status === 'pending' && exists) {
      reminder.status = 'drafted';
      changed = true;
    } else if (reminder.status === 'drafted' && !exists) {
      reminder.status = 'pending';
      changed = true;
    }
  }
  return { configuration: next, changed };
}

// BR2.5: drafted->approved, approved idempotente; pending/skipped es conflicto.
function applyApproval(configuration, key) {
  const next = cloneConfiguration(normalizeConfiguration(configuration));
  if (!REMINDER_KEYS.includes(key)) return { configuration: next, outcome: 'conflict' };
  const reminder = next[key];
  if (reminder.status === 'drafted') {
    reminder.status = 'approved';
    return { configuration: next, outcome: 'approved' };
  }
  if (reminder.status === 'approved') return { configuration: next, outcome: 'unchanged' };
  return { configuration: next, outcome: 'conflict' };
}

// BR2.3: marca skipped los recordatorios aplicables con status pending o drafted.
function markContinuation(configuration, applicability) {
  const next = cloneConfiguration(normalizeConfiguration(configuration));
  let changed = false;
  for (const key of REMINDER_KEYS) {
    const reminder = next[key];
    if (!applicability || applicability[key] !== 'applies' || !reminder.enabled) continue;
    if (reminder.status === 'pending' || reminder.status === 'drafted') {
      reminder.status = 'skipped';
      changed = true;
    }
  }
  return { configuration: next, changed };
}

// BR2.4: enabled false sin modificar status.
function disableReminderInConfiguration(configuration, key) {
  const next = cloneConfiguration(normalizeConfiguration(configuration));
  let changed = false;
  if (REMINDER_KEYS.includes(key) && next[key].enabled !== false) {
    next[key].enabled = false;
    changed = true;
  }
  return { configuration: next, changed };
}

// BR2.7: visible solo si hay un recordatorio aplicable, habilitado y pending.
function isBannerVisible(configuration, applicability) {
  const normalized = normalizeConfiguration(configuration);
  return REMINDER_KEYS.some(
    (key) =>
      normalized[key].enabled &&
      normalized[key].status === 'pending' &&
      Boolean(applicability) &&
      applicability[key] === 'applies',
  );
}

function missingArtifacts(intent) {
  const dir = config.preConstructionArtifactsDir;
  return {
    intent: intent || '',
    database: {
      path: `${dir}/${DATABASE_ARTIFACT}`,
      kind: 'database-schema',
      exists: false,
      content: null,
    },
    uiMockups: {
      path: `${dir}/${UI_MOCKUPS_ARTIFACT}`,
      kind: 'ui-mockups',
      exists: false,
      content: null,
    },
  };
}

function createPreConstructionReminders(options: any = {}) {
  const store = options.store || db;
  const design = options.design || designDefault;
  const key = options.key || config.preConstructionRemindersKey;
  const listeners = new Set<any>();
  const lastArtifacts = new Map<string, string>();
  const { resolveSpace: resolveSpaceDir } = require('./spaces');

  function scopeOf(space?: unknown) {
    try {
      return resolveSpaceDir(space ?? 'default');
    } catch {
      return { space: String(space || 'default'), dir: '' };
    }
  }

  function storageKey(space: string) {
    return space === 'default' ? key : `${key}:${space}`;
  }

  function notify(change) {
    for (const listener of [...listeners]) {
      try {
        listener(change);
      } catch {
        /* un suscriptor roto no interrumpe el dominio */
      }
    }
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') return () => {};
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function readConfiguration(space = 'default') {
    let raw = null;
    try {
      raw = store.getJSON(storageKey(space), null);
    } catch {
      raw = null;
    }
    return normalizeConfiguration(raw);
  }

  function writeConfiguration(configuration, space = 'default') {
    store.setJSON(storageKey(space), configuration);
  }

  function designArtifacts(intent, space?: unknown) {
    const slug = typeof intent === 'string' ? intent.trim() : '';
    if (!slug) return null;
    const { space: selectedSpace } = scopeOf(space);
    return design.listDesignArtifacts(slug, selectedSpace);
  }

  function signature(artifacts) {
    if (!artifacts) return '';
    const pick = (artifact) => ({
      exists: Boolean(artifact && artifact.exists === true),
      content: artifact && typeof artifact.content === 'string' ? artifact.content : null,
    });
    return JSON.stringify({ database: pick(artifacts.database), uiMockups: pick(artifacts.uiMockups) });
  }

  function touchArtifacts(intent, artifacts, space = 'default') {
    if (intent) lastArtifacts.set(`${space}:${intent}`, signature(artifacts));
  }

  function buildState(intent, configuration, artifacts) {
    const slug = typeof intent === 'string' ? intent.trim() : '';
    return {
      configuration,
      applicability: computeApplicability(configuration, slug, artifacts || missingArtifacts(slug)),
      prompts: buildPrompts(configuration),
      intent: slug,
    };
  }

  function getConfiguration(space?: unknown) {
    return readConfiguration(scopeOf(space).space);
  }

  function getState(intent, space?: unknown) {
    const slug = typeof intent === 'string' ? intent.trim() : '';
    const { space: key } = scopeOf(space);
    const artifacts = designArtifacts(slug, key);
    if (!artifacts) return null;
    touchArtifacts(slug, artifacts, key);
    const current = readConfiguration(key);
    const transitioned = applyArtifactTransitions(current, artifacts);
    let configuration = current;
    if (transitioned.changed) {
      configuration = transitioned.configuration;
      writeConfiguration(configuration, key);
      notify({ reminders: true, intent: slug, space: key });
    }
    return buildState(slug, configuration, artifacts);
  }

  function updateConfiguration(update, intent, space?: unknown) {
    const validation = validateConfigurationUpdate(update);
    if (!validation.ok) throw new PreConstructionError(400, validation.errors.join(' '));
    const { space: key } = scopeOf(space);
    const current = readConfiguration(key);
    let next = applyConfigurationUpdate(current, validation.update);
    writeConfiguration(next, key);
    const slug = typeof intent === 'string' ? intent.trim() : '';
    const artifacts = slug ? designArtifacts(slug, key) : null;
    if (artifacts) {
      touchArtifacts(slug, artifacts, key);
      const transitioned = applyArtifactTransitions(next, artifacts);
      if (transitioned.changed) {
        next = transitioned.configuration;
        writeConfiguration(next, key);
      }
    }
    notify({ reminders: true, intent: slug, space: key });
    return buildState(slug, next, artifacts || missingArtifacts(slug));
  }

  function continueToConstruction(intent, space?: unknown) {
    const slug = typeof intent === 'string' ? intent.trim() : '';
    const { space: key } = scopeOf(space);
    const artifacts = designArtifacts(slug, key);
    if (!artifacts) return null;
    touchArtifacts(slug, artifacts, key);
    let configuration = readConfiguration(key);
    const transitioned = applyArtifactTransitions(configuration, artifacts);
    let changed = transitioned.changed;
    configuration = transitioned.configuration;
    const applicability = computeApplicability(configuration, slug, artifacts);
    const continued = markContinuation(configuration, applicability);
    if (continued.changed) {
      configuration = continued.configuration;
      changed = true;
    }
    if (changed) {
      writeConfiguration(configuration, key);
      notify({ reminders: true, intent: slug, space: key });
    }
    return buildState(slug, configuration, artifacts);
  }

  function disableReminder(reminder, intent, space?: unknown) {
    if (!REMINDER_KEYS.includes(reminder)) {
      throw new PreConstructionError(400, 'El recordatorio indicado no es válido.');
    }
    const { space: key } = scopeOf(space);
    const current = readConfiguration(key);
    if (!current[reminder]) return null;
    const result = disableReminderInConfiguration(current, reminder);
    let configuration = result.configuration;
    const slug = typeof intent === 'string' ? intent.trim() : '';
    if (result.changed) {
      writeConfiguration(configuration, key);
      notify({ reminders: true, intent: slug, space: key });
    }
    const artifacts = slug ? designArtifacts(slug, key) : null;
    if (artifacts) touchArtifacts(slug, artifacts, key);
    return buildState(slug, configuration, artifacts || missingArtifacts(slug));
  }

  function approveReminder(reminder, intent, space?: unknown) {
    if (!REMINDER_KEYS.includes(reminder)) {
      throw new PreConstructionError(400, 'El recordatorio indicado no es válido.');
    }
    const slug = typeof intent === 'string' ? intent.trim() : '';
    const { space: key } = scopeOf(space);
    const artifacts = designArtifacts(slug, key);
    if (!artifacts) return null;
    touchArtifacts(slug, artifacts, key);
    let configuration = readConfiguration(key);
    const transitioned = applyArtifactTransitions(configuration, artifacts);
    let changed = transitioned.changed;
    configuration = transitioned.configuration;
    const approval = applyApproval(configuration, reminder);
    if (approval.outcome === 'conflict') {
      if (changed) {
        writeConfiguration(configuration, key);
        notify({ reminders: true, intent: slug, space: key });
      }
      throw new PreConstructionError(409, 'El recordatorio no está en estado drafted o approved.');
    }
    configuration = approval.configuration;
    if (approval.outcome === 'approved') {
      changed = true;
      writeConfiguration(configuration, key);
    }
    if (changed) notify({ reminders: true, intent: slug, space: key });
    return buildState(slug, configuration, artifacts);
  }

  function getArtifacts(intent, space?: unknown) {
    const slug = typeof intent === 'string' ? intent.trim() : '';
    const { space: key } = scopeOf(space);
    const artifacts = designArtifacts(slug, key);
    if (!artifacts) return null;
    touchArtifacts(slug, artifacts, key);
    return artifacts;
  }

  function checkArtifacts(intent, space?: unknown) {
    const slug = typeof intent === 'string' ? intent.trim() : '';
    const { space: key } = scopeOf(space);
    const artifacts = designArtifacts(slug, key);
    if (!artifacts) return null;
    const currentSignature = signature(artifacts);
    const artifactKey = `${key}:${slug}`;
    const previous = lastArtifacts.get(artifactKey);
    const artifactsChanged = previous !== undefined && previous !== currentSignature;
    lastArtifacts.set(artifactKey, currentSignature);
    const current = readConfiguration(key);
    const transitioned = applyArtifactTransitions(current, artifacts);
    if (transitioned.changed) {
      writeConfiguration(transitioned.configuration, key);
      notify({ reminders: true, intent: slug, space: key });
    }
    if (artifactsChanged) notify({ artifacts: true, intent: slug, space: key });
    return artifacts;
  }

  return {
    getConfiguration,
    getState,
    updateConfiguration,
    continueToConstruction,
    disableReminder,
    approveReminder,
    getArtifacts,
    checkArtifacts,
    subscribe,
  };
}

const defaultService = createPreConstructionReminders();

export {
  REMINDER_KEYS,
  REMINDER_STATUSES,
  REMINDER_TOOLS,
  PROMPT_TEXTS,
  PreConstructionError,
  defaultConfiguration,
  normalizeConfiguration,
  validateConfigurationUpdate,
  applyConfigurationUpdate,
  buildPrompts,
  computeApplicability,
  applyArtifactTransitions,
  applyApproval,
  markContinuation,
  disableReminderInConfiguration,
  isBannerVisible,
  createPreConstructionReminders,
};
module.exports = {
  REMINDER_KEYS,
  REMINDER_STATUSES,
  REMINDER_TOOLS,
  PROMPT_TEXTS,
  PreConstructionError,
  defaultConfiguration,
  normalizeConfiguration,
  validateConfigurationUpdate,
  applyConfigurationUpdate,
  buildPrompts,
  computeApplicability,
  applyArtifactTransitions,
  applyApproval,
  markContinuation,
  disableReminderInConfiguration,
  isBannerVisible,
  createPreConstructionReminders,
  ...defaultService,
};
