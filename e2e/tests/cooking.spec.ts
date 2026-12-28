import { expect, expectNoSidewaysScroll, test } from '../support/test';

test('cooks a whole recipe with a timer', async ({ page, api, account: _ }) => {
  const step = { timer_seconds: null, image_id: null };
  const id = await api.createRecipe({
    title: 'Arroz con leche',
    steps: [
      { ...step, text: 'Lava el arroz.' },
      { ...step, text: 'Cuécelo a fuego bajo.', timer_seconds: 600 },
      { ...step, text: 'Sirve con canela.' },
    ],
  });
  // The clock of the page, so that nobody waits 10 minutes.
  await page.clock.install();
  await page.goto(`/recetas/${id}`);
  await page.getByRole('link', { name: 'Cocinar' }).click();

  const current = page.getByRole('region', { name: 'Paso actual' });
  const next = page.getByRole('button', { name: 'Siguiente' });
  await expect(current).toContainText('Paso 1 de 3');
  await expect(current).toContainText('Lava el arroz.');
  // At least 22 px, to read it from the stove.
  const size = await page
    .getByText('Lava el arroz.')
    .evaluate((text) => parseFloat(getComputedStyle(text).fontSize));
  expect(size).toBeGreaterThanOrEqual(22);
  await expectNoSidewaysScroll(page);

  await next.click();
  await expect(current).toContainText('Cuécelo a fuego bajo.');
  await page.getByRole('button', { name: /^Contar 10\smin$/ }).click();
  await expect(page.getByRole('timer')).toHaveText(/^\s*(10:00|09:5\d)\s*$/);

  // It keeps counting on another step, and rings there.
  await next.click();
  await expect(current).toContainText('Sirve con canela.');
  const timers = page.getByRole('list', { name: 'Temporizadores' });
  await page.clock.fastForward('05:00');
  await expect(timers).toContainText(/Paso 2:\s*0[45]:\d\d/);
  await expect(page.getByRole('alert')).toBeEmpty();
  await page.clock.fastForward('05:00');
  await expect(timers).toContainText('¡tiempo!');
  await expect(page.getByRole('alert')).toHaveText('Terminó el temporizador del paso 2.');
  await expectNoSidewaysScroll(page);

  await page.getByRole('button', { name: 'Anterior' }).click();
  await expect(page.getByRole('timer')).toHaveText('¡Tiempo!');
  await page.getByRole('button', { name: 'Apagar' }).click();
  await expect(page.getByRole('timer')).toHaveCount(0);

  await next.click();
  await page.getByRole('button', { name: 'Terminar' }).click();
  await expect(page.getByRole('heading', { name: '¡Listo, a disfrutar!' })).toBeVisible();
  await page.getByRole('link', { name: 'Volver a la receta' }).click();
  await expect(page).toHaveURL(new RegExp(`/recetas/${id}$`));
  await expect(page.getByRole('heading', { name: 'Arroz con leche' })).toBeVisible();
});
