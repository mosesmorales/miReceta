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
    const names = this.page.getByLabel('Ingrediente', { exact: true });
    await this.addRow(names, 'Ingrediente');
    await this.page.getByLabel('Cantidad').last().fill(quantity);
    await this.page.getByLabel('Unidad').last().selectOption(unit);
    await names.last().fill(name);
  }

  async addStep(text: string): Promise<void> {
    const steps = this.page.getByRole('textbox', { name: /^Paso \d+$/ });
    await this.addRow(steps, 'Paso');
    await steps.last().fill(text);
  }

  /** A new recipe already comes with an empty row, and that one is used first. */
  private async addRow(rows: Locator, button: string): Promise<void> {
    if ((await rows.last().inputValue()) !== '') {
      await this.page.getByRole('button', { name: button, exact: true }).click();
    }
  }

  async expectSaved(): Promise<void> {
    // Angular paints a change in the next task. Until then the status is still the previous
    // "Guardado", which would pass before anything was saved.
    await this.page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
    await expect(this.page.getByTestId('save-status')).toHaveText('Guardado');
  }
}
