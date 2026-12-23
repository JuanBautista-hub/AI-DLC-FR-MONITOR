import {
  adaptCodekbFile,
  adaptCodekbIndex,
  codekbCategoryIcon,
  codekbIndexStatus,
  emptyCodekbIndex,
  filterCodekbDocuments,
  formatCodekbDate,
  formatCodekbSize,
  groupCodekbDocuments,
  relatedCodekbDocuments,
  scopeKindLabel,
  type CodekbDocument,
} from './codekb.models';

function doc(overrides: Partial<CodekbDocument> & { path: string }): CodekbDocument {
  return {
    name: overrides.path.split('/').pop() ?? overrides.path,
    title: overrides.path,
    size: 1024,
    mtimeMs: Date.UTC(2026, 11, 19),
    category: 'other',
    categoryLabel: 'Otros documentos',
    order: 90,
    headings: [],
    ...overrides,
  };
}

describe('codekb.models', () => {
  it('adapta dinámicamente proyectos, documentos y metadatos de run', () => {
    const index = adaptCodekbIndex({
      space: 'default',
      codekbRoot: 'spaces/default/codekb',
      activeProject: 'alpha',
      projects: [
        {
          id: 'alpha',
          name: 'Alpha',
          documents: [
            {
              path: 'custom-guide.md',
              title: 'Guía propia',
              size: 2048,
              mtimeMs: 10,
              category: 'other',
              categoryLabel: 'Otros documentos',
              order: 90,
              headings: [{ level: 2, text: 'Detalle', id: 'detalle' }],
            },
            null,
          ],
          run: {
            date: '2026-12-19',
            commit: '1aeef5df0b428f2be008e7c24b2efd230ae7106e',
            scopeKind: 'partial',
            analyzedPaths: 3,
            shallowPaths: 5,
            sourcePath: 'timestamp.md',
          },
          updatedAt: 10,
        },
        null,
      ],
    });

    expect(index.projects.length).toBe(1);
    expect(index.projects[0].documents.length).toBe(1);
    expect(index.projects[0].documents[0].title).toBe('Guía propia');
    expect(index.projects[0].documents[0].headings[0].id).toBe('detalle');
    expect(index.projects[0].run?.shortCommit).toBe('1aeef5d');
    expect(index.projects[0].run?.analyzedPaths).toBe(3);
    expect(codekbIndexStatus(index)).toBe('success');
    expect(codekbIndexStatus(emptyCodekbIndex())).toBe('empty');
  });

  it('adapta un archivo y tolera respuestas incompletas', () => {
    const file = adaptCodekbFile({ content: '# Hola\n\nTexto', size: 12 }, 'alpha', 'notes/hola.md');
    expect(file.path).toBe('notes/hola.md');
    expect(file.name).toBe('hola.md');
    expect(file.title).toBe('hola.md');
    expect(file.content).toContain('Texto');
    expect(adaptCodekbFile(null, 'alpha', 'vacío.md').content).toBe('');
  });

  it('agrupa por categoría dinámica respetando el orden de la API', () => {
    const groups = groupCodekbDocuments([
      doc({ path: 'b.md', category: 'architecture', categoryLabel: 'Arquitectura', order: 20 }),
      doc({ path: 'c.md', category: 'custom', categoryLabel: 'Equipo', order: 15 }),
      doc({ path: 'a.md', category: 'architecture', categoryLabel: 'Arquitectura', order: 20 }),
    ]);

    expect(groups.map((group) => group.label)).toEqual(['Equipo', 'Arquitectura']);
    expect(groups[1].documents.map((item) => item.path)).toEqual(['b.md', 'a.md']);
  });

  it('filtra por título, ruta y encabezados sin distinguir mayúsculas', () => {
    const documents = [
      doc({
        path: 'notes/extra.md',
        title: 'Notas',
        headings: [{ level: 2, text: 'Modelo de datos', id: 'modelo-de-datos' }],
      }),
      doc({ path: 'business-overview.md', title: 'Business Overview', categoryLabel: 'Visión' }),
    ];

    expect(filterCodekbDocuments(documents, '  overview ').map((item) => item.path)).toEqual(['business-overview.md']);
    expect(filterCodekbDocuments(documents, 'modelo').map((item) => item.path)).toEqual(['notes/extra.md']);
    expect(filterCodekbDocuments(documents, 'notes/').length).toBe(1);
    expect(filterCodekbDocuments(documents, 'zzz')).toEqual([]);
    expect(filterCodekbDocuments(documents, '').length).toBe(2);
  });

  it('prioriza documentos relacionados de la misma categoría', () => {
    const documents = [
      doc({ path: 'current.md', category: 'architecture', order: 20 }),
      doc({ path: 'other.md', category: 'other', order: 90 }),
      doc({ path: 'same.md', category: 'architecture', order: 30 }),
    ];
    expect(relatedCodekbDocuments(documents, 'current.md').map((item) => item.path)).toEqual(['same.md', 'other.md']);
  });

  it('formatea fechas, tamaños, alcance e iconos con valores dinámicos', () => {
    expect(formatCodekbDate('2026-12-19')).toContain('2026');
    expect(formatCodekbDate(Date.UTC(2026, 11, 19))).toContain('2026');
    expect(formatCodekbDate('')).toBe('');
    expect(formatCodekbSize(0)).toBe('—');
    expect(formatCodekbSize(2048)).toBe('2.0 KB');
    expect(scopeKindLabel('partial')).toBe('Parcial');
    expect(scopeKindLabel('full')).toBe('Completo');
    expect(scopeKindLabel('custom')).toBe('Custom');
    expect(codekbCategoryIcon('vision')).toContain('fa-lightbulb');
    expect(codekbCategoryIcon('desconocida')).toContain('fa-file-lines');
  });
});
