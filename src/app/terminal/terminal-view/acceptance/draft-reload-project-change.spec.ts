import { setupTerminalView } from './terminal-acceptance.harness';
import { DRAFT_STORAGE_KEY } from '../terminal-file.models';

describe('aceptación: protección de borradores al recargar o cambiar de proyecto', () => {
  afterEach(() => localStorage.removeItem(DRAFT_STORAGE_KEY));

  it('advierte al recargar con un borrador y lo conserva localmente al rechazar un cambio externo de proyecto', async () => {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    const { fixture, http } = await setupTerminalView();
    fixture.detectChanges();
    http.expectOne('/api/overview?edited=1').flush({ token: 'local', project: 'anterior', editedFiles: [] });
    const component = fixture.componentInstance;
    const editor = component['editor'];
    editor.load({ path: 'notas.md', content: 'original', version: '1' });
    const clean = new Event('beforeunload', { cancelable: true });
    component['warnBeforeUnload'](clean);
    expect(clean.defaultPrevented).toBeFalse();
    editor.text = 'borrador durable';
    const dirty = new Event('beforeunload', { cancelable: true });
    component['warnBeforeUnload'](dirty);
    expect(dirty.defaultPrevented).toBeTrue();
    spyOn(window, 'confirm').and.returnValue(false);
    component['refreshOverview']();
    http.expectOne('/api/overview?edited=1').flush({ token: 'nuevo', project: 'nuevo', editedFiles: [] });
    fixture.detectChanges();
    expect(component['project']).toBe('anterior');
    expect(editor.text).toBe('borrador durable');
    expect(JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY)!)).toEqual(
      jasmine.objectContaining({
        project: 'anterior',
        path: 'notas.md',
        content: 'borrador durable',
        baseContent: 'original',
        version: '1',
      }),
    );
    expect(fixture.nativeElement.querySelector('[data-testid="draft-recovery"]')).not.toBeNull();
    fixture.destroy();
  });
});
