export interface TerminalLauncher {
  readonly id: string;
  readonly label: string;
  readonly icon: string;
  readonly command: string;
  readonly title: string;
}

export const TERMINAL_LAUNCHERS: readonly TerminalLauncher[] = [
  {
    id: 'opencode',
    label: 'opencode',
    icon: 'fa-code',
    command: 'opencode',
    title: 'Iniciar terminal con opencode',
  },
  {
    id: 'claude',
    label: 'claude',
    icon: 'fa-robot',
    command: 'claude',
    title: 'Iniciar terminal con claude',
  },
  {
    id: 'kiro-cli',
    label: 'kiro-cli',
    icon: 'fa-bolt',
    command: 'kiro-cli',
    title: 'Iniciar terminal con kiro-cli',
  },
  {
    id: 'other',
    label: 'Otro (solo terminal)',
    icon: 'fa-terminal',
    command: '',
    title: 'Abrir solo la terminal, sin lanzar un agente',
  },
];
