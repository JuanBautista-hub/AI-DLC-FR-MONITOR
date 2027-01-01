import type { GatePending, TerminalFile } from './terminal-api.models';
import {
  MORE_COMMANDS,
  MORE_COMMAND_TEXTS,
  MIN_WINDOW_HEIGHT,
  MIN_WINDOW_WIDTH,
  PROJECT_NAVIGATION_PATH,
  PROJECT_RETURN_TO,
  SEARCH_ERROR_MESSAGE,
  STOP_ERROR_MESSAGE,
  TERMINAL_WINDOW_TOOLS_COPY,
  TerminalTextSanitizer,
  actionFeedbackFor,
  clampWindowPosition,
  clampWindowSize,
  closedMenuState,
  compactGateLabel,
  dialogCopyFor,
  exportBufferFileName,
  isMoreCommandAllowed,
  isProjectPathConfined,
  moreCommandAriaLabel,
  normalizeProjectPath,
  pipButtonState,
  projectNavigationParams,
  projectPathFromFiles,
  resolveMoreCommand,
  resolveProjectLink,
  sanitizeTerminalText,
  searchCounterText,
  toggleMenuState,
  windowControlsState,
  windowGeometryState,
  windowMenuItems,
} from './terminal-window-tools.models';

function gate(stage: string): GatePending {
  return {
    id: stage,
    stage,
    artifactPath: `aidlc/spaces/default/intents/demo/construction/${stage}/${stage}.md`,
    artifactExists: true,
  };
}

const projectRoot = 'C:\\Proyectos\\Alfa';

