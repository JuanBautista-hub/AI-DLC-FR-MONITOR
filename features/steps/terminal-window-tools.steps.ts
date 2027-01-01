import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { GatePending, TerminalFile } from '../../src/app/terminal/terminal-view/terminal-api.models';
import type { TerminalGateState } from '../../src/app/terminal/terminal-view/terminal-header.models';

type WindowToolsModels = typeof import('../../src/app/terminal/terminal-view/terminal-window-tools.models');

function models(): WindowToolsModels {
  // Carga diferida para que el resto de features puedan ejecutarse aunque el modelo aún no exista.
  return require('../../src/app/terminal/terminal-view/terminal-window-tools.models');
}

function gateFor(stage: string): GatePending {
  return {
    id: stage,
    stage,
    artifactPath: `aidlc/spaces/default/intents/261230-demo/construction/${stage}/${stage}.md`,
    artifactExists: true,
  };
}

let compactGates: GatePending[] = [];
let compactSessionActive = false;
let compactGateState: TerminalGateState = 'ok';
let compactLabel = '';

let projectRoot = '';
let rawProjectPath = '';
let resolvedProjectPath: string | null = null;
let confinedProjectPath = false;
let navigationPath = '';
let navigationReturnTo = '';

let fileCatalog: TerminalFile[] = [];
let catalogCandidate = '';
let catalogMatch: string | null = null;

let menuSessionActive = false;
let menuItems: ReturnType<WindowToolsModels['windowMenuItems']> = [];

let moreResolved = '';
let moreDefaultLabels: readonly string[] = [];

let dialogOrigin: 'menu' | 'close' = 'menu';
let dialogCopy: ReturnType<WindowToolsModels['dialogCopyFor']> | null = null;

let actionFeedback: ReturnType<WindowToolsModels['actionFeedbackFor']> | null = null;
let searchCounter: string | null = null;

let controlsInput: Parameters<WindowToolsModels['windowControlsState']>[0] = {};
let controlsState: ReturnType<WindowToolsModels['windowControlsState']> | null = null;

let menuState: ReturnType<WindowToolsModels['closedMenuState']> | null = null;

let geometryInput: Parameters<WindowToolsModels['windowGeometryState']>[0] = {};
let geometryState: ReturnType<WindowToolsModels['windowGeometryState']> | null = null;
let positionCandidate: { x: number; y: number } = { x: 0, y: 0 };
let sizeCandidate: { width: number; height: number } = { width: 0, height: 0 };
let viewportCandidate: { width: number; height: number } = { width: 0, height: 0 };
let positionResult: { x: number; y: number } | null = null;
let sizeResult: { width: number; height: number } | null = null;

function projectModels(): WindowToolsModels {
  return models();
}

Given(
  'que el indicador compacto de Gate recibe los Gates {string} y {string} y el estado {string} con sesión {word}',
  (first: string, second: string, state: string, sessionWord: string) => {
    compactGates = [gateFor(first), gateFor(second)];
    compactGateState = state as TerminalGateState;
    compactSessionActive = sessionWord === 'activa';
  },
);

Given(
  'que el indicador compacto de Gate recibe el Gate {string} y el estado {string} con sesión {word}',
  (stage: string, state: string, sessionWord: string) => {
    compactGates = [gateFor(stage)];
    compactGateState = state as TerminalGateState;
    compactSessionActive = sessionWord === 'activa';
  },
);

Given(
  'que el indicador compacto de Gate recibe ningún Gate y el estado {string} con sesión {word}',
  (state: string, sessionWord: string) => {
    compactGates = [];
    compactGateState = state as TerminalGateState;
    compactSessionActive = sessionWord === 'activa';
  },
);

When('calculo el indicador compacto de Gate', () => {
  compactLabel = projectModels().compactGateLabel(compactGates, compactSessionActive, compactGateState);
});

Then('el indicador compacto de Gate es {string}', (expected: string) => {
  assert.equal(compactLabel, expected);
});

When('normalizo la ruta de proyecto {string} contra la raíz {string}', (rawPath: string, root: string) => {
  const m = projectModels();
  rawProjectPath = rawPath;
  projectRoot = root;
  resolvedProjectPath = m.resolveProjectLink(rawPath, root);
  confinedProjectPath = m.isProjectPathConfined(rawPath, root);
});

