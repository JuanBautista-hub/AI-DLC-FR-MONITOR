import path from 'node:path';

/**
 * Proyecto fixture sintético de la suite E2E (`E2EFixtureProject`): rutas y
 * datos estables confinados a `e2e/fixtures/project`, sin secretos ni datos
 * reales del operador. Solo lectura durante la suite.
 */

export const intentSlug = 'e2e-terminal-fixture';
export const activeIntent = intentSlug;
export const pendingGateStage = 'requirements-analysis';
export const expectedArtifactSnippet = 'La suite E2E de terminal valida el flujo crítico con datos sintéticos.';
// Ruta relativa a la raíz AI-DLC configurada (`AIDLC_ROOT`), que es la convención
// que consumen `/api/file` y el visor (`/workspace?path=...`).
export const artifactPath =
  'spaces/default/intents/e2e-terminal-fixture/inception/requirements-analysis/requirements.md';

export interface FixturePaths {
  readonly repositoryRoot: string;
  readonly projectRoot: string;
  readonly aidlcRoot: string;
  readonly activeIntentFile: string;
  readonly stateFile: string;
  readonly artifactFile: string;
  readonly artifactPath: string;
}

const defaultRepositoryRoot = path.resolve(__dirname, '..', '..');

export function resolveFixturePaths(repositoryRoot: string = defaultRepositoryRoot): FixturePaths {
  const root = path.resolve(repositoryRoot);
  const projectRoot = path.join(root, 'e2e', 'fixtures', 'project');
  const aidlcRoot = path.join(projectRoot, 'aidlc');
  const intentsDir = path.join(aidlcRoot, 'spaces', 'default', 'intents');
  const intentDir = path.join(intentsDir, intentSlug);
  return {
    repositoryRoot: root,
    projectRoot,
    aidlcRoot,
    activeIntentFile: path.join(intentsDir, 'active-intent'),
    stateFile: path.join(intentDir, 'aidlc-state.md'),
    artifactFile: path.join(intentDir, 'inception', pendingGateStage, 'requirements.md'),
    artifactPath,
  };
}

export const fixturePaths = resolveFixturePaths();

/** `true` solo si `target` está dentro de `e2e/fixtures/project`. */
export function isWithinFixture(target: string, repositoryRoot: string = defaultRepositoryRoot): boolean {
  const fixtureRoot = path.join(path.resolve(repositoryRoot), 'e2e', 'fixtures', 'project');
  const relative = path.relative(fixtureRoot, path.resolve(target));
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

/** Comprueba que las rutas del fixture están confinadas y nunca apuntan al `aidlc/` real. */
export function assertFixturePathsSafe(repositoryRoot: string = defaultRepositoryRoot): void {
  const root = path.resolve(repositoryRoot);
  const paths = resolveFixturePaths(root);
  const realAidlc = path.join(root, 'aidlc');
  if (path.resolve(paths.projectRoot) === root || path.resolve(paths.aidlcRoot) === realAidlc) {
    throw new Error('Las rutas del fixture E2E no pueden apuntar al proyecto real ni a su árbol aidlc/.');
  }
  for (const candidate of [
    paths.projectRoot,
    paths.aidlcRoot,
    paths.activeIntentFile,
    paths.stateFile,
    paths.artifactFile,
  ]) {
    if (!isWithinFixture(candidate, root)) {
      throw new Error('Las rutas del fixture E2E deben quedar confinadas a e2e/fixtures/project.');
    }
  }
}
