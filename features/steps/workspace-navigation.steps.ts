import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, Then, When } from '@cucumber/cucumber';

interface WorkspaceWorld {
  output: string;
}

Given('que la navegación del workspace tiene pruebas de regresión', function () {});

When(
  'ejecuto los specs integrados de navegación en ChromeHeadless',
  { timeout: 120000 },
  function (this: WorkspaceWorld) {
    const result = spawnSync(
      process.execPath,
      [
        'node_modules/@angular/cli/bin/ng.js',
        'test',
        '--watch=false',
        '--browsers=ChromeHeadless',
        '--include=src/app/app-shell/app-shell.component.spec.ts',
        '--include=src/app/pipeline/pipeline-view/pipeline-view.component.spec.ts',
        '--include=src/app/workspace/workspace-view/workspace-view.component.spec.ts',
      ],
      { encoding: 'utf8', timeout: 110000, maxBuffer: 4 * 1024 * 1024 },
    );
    this.output = result.stdout + result.stderr;
    assert.equal(result.status, 0, this.output);
  },
);

Then('las regresiones del workspace pasan', function (this: WorkspaceWorld) {
  // Exige que no haya fallos: «TOTAL: N FAILED, M SUCCESS» no debe contar como verde.
  assert.match(this.output, /TOTAL: \d+ SUCCESS/);
  assert.doesNotMatch(this.output, /FAILED/);
});
