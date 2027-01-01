import { defineConfig } from '@playwright/test';
import { resolveEnvironment } from './e2e/helpers/environment';

const environment = resolveEnvironment();

/**
 * Configuración de la suite E2E local (`TerminalE2ETestBase`): usa Chrome o
 * Edge del sistema por canal, servidor local aislado con el fixture sintético
 * (globalSetup/globalTeardown propios) y artefactos bajo `dist/` (ignorado).
 * No se ejecuta en CI y no usa `webServer` genérico ni `E2E_BASE_URL`.
 */
export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  outputDir: 'dist/e2e-test-results',
  reporter: 'list',
  timeout: environment.testTimeoutMs,
  expect: {
    timeout: environment.actionTimeoutMs,
  },
  globalSetup: './e2e/scripts/global-setup.ts',
  globalTeardown: './e2e/scripts/global-teardown.ts',
  use: {
    baseURL: environment.baseUrl,
    channel: environment.browserChannel,
    headless: environment.headless,
    actionTimeout: environment.actionTimeoutMs,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
});
