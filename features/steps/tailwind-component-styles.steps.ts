import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Given, Then, When } from '@cucumber/cucumber';

interface StylesWorld {
  root: string;
  files: string[];
}

function collectComponents(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...collectComponents(full));
    else if (entry.name.endsWith('.component.ts')) found.push(full);
  }
  return found;
}

Given('que los componentes Angular están en {string}', function (this: StylesWorld, root: string) {
  this.root = root;
});

When('reviso los archivos {string}', function (this: StylesWorld, _pattern: string) {
  this.files = collectComponents(this.root);
  assert.ok(this.files.length > 0, `No se encontraron componentes en ${this.root}`);
});

Then(
  'ningún componente declara {string}, {string} ni {string}',
  function (this: StylesWorld, _styles: string, _styleUrl: string, _styleUrls: string) {
    const offenders = this.files.filter((file) => /^\s*(styles|styleUrls?)\s*:/m.test(readFileSync(file, 'utf8')));
    assert.deepEqual(offenders, [], `Componentes con CSS propio:\n${offenders.join('\n')}`);
  },
);
