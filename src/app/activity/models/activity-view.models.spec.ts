import {
  MAX_TOASTS,
  adaptActivity,
  adaptNotifications,
  activityFromViewerEvent,
  activityViewStatus,
  dismissToast,
  eventLevel,
  formatActivityTime,
  prependActivity,
  pushToast,
  toastAriaRole,
  toastForActivity,
  toastFromViewerEvent,
  toastIcon,
  visibleToasts,
  type ActivityEventView,
  type ToastMessage,
} from './activity-view.models';

function event(id: string, name: string, stage = 'code-generation'): ActivityEventView {
  return {
    id,
    timestamp: '2026-12-05T10:00:00.000Z',
    event: name,
    stage,
    actor: 'developer-agent',
  };
}

describe('activity-view models', () => {
  describe('adaptActivity', () => {
    it('adapta los eventos legibles y conserva actor y hora', () => {
      const feed = adaptActivity([
        {
          id: 'a1',
          timestamp: '2026-12-05T10:00:00.000Z',
          event: 'STAGE_COMPLETED',
          stage: 'code-generation',
          actor: 'developer-agent',
        },
      ]);

      expect(feed.events.length).toBe(1);
      expect(feed.events[0].actor).toBe('developer-agent');
      expect(feed.dropped).toBe(0);
      expect(activityViewStatus(feed)).toBe('success');
    });

    it('omite los eventos ilegibles y marca el feed como parcial', () => {
      const feed = adaptActivity([
        { id: 'roto', timestamp: '', event: '' },
        { id: 'a1', timestamp: '2026-12-05T10:00:00.000Z', event: 'STAGE_COMPLETED' },
      ]);

      expect(feed.events.length).toBe(1);
      expect(feed.dropped).toBe(1);
      expect(activityViewStatus(feed)).toBe('partial');
    });

    it('devuelve un feed vacío cuando no hay eventos', () => {
      expect(activityViewStatus(adaptActivity([]))).toBe('empty');
      expect(activityViewStatus(adaptActivity(null))).toBe('empty');
    });

    it('adapta la lista plana de ActivityEventView que declara C1', () => {
      const feed = adaptActivity([
        {
          id: 'a1',
          timestamp: '2026-12-06T10:00:00Z',
          event: 'STAGE_COMPLETED',
          stage: 'code-generation',
          actor: 'aidlc-developer-agent',
        },
      ]);

      expect(feed.events.length).toBe(1);
      expect(feed.dropped).toBe(0);
      expect(feed.events[0]).toEqual({
        id: 'a1',
        timestamp: '2026-12-06T10:00:00Z',
        event: 'STAGE_COMPLETED',
        stage: 'code-generation',
        actor: 'aidlc-developer-agent',
      });
    });

    it('conserva la forma del feed con los cinco campos de ActivityEventView', () => {
      const feed = adaptActivity([
        {
          id: 'a1',
          timestamp: '2026-12-06T10:00:00Z',
          event: 'STAGE_COMPLETED',
          stage: 'code-generation',
          actor: 'aidlc-developer-agent',
        },
      ]);

      expect(Object.keys(feed.events[0]).sort()).toEqual([
        'actor',
        'event',
        'id',
        'stage',
        'timestamp',
      ]);
    });
  });

  describe('adaptNotifications', () => {
    it('adapta las notificaciones del backend existente', () => {
      const feed = adaptNotifications({
        notifications: [
          {
            id: 'n1',
            message: 'Plan aprobado',
            time: '2026-12-05T10:00:00.000Z',
            source: 'aidlc',
          },
          { id: 'n2', message: '', time: '' },
        ],
      });

      expect(feed.events.length).toBe(1);
      expect(feed.events[0].event).toBe('Plan aprobado');
      expect(feed.events[0].actor).toBe('aidlc');
      expect(feed.dropped).toBe(1);
    });
  });

  describe('formatActivityTime', () => {
    it('extrae la hora del timestamp ISO', () => {
      expect(formatActivityTime('2026-12-05T10:05:09.000Z')).toBe('10:05:09');
    });

    it('devuelve cadena vacía para un timestamp ilegible', () => {
      expect(formatActivityTime('no-es-fecha')).toBe('');
    });
  });

  describe('activityFromViewerEvent', () => {
    it('adapta un evento SSE plano', () => {
      const activity = activityFromViewerEvent({
        type: 'sync',
        id: 'a2',
        timestamp: '2026-12-05T10:10:00.000Z',
        event: 'REVIEW_REQUESTED',
        stage: 'code-generation',
        actor: 'architect-agent',
      });

      expect(activity?.id).toBe('a2');
      expect(activity?.actor).toBe('architect-agent');
    });

    it('adapta la notificación anidada del backend', () => {
      const activity = activityFromViewerEvent({
        type: 'notify',
        notification: {
          id: 'n1',
          message: 'Aprobación pendiente: code-generation',
          level: 'warning',
          time: '2026-12-05T10:15:00.000Z',
          source: 'aidlc',
        },
      });

      expect(activity?.event).toContain('Aprobación pendiente');
      expect(activity?.actor).toBe('aidlc');
    });

    it('ignora un evento sin timestamp legible', () => {
      expect(activityFromViewerEvent({ type: 'sync' })).toBeNull();
    });
  });

  describe('prependActivity', () => {
    it('antepone el evento nuevo y evita duplicados', () => {
      const next = prependActivity([event('a1', 'STAGE_COMPLETED')], event('a1', 'STAGE_COMPLETED'));
      expect(next.length).toBe(1);
    });

    it('respeta el tope de memoria', () => {
      const next = prependActivity([event('a1', 'STAGE_COMPLETED')], event('a2', 'REVIEW_REQUESTED'), 1);
      expect(next.length).toBe(1);
      expect(next[0].id).toBe('a2');
    });
  });

  describe('eventLevel y toastForActivity', () => {
    it('clasifica los niveles de los eventos notables', () => {
      expect(eventLevel({ event: 'STAGE_AWAITING_APPROVAL' })).toBe('warning');
      expect(eventLevel({ event: 'STAGE_FAILED' })).toBe('error');
      expect(eventLevel({ event: 'STAGE_COMPLETED' })).toBe('success');
      expect(eventLevel({ event: 'SUBAGENT_DISPATCHED' })).toBeNull();
    });

    it('genera el toast con su nivel y la etapa', () => {
      const toast = toastForActivity(event('a1', 'STAGE_AWAITING_APPROVAL'));
      expect(toast?.level).toBe('warning');
      expect(toast?.message).toContain('code-generation');
    });

    it('no genera toast para un evento no notable', () => {
      expect(toastForActivity(event('a1', 'SUBAGENT_DISPATCHED'))).toBeNull();
    });
  });

  describe('toastFromViewerEvent', () => {
    it('usa el nivel de la notificación del backend', () => {
      const toast = toastFromViewerEvent({
        type: 'notify',
        notification: { message: 'Plan aprobado', level: 'success' },
      });
      expect(toast).toEqual({ level: 'success', message: 'Plan aprobado' });
    });

    it('marca una aprobación pendiente como warning', () => {
      const toast = toastFromViewerEvent({
        type: 'approval',
        approval: { title: 'Aprobar plan', stage: 'code-generation', status: 'pending' },
      });
      expect(toast?.level).toBe('warning');
      expect(toast?.message).toContain('Aprobar plan');
    });

    it('ignora los eventos de sincronización', () => {
      expect(toastFromViewerEvent({ type: 'sync' })).toBeNull();
    });
  });

  describe('cola de toasts', () => {
    it('agrupa los eventos idénticos en un solo toast con contador', () => {
      let queue: readonly ToastMessage[] = [];
      for (let index = 1; index <= 5; index += 1) {
        queue = pushToast(queue, 'warning', 'Aprobación pendiente', `t${index}`);
      }
      expect(queue.length).toBe(1);
      expect(queue[0].count).toBe(5);
    });

    it('limita la cola a los toasts más recientes', () => {
      let queue: readonly ToastMessage[] = [];
      for (let index = 1; index <= 6; index += 1) {
        queue = pushToast(queue, 'info', `Evento ${index}`, `t${index}`);
      }
      expect(queue.length).toBe(MAX_TOASTS);
      expect(queue[queue.length - 1].message).toBe('Evento 6');
    });

    it('descarta el toast y calcula los visibles', () => {
      const queue = pushToast([], 'info', 'Evento', 't1');
      expect(dismissToast(queue, 't1').length).toBe(0);
      expect(visibleToasts(queue, 1).length).toBe(1);
    });

    it('ignora un mensaje vacío', () => {
      expect(pushToast([], 'info', '   ', 't1').length).toBe(0);
    });
  });

  describe('accesibilidad del toast', () => {
    it('usa alert para avisos/errores y status para el resto', () => {
      expect(toastAriaRole('warning')).toBe('alert');
      expect(toastAriaRole('error')).toBe('alert');
      expect(toastAriaRole('info')).toBe('status');
      expect(toastAriaRole('success')).toBe('status');
    });

    it('devuelve un icono por nivel', () => {
      expect(toastIcon('error')).toContain('fa-circle-xmark');
    });
  });
});
