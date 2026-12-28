import { Routes } from '@angular/router';

/** Rutas de la aplicación Angular: Intents (walking skeleton), Pipeline, Documento, Actividad, Aprobaciones y Diseño. */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'intents' },
  {
    path: 'intents',
    loadComponent: () =>
      import('./intents/intents-view/intents-view.component').then((module) => module.IntentsViewComponent),
  },
  {
    path: 'live',
    loadComponent: () =>
      import('./live/live-view/live-view.component').then((module) => module.LiveViewComponent),
  },
  {
    path: 'pipeline',
    loadComponent: () =>
      import('./pipeline/pipeline-view/pipeline-view.component').then((module) => module.PipelineViewComponent),
  },
  {
    path: 'codekb',
    loadComponent: () =>
      import('./codekb/codekb-view/codekb-view.component').then((module) => module.CodekbViewComponent),
  },
  {
    path: 'document',
    loadComponent: () =>
      import('./document/document-viewer/document-viewer.component').then((module) => module.DocumentViewerComponent),
  },
  {
    path: 'workspace',
    loadComponent: () =>
      import('./workspace/workspace-view/workspace-view.component').then((m) => m.WorkspaceViewComponent),
  },
  {
    path: 'activity',
    loadComponent: () =>
      import('./activity/activity-view/activity-view.component').then((module) => module.ActivityViewComponent),
  },
  {
    path: 'approvals',
    loadComponent: () =>
      import('./approvals/approvals-view/approvals-view.component').then((module) => module.ApprovalsViewComponent),
  },
  {
    path: 'design',
    loadComponent: () =>
      import('./pre-construction/design-view/design-view.component').then((module) => module.DesignViewComponent),
  },
  {
    path: 'project',
    loadComponent: () =>
      import('./project/project-picker/project-picker.component').then((m) => m.ProjectPickerComponent),
  },
  {
    path: 'terminal',
    canDeactivate: [(component: { canDeactivate(): boolean }) => component.canDeactivate()],
    loadComponent: () =>
      import('./terminal/terminal-view/terminal-view.component').then((m) => m.TerminalViewComponent),
  },
  { path: 'ai', pathMatch: 'full', redirectTo: '/intents?assistant=1' },
  { path: '**', redirectTo: 'intents' },
];