describe('terminal-window-tools.models', () => {
  it('compactGateLabel cubre todos los estados exactos de Gate', () => {
    expect(compactGateLabel([gate('rough-mockups')], false, 'ok')).toBe('Gate: sin gates');
    expect(compactGateLabel([gate('rough-mockups'), gate('requirements')], false, 'unreadable')).toBe(
      'Gate: sin gates',
    );
    expect(compactGateLabel([], true, 'ok')).toBe('Gate: sin gates');
    expect(compactGateLabel([gate('rough-mockups')], true, 'ok')).toBe('Gate: rough-mockups');
    expect(compactGateLabel([gate('rough-mockups'), gate('requirements')], true, 'ok')).toBe('Gate: 2 pendientes');
    expect(compactGateLabel([], true, 'manual')).toBe('Gate no detectado');
    expect(compactGateLabel([], true, 'unreadable')).toBe('Gate: error');
  });

  it('normaliza rutas relativas y absolutas dentro de la raíz del proyecto', () => {
    expect(normalizeProjectPath('./src\\app/foo.ts')).toBe('src/app/foo.ts');
    expect(normalizeProjectPath('  src//app/./foo.ts  ')).toBe('src/app/foo.ts');
    expect(normalizeProjectPath('src/app/mi archivo.ts')).toBe('src/app/mi archivo.ts');
    expect(normalizeProjectPath('C:\\Proyectos\\Alfa\\src\\app\\foo.ts')).toBe('C:/Proyectos/Alfa/src/app/foo.ts');
    expect(resolveProjectLink('./src\\app/foo.ts', projectRoot)).toBe('src/app/foo.ts');
    expect(resolveProjectLink('C:\\Proyectos\\Alfa\\src\\app\\foo.ts', projectRoot)).toBe('src/app/foo.ts');
    expect(isProjectPathConfined('src/app/foo.ts', projectRoot)).toBe(true);
    expect(isProjectPathConfined('C:\\Proyectos\\Alfa\\src\\app\\foo.ts', projectRoot)).toBe(true);
  });

  it('rechaza rutas hostiles fuera de la raíz, escapes y esquemas/URLs', () => {
    const hostile = [
      '..\\..\\fuera.txt',
      '../fuera.txt',
      'src/../../fuera.txt',
      'C:\\Windows\\win.ini',
      '/etc/passwd',
      'file:///etc/passwd',
      'http://example.com/a',
      'https://example.com/a',
      '//servidor/share',
      '%2e%2e/fuera',
      'C:\\Proyectos\\Alfa2\\foo.ts',
      '',
      '   ',
      'C:\\Proyectos\\Alfa',
    ];
    for (const candidate of hostile) {
      expect(resolveProjectLink(candidate, projectRoot)).withContext(candidate).toBeNull();
      expect(isProjectPathConfined(candidate, projectRoot)).withContext(candidate).toBe(false);
      expect(resolveProjectLink(candidate, projectRoot) ?? '')
        .withContext(candidate)
        .toBe('');
    }
    expect(normalizeProjectPath(null)).toBe('');
    expect(normalizeProjectPath(42)).toBe('');
    expect(normalizeProjectPath('a\u0000b')).toBe('');
  });

  it('normaliza rutas absolutas solo con la raíz y conserva rutas con espacios', () => {
    expect(resolveProjectLink('C:\\Proyectos\\Alfa\\docs\\mi guía.md', projectRoot)).toBe('docs/mi guía.md');
    expect(resolveProjectLink('C:\\WINDOWS\\win.ini', projectRoot)).toBeNull();
    expect(resolveProjectLink('\\Proyectos\\Alfa\\src\\a.ts', projectRoot)).toBeNull();
    expect(resolveProjectLink('src/app/foo.ts', null)).toBe('src/app/foo.ts');
    expect(resolveProjectLink('C:\\Proyectos\\Alfa\\src\\a.ts', null)).toBeNull();
  });

  it('comprueba membresía en TerminalFile[] comparando file.path normalizado', () => {
    const files: TerminalFile[] = [
      { path: 'src\\app\\foo.ts', name: 'foo.ts' },
      { path: './README.md', name: 'README.md' },
      { path: '.github/workflows/ci.yml', name: 'ci.yml' },
    ];
    expect(projectPathFromFiles(files, './src/app/foo.ts')).toBe('src/app/foo.ts');
    expect(projectPathFromFiles(files, 'README.md')).toBe('README.md');
    expect(projectPathFromFiles(files, '.github\\workflows\\ci.yml')).toBe('.github/workflows/ci.yml');
    expect(projectPathFromFiles(files, 'src/app/otro.ts')).toBeNull();
    expect(projectPathFromFiles(files, '../fuera.txt')).toBeNull();
    expect(projectPathFromFiles([], 'src/app/foo.ts')).toBeNull();
  });

  it('construye los parámetros de navegación a /workspace con retorno a /terminal', () => {
    expect(PROJECT_NAVIGATION_PATH).toBe('/workspace');
    expect(PROJECT_RETURN_TO).toBe('/terminal');
    expect(projectNavigationParams('./src\\app\\foo.ts')).toEqual({
      path: 'src/app/foo.ts',
      returnTo: '/terminal',
    });
    expect(projectNavigationParams('../../fuera')).toEqual({ path: '', returnTo: '/terminal' });
  });

  it('windowMenuItems respeta orden, habilitación, tooltips y atajo Ctrl+F', () => {
    const disabled = windowMenuItems(false);
    expect(disabled.map((item) => item.label)).toEqual([
      'Exportar buffer',
      'Copiar selección',
      'Limpiar terminal',
      'Buscar en la terminal',
      'Detener sesión',
    ]);
    expect(disabled.map((item) => item.action)).toEqual(['export', 'copy', 'clear', 'search', 'stop']);
    expect(disabled.every((item) => !item.enabled)).toBe(true);
    expect(disabled.find((item) => item.action === 'search')?.tooltip).toBe(
      'Inicia una sesión para buscar en la salida.',
    );
    expect(disabled.find((item) => item.action === 'search')?.shortcut).toBe('Ctrl+F');
    expect(disabled.find((item) => item.action === 'export')?.tooltip).toBe(
      'Inicia una sesión para usar este control.',
    );
    expect(disabled.find((item) => item.action === 'copy')?.tooltip).toBe('Inicia una sesión para usar este control.');
    expect(disabled.find((item) => item.action === 'clear')?.tooltip).toBe('Inicia una sesión para usar este control.');
    expect(disabled.find((item) => item.action === 'stop')?.tooltip).toBe('Inicia una sesión para usar este control.');

    const custom = windowMenuItems(false, 'Motivo personalizado');
    expect(custom.find((item) => item.action === 'export')?.tooltip).toBe('Motivo personalizado');
    expect(custom.find((item) => item.action === 'search')?.tooltip).toBe(
      'Inicia una sesión para buscar en la salida.',
    );

    const enabled = windowMenuItems(true);
    expect(enabled.every((item) => item.enabled)).toBe(true);
    expect(enabled.every((item) => item.tooltip === null)).toBe(true);
  });

  it('resuelve comandos de Más comandos y aplica la lista blanca fija', () => {
    expect(MORE_COMMANDS).toEqual(['Done', 'Go', 'aidlc --doctor', '/aidlc --status', '/aidlc --version', 'Park']);
    expect(MORE_COMMAND_TEXTS).toEqual([
      'done',
      'go',
      'aidlc --doctor',
      '/aidlc --status',
      '/aidlc --version',
      '/aidlc park',
    ]);
    expect(resolveMoreCommand('Done')).toBe('done');
    expect(resolveMoreCommand('Go')).toBe('go');
    expect(resolveMoreCommand('aidlc --doctor')).toBe('aidlc --doctor');
    expect(resolveMoreCommand('/aidlc --status')).toBe('/aidlc --status');
    expect(resolveMoreCommand('/aidlc --version')).toBe('/aidlc --version');
    expect(resolveMoreCommand('Park')).toBe('/aidlc park');
    expect(resolveMoreCommand('Desconocido')).toBe('Desconocido');
    expect(isMoreCommandAllowed('go')).toBe(true);
    expect(isMoreCommandAllowed('/aidlc park')).toBe(true);
    expect(isMoreCommandAllowed('Desconocido')).toBe(false);
    expect(isMoreCommandAllowed('')).toBe(false);
    expect(moreCommandAriaLabel('Done')).toBe('Enviar comando a la terminal: Done');
    expect(moreCommandAriaLabel('/aidlc --status')).toBe('Enviar comando a la terminal: /aidlc --status');
  });

  it('dialogCopyFor devuelve el copy exacto de los orígenes menu y close', () => {
    expect(dialogCopyFor('menu')).toEqual({
      title: 'Detener sesión',
      message: '¿Detener la sesión activa? Se cerrará el proceso de terminal.',
      confirmLabel: 'Detener sesión',
      cancelLabel: 'Cancelar',
    });
    expect(dialogCopyFor('close')).toEqual({
      title: 'Cerrar ventana',
      message: 'Hay una sesión activa. ¿Cerrar la ventana y detener la sesión?',
      confirmLabel: 'Cerrar y detener',
      cancelLabel: 'Cancelar',
    });
    expect(STOP_ERROR_MESSAGE).toBe('No se pudo detener la sesión. La sesión sigue activa.');
  });

  it('traduce actionResult a toast o alerta exactos y cubre el estado de error desconocido', () => {
    expect(actionFeedbackFor({ kind: 'export', status: 'success', message: null })).toEqual({
      channel: 'toast',
      message: 'Buffer exportado como archivo .txt.',
    });
    expect(actionFeedbackFor({ kind: 'export', status: 'error', message: null })).toEqual({
      channel: 'alert',
      message: 'No se pudo exportar el buffer. La sesión continúa activa.',
    });
    expect(actionFeedbackFor({ kind: 'copy', status: 'success', message: null })).toEqual({
      channel: 'toast',
      message: 'Selección copiada al portapapeles.',
    });
    expect(actionFeedbackFor({ kind: 'copy', status: 'no-selection', message: null })).toEqual({
      channel: 'toast',
      message: 'No hay texto seleccionado para copiar.',
    });
    expect(actionFeedbackFor({ kind: 'copy', status: 'error', message: null })).toEqual({
      channel: 'alert',
      message: 'No se pudo copiar la selección. Revisa los permisos del portapapeles.',
    });
    expect(actionFeedbackFor({ kind: 'clear', status: 'success', message: null })).toEqual({
      channel: 'toast',
      message: 'Terminal limpia. La sesión sigue activa.',
    });
    expect(actionFeedbackFor({ kind: 'clear', status: 'error', message: null })).toEqual({
      channel: 'alert',
      message: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
    });
    expect(TERMINAL_WINDOW_TOOLS_COPY.pathOutside).toBe('Solo se pueden abrir rutas del proyecto.');
    expect(TERMINAL_WINDOW_TOOLS_COPY.pathMissing).toBe('No se pudo abrir la ruta indicada.');
  });

  it('calcula el contador de búsqueda y expone el error exacto de inicialización', () => {
    expect(searchCounterText('foo', 3, 1)).toBe('1 de 3');
    expect(searchCounterText('foo', 3, 2)).toBe('2 de 3');
    expect(searchCounterText('foo', 3, null)).toBe('1 de 3');
    expect(searchCounterText('foo', 3, 9)).toBe('1 de 3');
    expect(searchCounterText('foo', 0, null)).toBe('0 resultados');
    expect(searchCounterText('', 0, null)).toBeNull();
    expect(SEARCH_ERROR_MESSAGE).toBe('No se pudo inicializar la búsqueda en la terminal.');
  });

  it('construye el nombre de exportación con solo dígitos y guiones', () => {
    const name = exportBufferFileName(new Date(2026, 0, 2, 3, 4, 5));
    expect(name).toBe('terminal-buffer-20260102-030405.txt');
    expect(name).toMatch(/^terminal-buffer-\d{8}-\d{6}\.txt$/);
  });

  it('sanitiza secuencias ANSI/OSC y controles a texto legible sin restos de escape', () => {
    const raw = '\u001b[32mverde\u001b[0m \u001b[1;31mrojo\u001b[0m\r\n\u001b[2Klimpia\u001b[1G\u0000\u0008fin';
    const clean = sanitizeTerminalText(raw);
    expect(clean).toBe('verde rojo\nlimpiafin');
    expect(clean).not.toContain('\u001b');
    expect(clean).not.toMatch(/\[[0-9;?]*[ -/]*[@-~]/);
    expect(sanitizeTerminalText('\u001b]0;t\u00edtulo\u0007texto\u001b]1;fin\u001b\\visible')).toBe('textovisible');
    expect(sanitizeTerminalText('a\rb\r\nc')).toBe('a\nb\nc');
    expect(sanitizeTerminalText('')).toBe('');
    expect(sanitizeTerminalText(42 as unknown as string)).toBe('');
  });

  it('TerminalTextSanitizer conserva secuencias parciales entre chunks y las resuelve al completarse', () => {
    const sanitizer = new TerminalTextSanitizer();
    expect(sanitizer.push('\u001b[3')).toBe('');
    expect(sanitizer.push('2mverde\u001b[0')).toBe('verde');
    expect(sanitizer.push('m y \u001b]0;t')).toBe(' y ');
    expect(sanitizer.push('\u00edtulo\u0007fin\r')).toBe('fin');
    expect(sanitizer.push('\nlinea')).toBe('\nlinea');
    sanitizer.reset();
    expect(sanitizer.push('limpio')).toBe('limpio');
  });

  it('windowControlsState refleja minimizado, maximizado, menú y los tres estados de PiP', () => {
    const minimized = windowControlsState({
      minimized: true,
      maximized: true,
      pipAvailable: false,
      pipActive: false,
      windowMenuOpen: true,
    });
    expect(minimized.minimize).toEqual({ label: 'Restaurar ventana', icon: 'fa-chevron-up' });
    expect(minimized.maximize).toEqual({ label: 'Restaurar tamaño', icon: 'fa-compress' });
    expect(minimized.close).toEqual({ label: 'Cerrar ventana', icon: 'fa-xmark' });
    expect(minimized.menu).toEqual({
      label: 'Menú de ventana',
      icon: 'fa-ellipsis-vertical',
      expanded: true,
    });
    expect(minimized.pip).toEqual({
      available: false,
      disabled: true,
      pressed: null,
      label: 'Abrir en Picture-in-Picture',
      icon: 'fa-clone',
      tooltip: 'Picture-in-Picture no está disponible en este navegador.',
    });

    const inactive = windowControlsState({ pipAvailable: true, pipActive: false });
    expect(inactive.minimize).toEqual({ label: 'Minimizar ventana', icon: 'fa-chevron-down' });
    expect(inactive.maximize).toEqual({ label: 'Maximizar ventana', icon: 'fa-expand' });
    expect(inactive.pip.disabled).toBe(false);
    expect(inactive.pip.pressed).toBe(false);
    expect(inactive.pip.label).toBe('Abrir en Picture-in-Picture');
    expect(inactive.pip.icon).toBe('fa-clone');
    expect(inactive.pip.tooltip).toBeNull();

    const active = windowControlsState({ pipAvailable: true, pipActive: true });
    expect(active.pip.disabled).toBe(false);
    expect(active.pip.pressed).toBe(true);
    expect(active.pip.label).toBe('Cerrar Picture-in-Picture');
    expect(active.pip.icon).toBe('fa-window-restore');
    expect(active.pip.tooltip).toBeNull();
    expect(pipButtonState(true, false).label).toBe('Abrir en Picture-in-Picture');
    expect(pipButtonState(false, true).disabled).toBe(true);
  });

  it('mantiene un solo menú abierto a la vez y permite cerrarlo alternando', () => {
    let state = closedMenuState();
    expect(state).toEqual({ launcher: false, window: false, more: false });
    state = toggleMenuState(state, 'window');
    expect(state).toEqual({ launcher: false, window: true, more: false });
    state = toggleMenuState(state, 'launcher');
    expect(state).toEqual({ launcher: true, window: false, more: false });
    state = toggleMenuState(state, 'more');
    expect(state).toEqual({ launcher: false, window: false, more: true });
    state = toggleMenuState(state, 'more');
    expect(state).toEqual({ launcher: false, window: false, more: false });
  });

  it('expone los mínimos de ventana flotante de 640x360', () => {
    expect(MIN_WINDOW_WIDTH).toBe(640);
    expect(MIN_WINDOW_HEIGHT).toBe(360);
  });

  it('windowGeometryState parte sin arrastre y con manejador visible, y cambia con posición, maximizado y minimizado', () => {
    expect(windowGeometryState()).toEqual({ isDragged: false, canDrag: true, resizeHandleVisible: true });
    expect(windowGeometryState({ position: null, maximized: false, minimized: false })).toEqual({
      isDragged: false,
      canDrag: true,
      resizeHandleVisible: true,
    });
    expect(windowGeometryState({ position: { x: 120, y: 90 } })).toEqual({
      isDragged: true,
      canDrag: true,
      resizeHandleVisible: true,
    });
    expect(windowGeometryState({ position: { x: 120, y: 90 }, maximized: true })).toEqual({
      isDragged: false,
      canDrag: false,
      resizeHandleVisible: false,
    });
    expect(windowGeometryState({ position: { x: 120, y: 90 }, minimized: true })).toEqual({
      isDragged: true,
      canDrag: true,
      resizeHandleVisible: false,
    });
    expect(windowGeometryState({ maximized: true })).toEqual({
      isDragged: false,
      canDrag: false,
      resizeHandleVisible: false,
    });
  });

  it('clampWindowPosition acota al viewport con mínimo 0 y máximo viewport menos tamaño', () => {
    const size = { width: 700, height: 420 };
    const viewport = { width: 1200, height: 800 };
    expect(clampWindowPosition({ x: 120, y: 90 }, size, viewport)).toEqual({ x: 120, y: 90 });
    expect(clampWindowPosition({ x: -50, y: -10 }, size, viewport)).toEqual({ x: 0, y: 0 });
    expect(clampWindowPosition({ x: 900, y: 700 }, size, viewport)).toEqual({ x: 500, y: 380 });
    expect(clampWindowPosition({ x: 300.4, y: 199.6 }, size, viewport)).toEqual({ x: 300, y: 200 });
    expect(clampWindowPosition({ x: 100, y: 100 }, { width: 1400, height: 900 }, viewport)).toEqual({ x: 0, y: 0 });
    expect(clampWindowPosition({ x: 3000, y: 2000 }, size, { width: 600, height: 400 })).toEqual({ x: 0, y: 0 });
  });

  it('clampWindowSize respeta mínimos 640x360 y el viewport disponible desde la posición', () => {
    const viewport = { width: 1200, height: 800 };
    expect(clampWindowSize({ width: 800, height: 470 }, { x: 100, y: 80 }, viewport)).toEqual({
      width: 800,
      height: 470,
    });
    expect(clampWindowSize({ width: 300, height: 200 }, { x: 100, y: 80 }, viewport)).toEqual({
      width: 640,
      height: 360,
    });
    expect(clampWindowSize({ width: 2000, height: 2000 }, { x: 100, y: 80 }, viewport)).toEqual({
      width: 1100,
      height: 720,
    });
    expect(clampWindowSize({ width: 800, height: 470 }, { x: 0, y: 0 }, { width: 500, height: 300 })).toEqual({
      width: 500,
      height: 300,
    });
    expect(clampWindowSize({ width: 800.4, height: 470.6 }, { x: -40, y: -20 }, viewport)).toEqual({
      width: 800,
      height: 471,
    });
  });
});
