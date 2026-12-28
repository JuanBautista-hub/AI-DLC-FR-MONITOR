import {
  applyLiveEvent,
  detailFor,
  editDiffLines,
  EMPTY_LIVE_STATE,
  filesFromSteps,
  patchLines,
  type LiveStep,
  type LiveState,
} from './live.models';

function step(overrides: Partial<LiveStep>): LiveStep {
  return {
    id: 'step-1',
    callId: 'step-1',
    sessionId: 's',
    agent: 'opencode',
    kind: 'tool',
    tool: 'write',
    label: 'Escribir archivo',
    status: 'running',
    startedAt: '2026-12-25T10:00:00.000Z',
    order: 1,
    ...overrides,
  };
}

describe('live.models', () => {
  it('aplica eventos incrementales al estado en vivo', () => {
    const write = step({ id: 'c1', callId: 'c1', path: 'src/a.ts', operation: 'write', content: 'uno\ndos' });
    let state: LiveState = applyLiveEvent(EMPTY_LIVE_STATE, { type: 'step', step: write });
    expect(state.steps.length).toBe(1);

    state = applyLiveEvent(state, { type: 'step', step: { ...write, status: 'done', content: 'uno\ndos\ntres' } });
    expect(state.steps.length).toBe(1);
    expect(state.steps[0].status).toBe('done');

    state = applyLiveEvent(state, {
      type: 'assistant',
      assistant: {
        id: 'm1:p1',
        sessionId: 's',
        messageId: 'm1',
        partId: 'p1',
        text: 'Hola',
        streaming: true,
        updatedAt: '2026-12-25T10:00:01.000Z',
      },
    });
    state = applyLiveEvent(state, {
      type: 'assistant',
      assistant: {
        id: 'm1:p1',
        sessionId: 's',
        messageId: 'm1',
        partId: 'p1',
        text: 'Hola mundo',
        streaming: false,
        updatedAt: '2026-12-25T10:00:02.000Z',
      },
    });
    expect(state.assistant.length).toBe(1);
    expect(state.assistant[0].text).toBe('Hola mundo');

    state = applyLiveEvent(state, { type: 'todos', todos: [{ content: 'Plan', status: 'pending' }] });
    expect(state.todos.length).toBe(1);
    state = applyLiveEvent(state, { type: 'clear' });
    expect(state.steps.length).toBe(0);
    expect(state.todos.length).toBe(0);
  });

  it('resume los archivos tocados con el cambio más reciente primero', () => {
    const steps: LiveStep[] = [
      step({ id: 'a1', order: 1, path: 'src/a.ts', operation: 'write', content: 'uno', status: 'done' }),
      step({ id: 'b1', order: 2, path: 'src/b.ts', operation: 'edit', oldString: 'x', newString: 'y', status: 'done' }),
      step({
        id: 'a2',
        order: 3,
        path: 'src/a.ts',
        operation: 'edit',
        oldString: 'uno',
        newString: 'uno\ndos',
        status: 'running',
      }),
    ];
    const files = filesFromSteps(steps);
    expect(files.map((file) => file.path)).toEqual(['src/a.ts', 'src/b.ts']);
    expect(files[0].operation).toBe('edit');
    expect(files[0].status).toBe('running');
    expect(files[0].count).toBe(2);
    expect(files[0].lines).toBe(2);
  });

  it('construye diferencias legibles y vistas de detalle por operación', () => {
    const diff = editDiffLines('a\nb\nc', 'a\nB\nc');
    expect(diff.map((line) => line.kind)).toEqual(['same', 'del', 'add', 'same']);
    expect(diff[1].oldN).toBe(2);
    expect(diff[2].newN).toBe(2);

    const patch = patchLines('*** Update File: x.ts\n@@\n-uno\n+dos');
    expect(patch.map((line) => line.kind)).toEqual(['header', 'header', 'del', 'add']);

    const write = detailFor(step({ path: 'src/a.ts', operation: 'write', content: 'uno\ndos' }));
    expect(write?.mode).toBe('write');
    expect(write?.badge).toBe('ESCRIBIENDO ARCHIVO');
    expect(write?.lines?.lines.length).toBe(2);

    const edit = detailFor(
      step({ path: 'src/a.ts', operation: 'edit', oldString: 'a', newString: 'b', status: 'done' }),
    );
    expect(edit?.mode).toBe('edit');
    expect(edit?.badge).toBe('EDICIÓN APLICADA');

    const command = detailFor(
      step({ tool: 'bash', operation: 'command', command: 'npm test', output: 'ok', status: 'done' }),
    );
    expect(command?.mode).toBe('command');
    expect(command?.command).toBe('npm test');

    const user = detailFor(step({ kind: 'user', tool: 'user', text: 'haz esto', status: 'info' }));
    expect(user?.mode).toBe('text');
    expect(user?.text).toBe('haz esto');
  });
});
