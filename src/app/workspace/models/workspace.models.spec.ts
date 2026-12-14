import { slugifyHeading, type Section } from './workspace.models';

describe('workspace.models', () => {
  it('slugifica títulos con acentos y espacios', () => {
    expect(slugifyHeading('Título de Sección')).toBe('titulo-de-seccion');
  });

  it('elimina signos y recorta guiones', () => {
    expect(slugifyHeading('¿Qué es AI-DLC?')).toBe('que-es-ai-dlc');
  });

  it('usa un id por defecto cuando el título no aporta caracteres', () => {
    expect(slugifyHeading('***')).toBe('seccion');
  });

  it('expone la forma de Section', () => {
    const section: Section = { id: 'a', title: 'A', level: 1, line: 1 };
    expect(section.level).toBe(1);
  });
});
