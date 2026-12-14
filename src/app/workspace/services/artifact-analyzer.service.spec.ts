import { TestBed } from '@angular/core/testing';

import { ArtifactAnalyzerService } from './artifact-analyzer.service';

describe('ArtifactAnalyzerService', () => {
  let service: ArtifactAnalyzerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ArtifactAnalyzerService);
  });

  it('lista encabezados H1–H6 con su nivel y línea', () => {
    const sections = service.headings('# Uno\n\ntexto\n\n### Tres');
    expect(sections.length).toBe(2);
    expect(sections[0]).toEqual({ id: 'uno', title: 'Uno', level: 1, line: 1 });
    expect(sections[1].level).toBe(3);
    expect(sections[1].line).toBe(5);
  });

  it('devuelve vacío cuando no hay encabezados', () => {
    expect(service.headings('solo texto')).toEqual([]);
  });

  it('deduplica ids repetidos', () => {
    const sections = service.headings('## A\n\n## A');
    expect(sections.map((s) => s.id)).toEqual(['a', 'a-1']);
  });

  it('ignora encabezados dentro de bloques de código y citas', () => {
    const sections = service.headings('```\n# no\n```\n\n> # tampoco\n\n# sí');
    expect(sections.map((s) => s.title)).toEqual(['sí']);
  });

  it('analiza y cuenta marcas válidas e inválidas con líneas de origen', () => {
    const result = service.analyze('# Uno\n<!-- INVARIANT: regla -->\n<!-- INVARIANT: -->', '1');
    expect(result.invariantCount).toBe(2);
    expect(result.invariants.map(({ line, valid }) => ({ line, valid }))).toEqual([
      { line: 2, valid: true },
      { line: 3, valid: false },
    ]);
    expect(result.invariants[1].reason).toContain('texto vacío');
  });

  it('devuelve análisis vacío para un documento sin marcas ni tareas', () => {
    const result = service.analyze('texto corriente', '1');
    expect(result.invariantCount).toBe(0);
    expect(result.invariants).toEqual([]);
    expect(result.tasks).toEqual([]);
  });

  it('analiza tareas pendientes y completas, e ignora ejemplos de cercas de código', () => {
    const result = service.analyze(
      '- [ ] pendiente\n- [x] completa\n```md\n- [ ] ejemplo\n<!-- INVARIANT: ejemplo -->\n```',
      '1',
    );
    expect(result.tasks.map(({ text, checked, line }) => ({ text, checked, line }))).toEqual([
      { text: 'pendiente', checked: false, line: 1 },
      { text: 'completa', checked: true, line: 2 },
    ]);
    expect(result.invariantCount).toBe(0);
  });

  it('delimita una marca multilínea y una no cerrada hasta EOF', () => {
    const result = service.analyze('<!-- INVARIANT: multilínea\nfin -->\n<!-- INVARIANT: abierta', '1');
    expect(result.invariants.map(({ line, endLine, valid }) => ({ line, endLine, valid }))).toEqual([
      { line: 1, endLine: 2, valid: false },
      { line: 3, endLine: 3, valid: false },
    ]);
    expect(result.invariants[0].reason).toContain('multilínea');
    expect(result.invariants[1].reason).toContain('cierre');
  });

  it('separa aperturas repetidas en una línea y asigna identidades por revisión', () => {
    const first = service.analyze('<!-- INVARIANT: a --><!-- INVARIANT: b -->', 'r1');
    const second = service.analyze('<!-- INVARIANT: a --><!-- INVARIANT: b -->', 'r2');
    expect(first.invariants.length).toBe(2);
    expect(first.invariants.every((mark) => !mark.valid)).toBeTrue();
    expect(first.invariants.map((mark) => mark.id)).not.toEqual(second.invariants.map((mark) => mark.id));
  });

  it('filtra pendientes e invariantes y aplica la intersección AND por línea', () => {
    const result = service.analyze('- [ ] <!-- INVARIANT: -->\n- [ ] solo tarea\n<!-- INVARIANT: solo marca -->', '1');
    expect(service.filterLines(result, { pendingTasks: true, invariants: false })).toEqual([1, 2]);
    expect(service.filterLines(result, { pendingTasks: false, invariants: true })).toEqual([1, 3]);
    expect(service.filterLines(result, { pendingTasks: true, invariants: true })).toEqual([1]);
  });

  it('usa coincidencias vacías cuando no hay una misma línea en ambos filtros', () => {
    const result = service.analyze('- [ ] tarea\n<!-- INVARIANT: marca -->', '1');
    expect(service.filterLines(result, { pendingTasks: true, invariants: true })).toEqual([]);
  });
});
