'use strict';
export {};

// Catálogo allowlisted de lanzadores de intent. El backend es la única fuente
// del texto del comando slash: el frontend solo envía el id del runner y la
// descripción; nunca una línea de comando arbitraria.
const MAX_DESCRIPTION_LENGTH = 2000;

export type RunnerKind = 'scope' | 'compose';

export type RunnerOption = {
  id: string;
  label: string;
  description: string;
  kind: RunnerKind;
};

export type LaunchResult = {
  runner: RunnerOption;
  command: string;
};

const RUNNERS: readonly RunnerOption[] = [
  {
    id: 'feature',
    label: 'Feature',
    description: 'Nueva funcionalidad con el flujo completo.',
    kind: 'scope',
  },
  {
    id: 'bugfix',
    label: 'Bugfix',
    description: 'Corrección de un defecto concreto.',
    kind: 'scope',
  },
  {
    id: 'express',
    label: 'Express',
    description: 'Flujo más ligero: requisitos hasta entrega.',
    kind: 'scope',
  },
  {
    id: 'mvp',
    label: 'MVP',
    description: 'Producto mínimo viable sin etapa de operación.',
    kind: 'scope',
  },
  {
    id: 'security-patch',
    label: 'Security patch',
    description: 'Respuesta acotada a una vulnerabilidad o CVE.',
    kind: 'scope',
  },
  {
    id: 'compose',
    label: 'Compose',
    description: 'Plan a medida propuesto por el compositor.',
    kind: 'compose',
  },
];

function launchError(status: number, code: string, message: string): Error & { status: number; code: string } {
  return Object.assign(new Error(message), { status, code });
}

export function listRunners(): RunnerOption[] {
  return RUNNERS.map((runner) => ({ ...runner }));
}

export function normalizeDescription(raw: unknown): string {
  if (typeof raw !== 'string') {
    throw launchError(400, 'DESCRIPTION_INVALID', 'Escribe una descripción para el intent.');
  }
  if (/[\u0000-\u001f\u007f-\u009f]/.test(raw)) {
    throw launchError(
      400,
      'DESCRIPTION_INVALID',
      'La descripción debe estar en una sola línea y sin caracteres de control.',
    );
  }
  const description = raw.replace(/[ \t]+/g, ' ').trim();
  if (!description) {
    throw launchError(400, 'DESCRIPTION_INVALID', 'Escribe una descripción para el intent.');
  }
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    throw launchError(
      400,
      'DESCRIPTION_INVALID',
      `La descripción no puede superar ${MAX_DESCRIPTION_LENGTH} caracteres.`,
    );
  }
  return description;
}

export function buildLaunchCommand(runnerId: unknown, description: unknown): LaunchResult {
  const id = typeof runnerId === 'string' ? runnerId.trim() : '';
  const runner = RUNNERS.find((candidate) => candidate.id === id);
  if (!runner) {
    throw launchError(400, 'RUNNER_INVALID', 'El tipo de intent indicado no es válido.');
  }
  const text = normalizeDescription(description);
  const quoted = JSON.stringify(text);
  const command = runner.kind === 'compose' ? `/aidlc compose ${quoted}` : `/aidlc --scope ${runner.id} ${quoted}`;
  return { runner: { ...runner }, command };
}