Then('la ruta de proyecto resuelta es {string}', (expected: string) => {
  assert.equal(resolvedProjectPath, expected);
});

Then('la ruta de proyecto está confinada a la raíz del proyecto', () => {
  assert.equal(confinedProjectPath, true);
});

Then('la ruta de proyecto no se resuelve ni está confinada a la raíz del proyecto', () => {
  assert.equal(resolvedProjectPath, null, `Se esperaba null para ${rawProjectPath}`);
  assert.equal(confinedProjectPath, false, `No se esperaba confinada: ${rawProjectPath}`);
  const normalized = projectModels().normalizeProjectPath(rawProjectPath);
  if (normalized && projectRoot) {
    assert.equal(projectModels().isProjectPathConfined(normalized, projectRoot), false);
  }
});

Given('el catálogo de archivos de la sesión con {string} y {string}', (first: string, second: string) => {
  fileCatalog = [
    { path: first, name: first.split('/').pop() ?? first },
    { path: second, name: second.split('/').pop() ?? second },
  ];
});

When('compruebo si la ruta {string} pertenece al catálogo de archivos', (candidate: string) => {
  catalogCandidate = candidate;
  catalogMatch = projectModels().projectPathFromFiles(fileCatalog, candidate);
});

Then('la ruta pertenece al catálogo de archivos como {string}', (expected: string) => {
  assert.equal(catalogCandidate !== '', true);
  assert.equal(catalogMatch, expected);
});

Then('la ruta no pertenece al catálogo de archivos', () => {
  assert.equal(catalogMatch, null);
});

When('calculo los parámetros de navegación de proyecto para {string}', (path: string) => {
  const m = projectModels();
  navigationPath = m.PROJECT_NAVIGATION_PATH;
  const params = m.projectNavigationParams(path);
  navigationReturnTo = params.returnTo;
  rawProjectPath = params.path;
});

Then('la ruta de navegación de proyecto es {string}', (expected: string) => {
  assert.equal(navigationPath, expected);
});

Then(
  'los parámetros de navegación de proyecto llevan la ruta {string} y retorno {string}',
  (expectedPath: string, expectedReturnTo: string) => {
    assert.equal(rawProjectPath, expectedPath);
    assert.equal(navigationReturnTo, expectedReturnTo);
  },
);

Given('el menú de ventana sin sesión activa', () => {
  menuSessionActive = false;
  menuItems = [];
});

Given('el menú de ventana con sesión activa', () => {
  menuSessionActive = true;
  menuItems = [];
});

When('calculo los ítems del menú de ventana', () => {
  menuItems = projectModels().windowMenuItems(menuSessionActive);
});

Then(
  'las etiquetas del menú de ventana son {string}, {string}, {string}, {string} y {string}',
  (first: string, second: string, third: string, fourth: string, fifth: string) => {
    assert.deepEqual(
      menuItems.map((item) => item.label),
      [first, second, third, fourth, fifth],
    );
  },
);

Then('los ítems del menú de ventana están deshabilitados', () => {
  assert.equal(menuItems.length, 5);
  assert.equal(
    menuItems.every((item) => item.enabled === false && item.tooltip !== null),
    true,
  );
});

Then('los ítems del menú de ventana están habilitados', () => {
  assert.equal(menuItems.length, 5);
  assert.equal(
    menuItems.every((item) => item.enabled === true && item.tooltip === null),
    true,
  );
});

Then('el tooltip del ítem {string} del menú de ventana es {string}', (action: string, expected: string) => {
  const item = menuItems.find((candidate) => candidate.action === action);
  assert.ok(item, `No existe el ítem ${action}`);
  assert.equal(item?.tooltip, expected);
});

Then('el atajo del ítem {string} del menú de ventana es {string}', (action: string, expected: string) => {
  const item = menuItems.find((candidate) => candidate.action === action);
  assert.ok(item, `No existe el ítem ${action}`);
  assert.equal(item?.shortcut, expected);
});

When('resuelvo el comando de Más comandos {string}', (label: string) => {
  moreResolved = projectModels().resolveMoreCommand(label);
  moreDefaultLabels = projectModels().MORE_COMMANDS;
});

Then('el texto ejecutable del comando es {string}', (expected: string) => {
  assert.equal(moreResolved, expected);
});

Then('el texto {string} no está permitido en la lista blanca de Más comandos', (text: string) => {
  assert.equal(projectModels().isMoreCommandAllowed(text), false);
});

