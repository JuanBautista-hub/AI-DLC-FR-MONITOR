import { expect, test } from '@playwright/test';
import { artifactPath, expectedArtifactSnippet, intentSlug, pendingGateStage } from '../helpers/fixture';

/**
 * Flujo crítico de extremo a extremo de `/app/terminal` contra el visor real y
 * el servidor local aislado de la suite (contrato C6 y AC8.1.1). Solo usa
 * selectores accesibles/testids estables y auto-waiting de Playwright.
 */
test.describe('Flujo crítico de la terminal del agente', () => {
  test('inicia sesión, muestra el Gate pendiente, responde Approve y revisa el artefacto', async ({ page }) => {
    await page.goto('/app/terminal');

    const toggle = page.getByTestId('agent-terminal-toggle');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-label', 'Terminal del agente');
    await toggle.click();

    // El contrato C6 expone el contenedor como `#agent-terminal-panel` y/o `[data-testid="agent-terminal-panel"]`;
    // el host Angular no tiene caja propia, así que la ventana visible es el diálogo interno.
    const panel = page.locator('#agent-terminal-panel, [data-testid="agent-terminal-panel"]');
    await expect(panel).toBeAttached();
    const terminalDialog = page.getByRole('dialog', { name: 'Terminal del agente' });
    await expect(terminalDialog).toBeVisible();

    const startButton = page.getByRole('button', { name: 'Iniciar sesión de terminal' });
    await expect(startButton).toBeVisible();
    await startButton.click();

    // C6 nombra la opción como botón accesible; el menú real la expone como `menuitem`.
    const otherLauncher = page
      .getByRole('button', { name: 'Iniciar con Otro (solo terminal)' })
      .or(page.getByRole('menuitem', { name: 'Iniciar con Otro (solo terminal)' }));
    await expect(otherLauncher).toBeVisible();
    await otherLauncher.click();

    const terminalArea = page.locator('main[aria-label="Salida de la terminal"]');
    await expect(terminalArea).toBeVisible();
    await expect(terminalArea.locator('[data-testid="terminal-xterm-screen"] .xterm')).toBeVisible();

    const gateChip = page.getByRole('button', { name: `Gate: ${pendingGateStage}`, exact: true });
    await expect(gateChip).toBeVisible();
    await expect(gateChip).toHaveAttribute('aria-pressed', 'true');

    const waitingNotice = page
      .getByRole('status')
      .filter({ hasText: 'El agente espera tu respuesta: Approve / Request Changes' });
    await expect(waitingNotice).toBeVisible();
    await expect(waitingNotice).toHaveAttribute('aria-live', 'polite');

    const reviewButton = page.getByRole('button', { name: 'Revisar artefacto' });
    await expect(reviewButton).toBeVisible();
    await expect(reviewButton).not.toHaveAttribute('aria-disabled', 'true');

    const approveButton = page.getByRole('button', { name: 'Responder: Approve' });
    await expect(approveButton).toBeVisible();
    await expect(approveButton).not.toHaveAttribute('aria-disabled', 'true');
    await approveButton.click();

    const confirmation = page.getByRole('status').filter({ hasText: 'Respuesta enviada: Approve' });
    await expect(confirmation).toBeVisible();
    await expect(confirmation).toHaveAttribute('aria-live', 'polite');
    await expect(terminalArea.locator('[data-testid="terminal-xterm-screen"] .xterm')).toBeVisible();

    await reviewButton.click();

    await expect(page).toHaveURL(/\/app\/workspace(?:\?|$)/);
    const workspaceUrl = new URL(page.url());
    expect(workspaceUrl.pathname).toBe('/app/workspace');
    const params = workspaceUrl.searchParams;
    expect(params.get('path')).toBe(artifactPath);
    expect(params.get('returnTo')).toBe('/terminal');
    expect(params.get('intent')).toBe(intentSlug);
    expect(params.get('phase')).toBe('INCEPTION');
    expect(params.get('stage')).toBe(pendingGateStage);

    const workspace = page.getByTestId('workspace');
    await expect(workspace).toBeVisible();
    await expect(workspace).toContainText(expectedArtifactSnippet);
  });
});
