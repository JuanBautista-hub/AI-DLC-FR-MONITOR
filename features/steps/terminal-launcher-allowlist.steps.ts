import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import { validateLauncher } from '../../server/services/terminal-launcher-policy';

let input: unknown;
let decision: { ok: boolean; command: string };

Given('que evalúo el comando {string}', (command: string) => {
  input = command;
});

Given('que evalúo el comando vacío', () => {
  input = '';
});

Given('que evalúo un comando ausente', () => {
  input = undefined;
});

Given('que evalúo un comando que no es cadena', () => {
  input = { command: 'opencode' };
});

When('consulto la decisión de la allowlist', () => {
  decision = validateLauncher(input);
});

Then('la decisión es permitida con el comando {string}', (command: string) => {
  assert.equal(decision.ok, true);
  assert.equal(decision.command, command);
});

Then('la decisión es rechazada', () => {
  assert.equal(decision.ok, false);
});
