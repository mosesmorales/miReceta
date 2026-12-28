import { type Locator, type Page, expect } from '@playwright/test';

/** The editor of recipes, at /recetas/nueva and /recetas/:id/editar. */
export class EditorPage {
  readonly title: Locator;
  readonly description: Locator;
  readonly conflict: Locator;

  constructor(readonly page: Page) {
    this.title = page.getByLabel('Título');
    this.description = page.getByLabel('Descripción');
    this.conflict = page.getByText('Esta receta cambió en otro lugar');
  }

  async open(id: string): Promise<void> {
    await this.page.goto(`/recetas/${id}/editar`);
    await expect(this.title).toBeVisible();
  }

  async addIngredient(quantity: string, unit: string, name: string): Promise<void> {
    await this.page.getByRole('button', { name: 'Ingrediente', exact: true }).click();
    await this.page.getByLabel('Cantidad').last().fill(quantity);
    await this.page.getByLabel('Unidad').last().selectOption(unit);
    await this.page.getByLabel('Ingrediente', { exact: true }).last().fill(name);
  }

  async addStep(text: string): Promise<void> {
    await this.page.getByRole('button', { name: 'Paso', exact: true }).click();
    await this.page
      .getByRole('textbox', { name: /^Paso \d+$/ })
      .last()
      .fill(text);
  }

  async expectSaved(): Promise<void> {
    await expect(this.page.getByTestId('save-status')).toHaveText('Guardado');
  }
}
