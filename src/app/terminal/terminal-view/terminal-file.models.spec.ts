import {
  allowedTransitionActions,
  createStoredDraft,
  parseStoredDraft,
  recordAgentEdit,
  type AgentFile,
  FileEditor,
  FileTabs,
} from './terminal-file.models';

describe('pestañas de archivos', () => {
  it('abre rutas únicas, selecciona y conserva las demás al cerrar', () => {
    const tabs = new FileTabs();
    tabs.open('a.md');
    tabs.open('b.md');
    tabs.open('a.md');
    expect(tabs.paths).toEqual(['a.md', 'b.md']);
    expect(tabs.active).toBe('a.md');
    tabs.close('a.md');
    expect(tabs.paths).toEqual(['b.md']);
    expect(tabs.active).toBe('b.md');
  });
  it('ignora rutas vacías o inexistentes', () => {
    const tabs = new FileTabs();
    tabs.open('');
    tabs.close('ausente');
    expect(tabs.paths).toEqual([]);
    expect(tabs.active).toBe('');
  });
});

describe('editor de la terminal', () => {
  const original = { path: 'a.md', version: '1', content: 'base' };
  function setup() {
    const editor = new FileEditor();
    editor.load(original);
    editor.text = 'local';
    return editor;
  }
  it('detecta modificaciones locales', () => expect(setup().dirty).toBeTrue());
  it('permite cancelar la navegación', () => {
    const editor = setup();
    editor.check('b.md', '1');
    editor.cancel();
    expect(editor.current).toEqual(original);
    expect(editor.text).toBe('local');
  });
  it('bloquea la escritura directa en conflicto', () => {
    const editor = setup();
    editor.check('b.md', '2');
    expect(editor.choices).not.toContain('save');
  });
  it('conserva el borrador ante un error', async () => {
    const editor = setup();
    await editor.run(async () => {
      throw new Error('error de disco');
    });
    expect(editor.error).toContain('error de disco');
    expect(editor.dirty).toBeTrue();
  });
  it('limpia el indicador tras guardar', () => {
    const editor = setup();
    editor.load({ ...original, content: 'local', version: '2' });
    expect(editor.dirty).toBeFalse();
  });
});

describe('archivo de terminal', () => {
  it('permite cambiar sin preguntar cuando no hay cambios locales', () => {
    expect(allowedTransitionActions(false, true)).toEqual(['continue']);
  });

  it('ofrece guardar, descartar y cancelar sin cambio externo', () => {
    expect(allowedTransitionActions(true, false)).toEqual(['save', 'discard', 'cancel']);
  });

  it('impide guardar directamente cuando hay cambio externo', () => {
    expect(allowedTransitionActions(true, true)).toEqual(['reload', 'save-copy', 'cancel']);
  });

  it('registra eventos de edición y los ordena por fecha', () => {
    const files: readonly AgentFile[] = [{ path: 'a.md', editedAt: 1 }];
    expect(recordAgentEdit(files, 'b.ts', 2)).toEqual([
      { path: 'b.ts', editedAt: 2 },
      { path: 'a.md', editedAt: 1 },
    ]);
  });

  it('actualiza una ruta existente sin duplicarla', () => {
    const files: readonly AgentFile[] = [{ path: 'a.md', editedAt: 1 }];
    expect(recordAgentEdit(files, 'a.md', 3)).toEqual([{ path: 'a.md', editedAt: 3 }]);
  });

  it('ignora rutas vacías', () => {
    expect(recordAgentEdit([], '', 1)).toEqual([]);
  });

  it('serializa y valida una copia local de borrador', () => {
    const file = { path: 'notas.md', content: 'original', version: '1' };
    expect(createStoredDraft('', file, 'cambio')).toBeNull();
    expect(createStoredDraft('p', file, 'original')).toBeNull();
    const draft = createStoredDraft('p', file, 'cambio');
    expect(draft).toEqual({
      project: 'p',
      path: 'notas.md',
      content: 'cambio',
      baseContent: 'original',
      version: '1',
    });
    expect(parseStoredDraft(JSON.stringify(draft))).toEqual(draft);
    expect(parseStoredDraft('no-json')).toBeNull();
    expect(parseStoredDraft('{}')).toBeNull();
  });
});
