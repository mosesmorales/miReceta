import { fileURLToPath } from 'node:url';
import { EditorPage } from '../support/editor';
import {
  expect,
  expectNoSidewaysScroll,
  expectPhotoLoaded,
  newAccount,
  test,
} from '../support/test';

const PHOTO = fileURLToPath(new URL('../fixtures/concha.jpg', import.meta.url));

test('signs up, creates a recipe with a photo and finds it complete after reloading', async ({
  page,
}) => {
  const account = newAccount();
  await page.goto('/');
  await expect(page).toHaveURL(/\/entrar/);
  await page.getByRole('link', { name: 'Crea una' }).click();
  await page.getByLabel('Nombre').fill(account.name);
  await page.getByLabel('Correo').fill(account.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(account.password);
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  await expect(page.getByRole('heading', { name: '¿Cómo quieres tu cocina?' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole('button', { name: 'Usar este tema' }).click();

  await expect(page.getByText('Tu alacena está esperando su primera receta')).toBeVisible();
  await expectNoSidewaysScroll(page);
  await page.getByRole('link', { name: 'Crear receta' }).click();

  const editor = new EditorPage(page);
  await editor.title.fill('Conchas de vainilla');
  await editor.description.fill('Las del domingo.');
  await page.getByLabel('Categoría').selectOption('Pan');
  await page.getByLabel('Porciones').fill('12');
  await editor.addIngredient('1 1/2', 'taza', 'Harina de trigo');
  await editor.addIngredient('2', 'pieza', 'Huevo');
  await editor.addStep('Mezcla la harina con los huevos.');
  await editor.addStep('Hornea hasta que doren.');
  await page.getByRole('button', { name: 'Temporizador del paso 2' }).click();
  await page.getByRole('group', { name: 'Temporizador' }).getByLabel('min').fill('20');
  await page.locator('input[type=file]').first().setInputFiles(PHOTO);
  await expect(page.getByText('Portada', { exact: true })).toBeVisible();
  await editor.expectSaved();
  await expect(page).toHaveURL(/\/recetas\/\w+\/editar$/);

  await page.reload();
  await expect(editor.title).toHaveValue('Conchas de vainilla');
  await expect(editor.description).toHaveValue('Las del domingo.');
  await expect(page.getByLabel('Categoría')).toHaveValue('pan');
  await expect(page.getByLabel('Porciones')).toHaveValue('12');
  await expect(page.getByLabel('Cantidad').first()).toHaveValue('1 1/2');
  await expect(page.getByLabel('Unidad').first()).toHaveValue('taza');
  await expect(page.getByLabel('Ingrediente', { exact: true }).first()).toHaveValue(
    'Harina de trigo',
  );
  await expect(page.getByLabel('Ingrediente', { exact: true }).last()).toHaveValue('Huevo');
  await expect(page.getByRole('textbox', { name: 'Paso 1' })).toHaveValue(
    'Mezcla la harina con los huevos.',
  );
  await expect(page.getByRole('textbox', { name: 'Paso 2' })).toHaveValue(
    'Hornea hasta que doren.',
  );
  await expect(page.getByRole('group', { name: 'Temporizador' }).getByLabel('min')).toHaveValue(
    '20',
  );
  await expectPhotoLoaded(page.getByAltText('Opciones de la foto 1'));
  await expectNoSidewaysScroll(page);

  await page.getByRole('link', { name: 'Alacena' }).click();
  await expectNoSidewaysScroll(page);
  await page.getByRole('link', { name: 'Conchas de vainilla' }).click();
  await expect(page.getByRole('heading', { name: 'Conchas de vainilla' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Conchas de vainilla' })).toBeVisible();
  await expect(page.getByText('Las del domingo.')).toBeVisible();
  await expectPhotoLoaded(page.getByAltText('Foto de Conchas de vainilla'));
  const ingredients = page.getByRole('region', { name: 'Ingredientes' });
  await expect(ingredients).toContainText('Para 12 porciones');
  await expect(ingredients.getByRole('listitem')).toHaveText([
    /1 y medio.*\s+tazas Harina de trigo/,
    /2\s+piezas Huevo/,
  ]);
  const steps = page.getByRole('region', { name: 'Pasos' }).getByRole('listitem');
  await expect(steps).toHaveText([
    /Mezcla la harina con los huevos\./,
    /Hornea hasta que doren\..*20\smin/,
  ]);
  await expectNoSidewaysScroll(page);
});
