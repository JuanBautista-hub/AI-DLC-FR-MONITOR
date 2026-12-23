import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { CliLaunchProblemError, CliLaunchService } from './cli-launch.service';

describe('CliLaunchService', () => {
  let service: CliLaunchService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CliLaunchService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('carga y adapta el catálogo de runners', () => {
    let runners: unknown;
    service.getRunners().subscribe((value) => (runners = value));
    http.expectOne('/api/cli/runners').flush({
      runners: [
        { id: 'feature', label: 'Feature', description: 'Nueva funcionalidad', kind: 'scope' },
        { id: 'compose', label: 'Compose', description: 'Plan a medida', kind: 'compose' },
        { id: '', label: 'Ignorado' },
        null,
      ],
    });
    expect(runners).toEqual([
      { id: 'feature', label: 'Feature', description: 'Nueva funcionalidad', kind: 'scope' },
      { id: 'compose', label: 'Compose', description: 'Plan a medida', kind: 'compose' },
    ]);
  });

  it('envía la vista previa, copia y envío con el runner y la acción correctos', () => {
    const responses: string[] = [];
    service.preview('feature', 'Crear algo').subscribe((response) => responses.push(response.command));
    const preview = http.expectOne('/api/cli/launch');
    expect(preview.request.method).toBe('POST');
    expect(preview.request.body).toEqual({ runnerId: 'feature', description: 'Crear algo', action: 'preview' });
    preview.flush({
      ok: true,
      command: '/aidlc --scope feature "Crear algo"',
      sent: false,
      runner: { id: 'feature', label: 'Feature', description: '', kind: 'scope' },
    });

    service.send('bugfix', 'Arreglar esto').subscribe((response) => responses.push(response.command));
    const send = http.expectOne('/api/cli/launch');
    expect(send.request.body).toEqual({ runnerId: 'bugfix', description: 'Arreglar esto', action: 'send' });
    send.flush({
      ok: true,
      command: '/aidlc --scope bugfix "Arreglar esto"',
      sent: true,
      runner: { id: 'bugfix', label: 'Bugfix', description: '', kind: 'scope' },
    });

    expect(responses).toEqual(['/aidlc --scope feature "Crear algo"', '/aidlc --scope bugfix "Arreglar esto"']);
  });

  it('traduce errores RFC 9457 y consulta el estado de la terminal', () => {
    let problem: CliLaunchProblemError | undefined;
    service.send('feature', 'x').subscribe({ error: (error) => (problem = error as CliLaunchProblemError) });
    const request = http.expectOne('/api/cli/launch');
    request.flush(
      { type: '/problems/terminal-not-running', title: 'Terminal del agente detenida', detail: 'Inícicia la terminal' },
      { status: 409, statusText: 'Conflict' },
    );
    expect(problem instanceof CliLaunchProblemError).toBeTrue();
    expect(problem?.problem.status).toBe(409);
    expect(problem?.problem.detail).toBe('Inícicia la terminal');

    let info: unknown;
    service.terminalInfo().subscribe((value) => (info = value));
    http.expectOne('/api/agent').flush({ info: { available: true, running: true, cwd: 'C:/proyecto' } });
    expect(info).toEqual({ available: true, running: true, cwd: 'C:/proyecto', ptyError: '' });
  });
});
