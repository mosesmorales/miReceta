import { expect, expectNoSidewaysScroll, test, watchProblems } from '../support/test';

test('keeps the theme and the font in another session', async ({ page, browser, account }) => {
  await page.goto('/ajustes');
  // The radios are hidden behind their label, which is what people touch.
  await page.getByText('Moras de noche').click();
  await expect(page.getByRole('radio', { name: 'Moras de noche' })).toBeChecked();
  await page.getByText('Máquina de escribir').click();
  await expect(page.getByRole('radio', { name: 'Máquina de escribir' })).toBeChecked();
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible();
  await expectNoSidewaysScroll(page);

  const otherContext = await browser.newContext();
  const problems = watchProblems(otherContext);
  const other = await otherContext.newPage();
  await other.goto('/entrar');
  await other.getByLabel('Correo').fill(account.email);
  await other.getByLabel('Contraseña', { exact: true }).fill(account.password);
  await other.getByRole('button', { name: 'Entrar' }).click();
  await expect(other.getByRole('heading', { name: 'Mi alacena' })).toBeVisible();

  const root = other.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'moras');
  await expect(root).toHaveAttribute('data-font', 'maquina');
  // The attributes alone do not prove that the styles arrived.
  await expect(root).toHaveCSS('background-color', 'rgb(26, 20, 64)');
  await expect(other.getByRole('heading', { name: 'Mi alacena' })).toHaveCSS(
    'font-family',
    /Special Elite/,
  );
  await other.goto('/ajustes');
  await expect(other.getByRole('radio', { name: 'Moras de noche' })).toBeChecked();
  await expect(other.getByRole('radio', { name: 'Máquina de escribir' })).toBeChecked();
  expect(problems).toEqual([]);
  await otherContext.close();
});