Then('el texto {string} está permitido en la lista blanca de Más comandos', (text: string) => {
  assert.equal(projectModels().isMoreCommandAllowed(text), true);
});

Then('la etiqueta accesible del comando {string} es {string}', (label: string, expected: string) => {
  assert.equal(projectModels().moreCommandAriaLabel(label), expected);
});

Then(
  'las etiquetas por defecto de Más comandos son {string}, {string}, {string}, {string}, {string} y {string}',
  (first: string, second: string, third: string, fourth: string, fifth: string, sixth: string) => {
    assert.deepEqual(moreDefaultLabels, [first, second, third, fourth, fifth, sixth]);
  },
);

When('calculo el copy del diálogo de confirmación con origen {string}', (origin: string) => {
  dialogOrigin = origin as 'menu' | 'close';
  dialogCopy = projectModels().dialogCopyFor(dialogOrigin);
});

Then('el título del diálogo es {string}', (expected: string) => {
  assert.equal(dialogCopy?.title, expected);
});

Then('el mensaje del diálogo es {string}', (expected: string) => {
  assert.equal(dialogCopy?.message, expected);
});

Then('la confirmación del diálogo es {string}', (expected: string) => {
  assert.equal(dialogCopy?.confirmLabel, expected);
});

Then('la cancelación del diálogo es {string}', (expected: string) => {
  assert.equal(dialogCopy?.cancelLabel, expected);
});

Then('el error de detención es {string}', (expected: string) => {
  assert.equal(projectModels().STOP_ERROR_MESSAGE, expected);
});

When('traduzco el resultado de la acción {string} con estado {string}', (kind: string, status: string) => {
  actionFeedback = projectModels().actionFeedbackFor({
    kind: kind as 'export' | 'copy' | 'clear',
    status: status as 'success' | 'error' | 'no-selection',
  });
});

Then('el canal de la acción es {string} y el mensaje es {string}', (channel: string, message: string) => {
  assert.equal(actionFeedback?.channel, channel);
  assert.equal(actionFeedback?.message, message);
});

When(
  'calculo el contador de búsqueda para el término {string} con {int} resultados y índice {int}',
  (query: string, count: number, index: number) => {
    searchCounter = projectModels().searchCounterText(query, count, index);
  },
);

When(
  'calculo el contador de búsqueda para el término {string} con {int} resultados y sin índice',
  (query: string, count: number) => {
    searchCounter = projectModels().searchCounterText(query, count, null);
  },
);

Then('el contador de búsqueda es {string}', (expected: string) => {
  assert.equal(searchCounter, expected);
});

Then('el contador de búsqueda no se muestra', () => {
  assert.equal(searchCounter, null);
});

Then('el error de búsqueda es {string}', (expected: string) => {
  assert.equal(projectModels().SEARCH_ERROR_MESSAGE, expected);
});

Given(
  'el estado de controles de ventana con ventana {string}, maximizada {string} y PiP {string}',
  (minimized: string, maximized: string, pip: string) => {
    controlsInput = {
      minimized: minimized === 'minimizada',
      maximized: maximized === 'activa',
      pipAvailable: pip !== 'no soportado',
      pipActive: false,
      windowMenuOpen: false,
    };
    controlsState = null;
  },
);

When('calculo los controles de ventana', () => {
  controlsState = projectModels().windowControlsState(controlsInput);
});

Then('la etiqueta del control minimizar es {string}', (expected: string) => {
  assert.equal(controlsState?.minimize.label, expected);
});

Then('el icono del control minimizar es {string}', (expected: string) => {
  assert.equal(controlsState?.minimize.icon, expected);
});

Then('la etiqueta del control maximizar es {string}', (expected: string) => {
  assert.equal(controlsState?.maximize.label, expected);
});

Then('el icono del control maximizar es {string}', (expected: string) => {
  assert.equal(controlsState?.maximize.icon, expected);
});

Then('el botón PiP está deshabilitado con el tooltip {string}', (expected: string) => {
  assert.equal(controlsState?.pip.disabled, true);
  assert.equal(controlsState?.pip.tooltip, expected);
});

When('el botón PiP está disponible y activo', () => {
  controlsInput = { ...controlsInput, pipAvailable: true, pipActive: true };
  controlsState = projectModels().windowControlsState(controlsInput);
});

