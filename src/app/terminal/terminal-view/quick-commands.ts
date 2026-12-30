/**
 * Comandos y respuestas frecuentes de AI-DLC que se envían a la terminal del
 * agente con un clic. Los textos son los tokens que el protocolo de preguntas
 * conserva literalmente (etiquetas de gate y comandos del CLI).
 */
export type QuickCommandGroup = 'gate' | 'flow' | 'session' | 'utility';

export type QuickCommandMode = 'send' | 'insert';

export interface QuickCommand {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly text: string;
  readonly group: QuickCommandGroup;
  readonly mode: QuickCommandMode;
  readonly primary: boolean;
  readonly testId?: string;
}

export const QUICK_COMMAND_GROUP_ORDER: readonly QuickCommandGroup[] = ['gate', 'flow', 'session', 'utility'];

export const QUICK_COMMAND_GROUP_LABELS: Record<QuickCommandGroup, string> = {
  gate: 'Gate',
  flow: 'Flujo',
  session: 'Sesión',
  utility: 'Utilidad',
};

export const QUICK_COMMANDS: readonly QuickCommand[] = [
  {
    id: 'approve',
    label: 'Approve',
    icon: 'fa-check',
    text: 'Approve',
    group: 'gate',
    mode: 'send',
    primary: true,
  },
  {
    id: 'request-changes',
    label: 'Request Changes',
    icon: 'fa-pen',
    text: 'Request Changes: ',
    group: 'gate',
    mode: 'insert',
    primary: true,
  },
  {
    id: 'looks-correct',
    label: 'Looks correct',
    icon: 'fa-check-double',
    text: 'Looks correct',
    group: 'gate',
    mode: 'send',
    primary: true,
  },
  {
    id: 'approve-plan',
    label: 'Approve Plan',
    icon: 'fa-circle-check',
    text: 'Approve Plan',
    group: 'gate',
    mode: 'send',
    primary: false,
  },
  {
    id: 'accept-as-is',
    label: 'Accept as-is',
    icon: 'fa-circle-check',
    text: 'Accept as-is',
    group: 'gate',
    mode: 'send',
    primary: false,
  },
  {
    id: 'continue',
    label: 'Continue',
    icon: 'fa-play',
    text: 'continue',
    group: 'flow',
    mode: 'send',
    primary: true,
  },
  {
    id: 'status',
    label: 'Status',
    icon: 'fa-circle-info',
    text: 'status',
    group: 'flow',
    mode: 'send',
    primary: true,
  },
  {
    id: 'done',
    label: 'Done',
    icon: 'fa-check',
    text: 'done',
    group: 'flow',
    mode: 'send',
    primary: false,
  },
  {
    id: 'go',
    label: 'Go',
    icon: 'fa-forward',
    text: 'go',
    group: 'flow',
    mode: 'send',
    primary: false,
  },
  {
    id: 'doctor',
    label: 'aidlc --doctor',
    icon: 'fa-stethoscope',
    text: 'aidlc --doctor',
    group: 'utility',
    mode: 'send',
    primary: false,
    testId: 'agent-terminal-doctor',
  },
  {
    id: 'aidlc-status',
    label: '/aidlc --status',
    icon: 'fa-list-check',
    text: '/aidlc --status',
    group: 'utility',
    mode: 'send',
    primary: false,
  },
  {
    id: 'version',
    label: '/aidlc --version',
    icon: 'fa-tag',
    text: '/aidlc --version',
    group: 'utility',
    mode: 'send',
    primary: false,
  },
  {
    id: 'resume',
    label: 'Retomar intent',
    icon: 'fa-rotate-right',
    text: '/aidlc --resume',
    group: 'session',
    mode: 'send',
    primary: true,
  },
  {
    id: 'park',
    label: 'Park',
    icon: 'fa-pause',
    text: '/aidlc park',
    group: 'session',
    mode: 'send',
    primary: false,
  },
];
