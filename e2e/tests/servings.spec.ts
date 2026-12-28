import { expect, expectNoSidewaysScroll, test } from '../support/test';

const ingredient = { group_name: null, note: null };

test('recalculates every quantity from 4 to 6 servings', async ({ page, api, account: _ }) => {
  const id = await api.createRecipe({
    title: 'Panqué de elote',
    servings: 4,
    ingredients: [
      { ...ingredient, name: 'Harina', quantity: 250, unit: 'g' },
      { ...ingredient, name: 'Leche', quantity: 1, unit: 'taza' },
      { ...ingredient, name: 'Azúcar', quantity: 0.5, unit: 'taza' },
      // A third, as the API keeps it.
      { ...ingredient, name: 'Aceite', quantity: 0.333, unit: 'taza' },
      { ...ingredient, name: 'Huevo', quantity: 2, unit: 'pieza' },
      { ...ingredient, name: 'Sal', quantity: null, unit: 'al gusto' },
    ],
  });
  await page.goto(`/recetas/${id}`);
  const ingredients = page.getByRole('region', { name: 'Ingredientes' });
  const more = page.getByRole('button', { name: 'Una porción más' });

  await expect(ingredients.getByRole('list')).toMatchAriaSnapshot(`
    - list:
      - listitem: 250 g Harina
      - listitem: 1 taza Leche
      - listitem: medio taza Azúcar
      - listitem: un tercio taza Aceite
      - listitem: 2 piezas Huevo
      - listitem: Sal (al gusto)
  `);
  await more.click();
  await more.click();
  await expect(ingredients).toContainText('Para 6 porciones');
  await expect(ingredients.getByRole('list')).toMatchAriaSnapshot(`
    - list:
      - listitem: 375 g Harina
      - listitem: 1 y medio tazas Leche
      - listitem: tres cuartos taza Azúcar
      - listitem: medio taza Aceite
      - listitem: 3 piezas Huevo
      - listitem: Sal (al gusto)
  `);
  await expectNoSidewaysScroll(page);

  // What was chosen is only for looking: the recipe is still for 4.
  expect((await api.getRecipe(id)).servings).toBe(4);
  await page.getByRole('button', { name: 'Volver a 4' }).click();
  await expect(ingredients).toContainText('Para 4 porciones');
  await expect(ingredients).toContainText('250 g Harina');
});