When('el botón PiP está disponible e inactivo', () => {
  controlsInput = { ...controlsInput, pipAvailable: true, pipActive: false };
  controlsState = projectModels().windowControlsState(controlsInput);
});

Then('la etiqueta del botón PiP es {string}', (expected: string) => {
  assert.equal(controlsState?.pip.label, expected);
});

Then('el botón PiP está presionado con el icono {string}', (expected: string) => {
  assert.equal(controlsState?.pip.pressed, true);
  assert.equal(controlsState?.pip.icon, expected);
});

Then('el botón PiP no está presionado con el icono {string}', (expected: string) => {
  assert.equal(controlsState?.pip.pressed, false);
  assert.equal(controlsState?.pip.icon, expected);
});

Given('todos los menús de herramientas cerrados', () => {
  menuState = projectModels().closedMenuState();
});

When('alterno el menú {string} en la ventana de herramientas', (menu: string) => {
  menuState = projectModels().toggleMenuState(menuState!, menu as 'launcher' | 'window' | 'more');
});

Then('el estado de menús abiertos es {string}', (expected: string) => {
  const open = [
    menuState?.launcher ? 'launcher' : null,
    menuState?.window ? 'window' : null,
    menuState?.more ? 'more' : null,
  ].filter((value): value is string => value !== null);
  assert.equal(open.length, expected === 'closed' ? 0 : 1);
  assert.equal(open[0] ?? 'closed', expected);
});

Given(
  'el estado de geometría de ventana sin posición personalizada, maximizada {string} y minimizada {string}',
  (maximized: string, minimized: string) => {
    geometryInput = {
      position: null,
      maximized: maximized === 'sí',
      minimized: minimized === 'sí',
    };
    geometryState = null;
  },
);

Given(
  'el estado de geometría de ventana con posición {int}, {int}, maximizada {string} y minimizada {string}',
  (x: number, y: number, maximized: string, minimized: string) => {
    geometryInput = {
      position: { x, y },
      maximized: maximized === 'sí',
      minimized: minimized === 'sí',
    };
    geometryState = null;
  },
);

When('calculo el estado de geometría de la ventana', () => {
  geometryState = projectModels().windowGeometryState(geometryInput);
});

Then('la ventana está arrastrada', () => {
  assert.equal(geometryState?.isDragged, true);
});

Then('la ventana no está arrastrada', () => {
  assert.equal(geometryState?.isDragged, false);
});

Then('el arrastre de la ventana está permitido', () => {
  assert.equal(geometryState?.canDrag, true);
});

Then('el arrastre de la ventana no está permitido', () => {
  assert.equal(geometryState?.canDrag, false);
});

Then('el manejador de redimensionado está visible', () => {
  assert.equal(geometryState?.resizeHandleVisible, true);
});

Then('el manejador de redimensionado está oculto', () => {
  assert.equal(geometryState?.resizeHandleVisible, false);
});

Given(
  'una posición candidata de ventana con x {int} e y {int}, tamaño {int}x{int} y viewport {int}x{int}',
  (x: number, y: number, width: number, height: number, viewportWidth: number, viewportHeight: number) => {
    positionCandidate = { x, y };
    sizeCandidate = { width, height };
    viewportCandidate = { width: viewportWidth, height: viewportHeight };
    positionResult = null;
  },
);

When('acoto la posición de la ventana al viewport', () => {
  positionResult = projectModels().clampWindowPosition(positionCandidate, sizeCandidate, viewportCandidate);
});

Then('la posición acotada de la ventana es x {int} e y {int}', (x: number, y: number) => {
  assert.deepEqual(positionResult, { x, y });
});

Given(
  'un tamaño candidato de ventana {int}x{int} desde x {int} e y {int} en un viewport {int}x{int}',
  (width: number, height: number, x: number, y: number, viewportWidth: number, viewportHeight: number) => {
    sizeCandidate = { width, height };
    positionCandidate = { x, y };
    viewportCandidate = { width: viewportWidth, height: viewportHeight };
    sizeResult = null;
  },
);

When('acoto el tamaño de la ventana al viewport', () => {
  sizeResult = projectModels().clampWindowSize(sizeCandidate, positionCandidate, viewportCandidate);
});

Then('el tamaño acotado de la ventana es {int}x{int}', (width: number, height: number) => {
  assert.deepEqual(sizeResult, { width, height });
});
