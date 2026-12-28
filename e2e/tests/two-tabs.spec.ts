import type { BrowserContext } from '@playwright/test';
import type { Api } from '../support/api';
import { EditorPage } from '../support/editor';
import { expect, expectNoSidewaysScroll, test } from '../support/test';

/** Leaves the first tab saved and the second one with a change it could not save. */
async function editInTwoTabs(context: BrowserContext, api: Api) {
  const id = await api.createRecipe({ title: 'Atole' });
  const first = new EditorPage(await context.newPage());
  const second = new EditorPage(await context.newPage());
  await first.open(id);
  await second.open(id);

  await first.title.fill('Atole de fresa');
  await first.expectSaved();
  await second.title.fill('Atole de guayaba');
  await expect(second.conflict).toBeVisible();
  await expectNoSidewaysScroll(second.page);
  // Until the person chooses, what the first tab saved is still there.
  expect((await api.getRecipe(id)).title).toBe('Atole de fresa');
  return { id, second };
}

test('two tabs do not overwrite each other: continues with the other version', async ({
  context,
  api,
  account: _,
}) => {
  const { id, second } = await editInTwoTabs(context, api);
  await second.page.getByRole('button', { name: 'Usar la otra versión' }).click();
  await expect(second.title).toHaveValue('Atole de fresa');

  // The tab can save again.
  await second.description.fill('Con canela.');
  await second.expectSaved();
  expect(await api.getRecipe(id)).toMatchObject({
    title: 'Atole de fresa',
    description: 'Con canela.',
  });
});

test('two tabs do not overwrite each other: keeps this version when asked', async ({
  context,
  api,
  account: _,
}) => {
  const { id, second } = await editInTwoTabs(context, api);
  await second.page.getByRole('button', { name: 'Quedarme con esta' }).click();
  await second.expectSaved();
  await expect(second.conflict).toBeHidden();
  expect((await api.getRecipe(id)).title).toBe('Atole de guayaba');
});
