import { expect, expectNoSidewaysScroll, test, watchProblems } from '../support/test';

test('shares a recipe without a session until the link is turned off', async ({
  page,
  browser,
  api,
  account,
}) => {
  const id = await api.createRecipe({
    title: 'Agua de jamaica',
    steps: [{ text: 'Hierve las flores.', timer_seconds: null, image_id: null }],
  });
  await page.goto(`/recetas/${id}`);
  await page.getByRole('button', { name: 'Compartir' }).click();
  await page.getByRole('button', { name: 'Crear enlace' }).click();
  const link = await page.getByLabel('Enlace', { exact: true }).inputValue();
  expect(link).toMatch(/\/r\/.+/);

  const guestContext = await browser.newContext();
  const problems = watchProblems(guestContext);
  const guest = await guestContext.newPage();
  await guest.goto(link);
  await expect(guest.getByRole('heading', { name: 'Agua de jamaica' })).toBeVisible();
  await expect(guest.getByText('Hierve las flores.')).toBeVisible();
  await expect(guest.getByText(account.email)).toHaveCount(0);
  await expectNoSidewaysScroll(guest);

  await page.getByRole('button', { name: 'Apagar enlace' }).click();
  await expect(page.getByRole('button', { name: 'Crear enlace' })).toBeVisible();
  await guest.reload();
  await expect(guest.getByRole('heading', { name: 'Este enlace ya no abre' })).toBeVisible();
  await expect(guest.getByText('Agua de jamaica')).toHaveCount(0);

  // A new link does not bring the old one back.
  await page.getByRole('button', { name: 'Crear enlace' }).click();
  await expect(page.getByLabel('Enlace', { exact: true })).not.toHaveValue(link);
  await guest.reload();
  await expect(guest.getByRole('heading', { name: 'Este enlace ya no abre' })).toBeVisible();
  expect(problems).toEqual([]);
  await guestContext.close();
});
