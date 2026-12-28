import {
  Recipe,
  RecipeForm,
  emptyForm,
  lacksName,
  lacksText,
  newIngredient,
  newStep,
  sameContent,
  toContent,
  toForm,
} from './recipe-form';

const form = (changes: Partial<RecipeForm>) => ({ ...emptyForm(), ...changes });

describe('toContent', () => {
  it('gives each ingredient the group above it', () => {
    const { ingredients } = toContent(
      form({
        ingredients: [
          newIngredient({ name: 'Sal' }),
          newIngredient({ kind: 'group', name: ' Para la masa ' }),
          newIngredient({ name: 'Harina', quantity: '1 1/2', unit: 'taza' }),
          newIngredient({ kind: 'group' }),
          newIngredient({ name: 'Agua' }),
        ],
      }),
    );

    expect(ingredients.map(({ group_name, name }) => [group_name, name])).toEqual([
      [null, 'Sal'],
      ['Para la masa', 'Harina'],
      [null, 'Agua'],
    ]);
    expect(ingredients[1]).toMatchObject({ quantity: 1.5, unit: 'taza', note: null });
  });

  it('leaves out lines without a name or text', () => {
    const content = toContent(
      form({
        ingredients: [newIngredient({ quantity: '2' }), newIngredient({ name: '  ' })],
        steps: [newStep({ imageId: '1' }), newStep({ text: 'Hornea' })],
      }),
    );

    expect(content.ingredients).toEqual([]);
    expect(content.steps).toEqual([{ text: 'Hornea', timer_seconds: null, image_id: null }]);
  });

  it('has no quantity when the unit is "al gusto"', () => {
    const row = newIngredient({ name: 'Sal', quantity: '3', unit: 'al gusto' });
    expect(toContent(form({ ingredients: [row] })).ingredients[0].quantity).toBeNull();
  });

  it('joins the minutes and seconds of a timer', () => {
    const steps = [
      newStep({ text: 'a', hasTimer: true, timerMinutes: 1, timerSeconds: 30 }),
      newStep({ text: 'b', hasTimer: true }),
    ];
    expect(toContent(form({ steps })).steps.map((step) => step.timer_seconds)).toEqual([90, null]);
  });
});

it('keeps a recipe the same after reading it and saving it', () => {
  const recipe = {
    ...{ title: 'Conchas', description: '', category: 'pan', difficulty: null, servings: 12 },
    ...{ prep_minutes: 40, cook_minutes: null, theme_id: 'moras', font_id: null },
    cover_image_id: 'i1',
    ingredients: [
      { group_name: 'Masa', name: 'Harina', quantity: 0.333, unit: 'taza', note: 'Cernida' },
      { group_name: null, name: 'Sal', quantity: null, unit: 'al gusto', note: null },
    ],
    steps: [{ text: 'Amasa', timer_seconds: 605, image_id: 'i1' }],
    tags: [{ name: 'Pan dulce', slug: 'pan-dulce' }],
  } as unknown as Recipe;

  expect(toContent(toForm(recipe))).toEqual({
    ...{ title: 'Conchas', description: null, category: 'pan', difficulty: null, servings: 12 },
    ...{ prep_minutes: 40, cook_minutes: null, theme_id: 'moras', font_id: null },
    cover_image_id: 'i1',
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    tags: ['Pan dulce'],
  });
});

it('ignores the order and the capital letters of the tags', () => {
  const content = (tags: string[]) => toContent(form({ tags }));
  expect(sameContent(content(['Pan', 'fácil']), content(['Facil', 'pan']))).toBe(true);
  expect(sameContent(content(['pan']), content([]))).toBe(false);
});

it('points out the lines that will not be saved', () => {
  expect(lacksName(newIngredient())).toBe(false);
  expect(lacksName(newIngredient({ quantity: '2' }))).toBe(true);
  expect(lacksText(newStep())).toBe(false);
  expect(lacksText(newStep({ imageId: '1' }))).toBe(true);
});
