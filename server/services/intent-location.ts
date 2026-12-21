'use strict';
import * as fs from 'node:fs';
import * as path from 'node:path';

export interface IntentFileLocation {
  readonly intent: string;
  readonly phase: string;
  readonly stage: string;
  readonly unit: string;
  readonly bolt: string;
}

const PHASES = new Set(['initialization', 'ideation', 'inception', 'construction', 'operation']);
const UNIT_PATTERN = /^u\d+(?:[-_][\w.-]*)?$/i;

function boltForUnit(intentDir: string, unit: string): string {
  if (!unit) return '';
  try {
    const file = path.join(intentDir, 'runtime-graph.json');
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink()) return '';
    const graph = JSON.parse(fs.readFileSync(file, 'utf8'));
    const batches = graph?.bolt_dag?.batches;
    if (!Array.isArray(batches)) return '';
    const index = batches.findIndex((batch: unknown) => Array.isArray(batch) && batch.includes(unit));
    return index >= 0 ? `Bolt ${index + 1}` : '';
  } catch {
    return '';
  }
}

/**
 * Identifica la ubicación de un archivo dentro del registro de un intent AI-DLC:
 * intent, fase, etapa, unidad y Bolt (resuelto desde `bolt_dag.batches`).
 */
export function intentFileLocation(relativePath: string, root: string): IntentFileLocation | null {
  if (typeof relativePath !== 'string' || !relativePath) return null;
  const segments = relativePath.replace(/\\/g, '/').split('/').filter(Boolean);
  const intentsAt = segments.indexOf('intents');
  const intent = intentsAt >= 0 ? segments[intentsAt + 1] : '';
  if (!intent) return null;
  const rest = segments.slice(intentsAt + 2);
  let phase = '';
  let stage = '';
  let unit = '';
  const maybePhase = (rest[0] || '').toLowerCase();
  if (PHASES.has(maybePhase)) {
    phase = maybePhase;
    const afterPhase = rest.slice(1);
    if (phase === 'construction') {
      if (UNIT_PATTERN.test(afterPhase[0] || '')) {
        unit = afterPhase[0];
        stage = afterPhase.length >= 3 ? afterPhase[1] : '';
      } else {
        stage = afterPhase.length >= 2 ? afterPhase[0] : '';
      }
    } else {
      stage = afterPhase.length >= 2 ? afterPhase[0] : '';
    }
  }
  const base = path.resolve(root);
  const intentDir = path.resolve(base, ...segments.slice(0, intentsAt + 2));
  const relativeIntentDir = path.relative(base, intentDir);
  const confined =
    relativeIntentDir !== '' && !relativeIntentDir.startsWith('..') && !path.isAbsolute(relativeIntentDir);
  const bolt = confined ? boltForUnit(intentDir, unit) : '';
  return { intent, phase, stage, unit, bolt };
}
