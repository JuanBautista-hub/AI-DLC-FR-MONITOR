import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';

import { ViewerDataService } from '../../intents/services/viewer-data.service';
import { AiActionsService } from '../../ai/ai-actions.service';
import { VersionHistoryClient } from '../services/version-history-client.service';
import { ToolsPanelComponent } from './tools-panel.component';
import {
  canCompareSelections,
  isCurrentSelectionRequest,
  isSelectableArtifact,
  quickQueryIsAccepted,
} from './tools-panel.models';

describe('ToolsPanelComponent', () => {
  let fixture: ComponentFixture<ToolsPanelComponent>;
  const data = {
    getIntentState: jasmine.createSpy().and.returnValue(of({ id: 'demo', stages: [], activeStage: '' })),
    getStageFiles: jasmine.createSpy().and.returnValue(of([])),
  };
  const histories = {
    history: jasmine.createSpy().and.returnValue(of({ branch: null, versions: [], meta: {} })),
  };
  const ai = {
    notice: () => '',
    active: () => false,
    pendingIntent: () => null,
    requestQuickQuery: jasmine.createSpy().and.returnValue(true),
  };

  beforeEach(async () => {
    histories.history.and.returnValue(of({ branch: null, versions: [], meta: {} }));
    data.getIntentState.and.returnValue(of({ id: 'demo', stages: [], activeStage: '' }));
    data.getStageFiles.and.returnValue(of([]));
    ai.requestQuickQuery.and.returnValue(true);
    await TestBed.configureTestingModule({
      imports: [ToolsPanelComponent],
      providers: [
        { provide: ViewerDataService, useValue: data },
        { provide: VersionHistoryClient, useValue: histories },
        { provide: AiActionsService, useValue: ai },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ToolsPanelComponent);
    fixture.componentRef.setInput('intent', 'demo');
    fixture.componentRef.setInput('path', 'spaces/default/intents/demo/overview.md');
    fixture.detectChanges();
  });

  it('renderiza el panel con contexto accesible', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="tools-panel"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('demo');
  });

  it('requiere las dos revisiones antes de confirmar', () => {
    expect(fixture.nativeElement.querySelector('[data-testid="compare-confirm"]').disabled).toBeTrue();
  });

  it('distingue la rama confirmada null', () => {
    expect(fixture.nativeElement.textContent).toContain('Sin repositorio Git');
  });

  it('presenta errores de historial sin borrar el contexto del intent', () => {
    histories.history.and.returnValue({
      pipe: () => ({
        subscribe: ({ error }: { error: (error: Error) => void }) => error(new Error('<b>fallo</b>')),
      }),
    });
    fixture.componentInstance.ngOnChanges();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('demo');
    expect(fixture.nativeElement.textContent).toContain('<b>fallo</b>');
  });

  it('no habilita comparar con solo una revisión', () => {
    fixture.componentInstance.baseVersion.set({ id: 'v1', revision: 'r1', commit: 'c1' });
    expect(fixture.componentInstance.canCompare()).toBeFalse();
  });

  it('acepta solo destinos devueltos por los archivos de etapa', () => {
    fixture.componentInstance.candidates.set([
      {
        id: 'construction:test',
        name: 'test',
        phase: 'construction',
        status: 'completed',
        active: false,
        live: false,
        artifacts: [],
        action: '',
      },
    ]);
    data.getStageFiles.and.returnValue(
      of([
        {
          id: 'aidlc/demo.md',
          name: 'demo.md',
          unit: 'U',
          path: 'aidlc/demo.md',
          size: 1,
          mtimeMs: 1,
          kind: 'markdown',
          readable: true,
        },
        {
          id: 'outside.md',
          name: 'outside.md',
          unit: '',
          path: '../outside.md',
          size: 1,
          mtimeMs: 1,
          kind: 'markdown',
          readable: true,
        },
      ]),
    );
    fixture.componentInstance.selectedStageId.set('construction:test');
    fixture.componentInstance.loadSelectedStage();
    expect(fixture.componentInstance.artifacts().map(({ path }) => path)).toEqual(['aidlc/demo.md']);
  });

  it('emite rutas y versiones seleccionadas explícitamente al confirmar', () => {
    const component = fixture.componentInstance;
    const base = { id: 'base-id', revision: 'base-rev', commit: 'base-commit' };
    const target = { id: 'target-id', revision: 'target-rev', commit: 'target-commit' };
    component.baseVersion.set(base);
    component.targetPath.set('aidlc/target.md');
    component.targetVersion.set(target);
    let selection: unknown;
    component.compare.subscribe((value) => (selection = value));
    component.confirmCompare();
    expect(selection).toEqual({
      base: { path: 'aidlc/spaces/default/intents/demo/overview.md', version: base },
      target: { path: 'aidlc/target.md', version: target },
    });
  });

  it('abre el asistente con una consulta precargada y no la envía', () => {
    fixture.componentInstance.requestQuickQuery('Explicar este artefacto', null);
    expect(ai.requestQuickQuery).toHaveBeenCalledWith('Explicar este artefacto', null);
    expect(fixture.componentInstance.aiNotice()).toContain('revísala');
  });

  it('habilita comparación solo con las dos identidades explícitas', () => {
    expect(canCompareSelections('base.md', 'base-v1', 'target.md', 'target-v2')).toBeTrue();
    expect(canCompareSelections('base.md', 'base-v1', 'target.md', '')).toBeFalse();
  });

  it('acepta solo artefactos legibles bajo aidlc', () => {
    expect(isSelectableArtifact({ readable: true, path: 'aidlc/x.md' })).toBeTrue();
    expect(isSelectableArtifact({ readable: true, path: '../x.md' })).toBeFalse();
  });

  it('rechaza resultados de solicitudes obsoletas o de otra ruta', () => {
    expect(isCurrentSelectionRequest(2, 2, 'aidlc/a.md', 'aidlc/a.md')).toBeTrue();
    expect(isCurrentSelectionRequest(1, 2, 'aidlc/a.md', 'aidlc/a.md')).toBeFalse();
    expect(isCurrentSelectionRequest(2, 2, 'aidlc/b.md', 'aidlc/a.md')).toBeFalse();
  });

  it('acepta consultas rápidas solo si el asistente no tiene una solicitud pendiente', () => {
    expect(quickQueryIsAccepted(false)).toBeTrue();
    expect(quickQueryIsAccepted(true)).toBeFalse();
  });
});
