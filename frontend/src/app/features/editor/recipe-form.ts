import {
  SchemaPath,
  applyEach,
  disabled,
  max,
  maxLength,
  min,
  required,
  schema,
  validate,
} from '@angular/forms/signals';
import type { Operation, RequestOptions, SuccessBody } from '../../core/api/api-types';
import type { FontId } from '../../shared/fonts/fonts';
import type { ThemeId } from '../../shared/ui/themes';
import { formatQuantity, parseQuantity } from './quantity';

export type Recipe = SuccessBody<Operation<'/recipes/{recipe}', 'get'>>['data'];
export type RecipeImage = Recipe['images'][number];
export type Category = NonNullable<Recipe['category']>;
export type Difficulty = NonNullable<Recipe['difficulty']>;
export type Unit = NonNullable<Recipe['ingredients'][number]['unit']>;

type SaveBody = RequestOptions<Operation<'/recipes/{recipe}', 'put'>>['body'];
/** What gets saved, without the version it is based on. */
export type RecipeContent = Omit<SaveBody, 'version'>;

export const MAX_INGREDIENTS = 60;
export const MAX_STEPS = 40;
export const MAX_PHOTOS = 8;
export const MAX_TAGS = 20;
export const MAX_TAG_LENGTH = 40;

const MAX_QUANTITY = 99_999;
const MAX_MINUTES = 10_080;
const MAX_TIMER_MINUTES = 1_440;
const DEFAULT_SERVINGS = 4;

/**
 * One line of the ingredient list. A group is also a line, and the ingredients below it belong to
 * it, so moving a line past a group is all it takes to change its group.
 */
export interface IngredientRow {
  key: number;
  kind: 'ingredient' | 'group';
  /** Name of the ingredient, or of the group. */
  name: string;
  /** As the person writes it: "1 1/2". */
  quantity: string;
  unit: Unit | '';
  hasNote: boolean;
  note: string;
}

export interface StepRow {
  key: number;
  text: string;
  hasTimer: boolean;
  timerMinutes: number | null;
  timerSeconds: number | null;
  imageId: string | null;
}

export interface RecipeForm {
  title: string;
  description: string;
  category: Category | '';
  difficulty: Difficulty | '';
  servings: number | null;
  prepMinutes: number | null;
  cookMinutes: number | null;
  themeId: ThemeId | null;
  fontId: FontId | null;
  coverImageId: string | null;
  ingredients: IngredientRow[];
  steps: StepRow[];
  tags: string[];
}

let nextKey = 0;

export function newIngredient(values: Partial<IngredientRow> = {}): IngredientRow {
  return {
    key: nextKey++,
    kind: 'ingredient',
    name: '',
    quantity: '',
    unit: '',
    hasNote: false,
    note: '',
    ...values,
  };
}

export function newStep(values: Partial<StepRow> = {}): StepRow {
  return {
    key: nextKey++,
    text: '',
    hasTimer: false,
    timerMinutes: null,
    timerSeconds: null,
    imageId: null,
    ...values,
  };
}

export function emptyForm(): RecipeForm {
  return {
    title: '',
    description: '',
    category: '',
    difficulty: '',
    servings: DEFAULT_SERVINGS,
    prepMinutes: null,
    cookMinutes: null,
    themeId: null,
    fontId: null,
    coverImageId: null,
    ingredients: [newIngredient()],
    steps: [newStep()],
    tags: [],
  };
}

export function toForm(recipe: Recipe): RecipeForm {
  const ingredients: IngredientRow[] = [];
  let group: string | null = null;
  for (const { group_name, name, quantity, unit, note } of recipe.ingredients) {
    if (group_name !== group) {
      ingredients.push(newIngredient({ kind: 'group', name: group_name ?? '' }));
      group = group_name;
    }
    ingredients.push(
      newIngredient({
        name,
        quantity: formatQuantity(quantity),
        unit: unit ?? '',
        hasNote: note !== null,
        note: note ?? '',
      }),
    );
  }

  const steps = recipe.steps.map(({ text, timer_seconds, image_id }) =>
    newStep({
      text,
      hasTimer: timer_seconds !== null,
      timerMinutes: timer_seconds === null ? null : Math.floor(timer_seconds / 60),
      timerSeconds: timer_seconds === null ? null : timer_seconds % 60,
      imageId: image_id,
    }),
  );

  return {
    title: recipe.title,
    description: recipe.description,
    category: recipe.category ?? '',
    difficulty: recipe.difficulty ?? '',
    servings: recipe.servings,
    prepMinutes: recipe.prep_minutes,
    cookMinutes: recipe.cook_minutes,
    themeId: recipe.theme_id,
    fontId: recipe.font_id,
    coverImageId: recipe.cover_image_id,
    ingredients: ingredients.length ? ingredients : [newIngredient()],
    steps: steps.length ? steps : [newStep()],
    tags: recipe.tags.map(({ name }) => name),
  };
}

/** Leaves out the lines without a name or text, because the API rejects them. */
export function toContent(form: RecipeForm): RecipeContent {
  const ingredients: RecipeContent['ingredients'] = [];
  let group: string | null = null;
  for (const row of form.ingredients) {
    const name = row.name.trim();
    if (row.kind === 'group') {
      group = name || null;
    } else if (name) {
      ingredients.push({
        group_name: group,
        name,
        quantity: hasNoQuantity(row) ? null : (parseQuantity(row.quantity) ?? null),
        unit: row.unit || null,
        note: (row.hasNote && row.note.trim()) || null,
      });
    }
  }

  return {
    title: form.title.trim() || null,
    description: form.description.trim() || null,
    category: form.category || null,
    difficulty: form.difficulty || null,
    servings: form.servings ?? DEFAULT_SERVINGS,
    prep_minutes: form.prepMinutes,
    cook_minutes: form.cookMinutes,
    theme_id: form.themeId,
    font_id: form.fontId,
    cover_image_id: form.coverImageId,
    ingredients,
    steps: form.steps
      .filter(({ text }) => text.trim())
      .map((step) => ({
        text: step.text.trim(),
        timer_seconds: timerSeconds(step) || null,
        image_id: step.imageId,
      })),
    tags: form.tags,
  };
}

/** The order and the capital letters of the tags do not count: the API can change them. */
export function sameContent(a: RecipeContent, b: RecipeContent): boolean {
  const key = (content: RecipeContent) =>
    JSON.stringify({ ...content, tags: content.tags.map(tagKey).sort() });
  return key(a) === key(b);
}

/** "Pan Dulce" and "pan dulce" are the same tag. */
export const tagKey = (tag: string) => tag.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export const hasNoQuantity = ({ unit }: IngredientRow) => unit === 'al gusto';

/** The person already wrote something here, but the line cannot be saved without its name. */
export const lacksName = (row: IngredientRow) =>
  row.kind === 'ingredient' &&
  !row.name.trim() &&
  Boolean(row.quantity.trim() || row.unit || row.note.trim());

/** Same as `lacksName`, for a step without text. */
export const lacksText = (step: StepRow) =>
  !step.text.trim() && Boolean(timerSeconds(step) || step.imageId);

function timerSeconds({ hasTimer, timerMinutes, timerSeconds }: StepRow): number {
  return hasTimer ? (timerMinutes ?? 0) * 60 + (timerSeconds ?? 0) : 0;
}

/** The limits of the API. Text fields simply stop accepting letters. */
export const recipeRules = schema<RecipeForm>((path) => {
  maxLength(path.title, 120);
  maxLength(path.description, 2000);
  required(path.servings, { message: 'Escribe para cuántas porciones es.' });
  wholeNumber(path.servings, 1, 100);
  wholeNumber(path.prepMinutes, 0, MAX_MINUTES);
  wholeNumber(path.cookMinutes, 0, MAX_MINUTES);

  applyEach(path.ingredients, (row) => {
    maxLength(row.name, ({ valueOf }) => (valueOf(row.kind) === 'group' ? 80 : 120));
    maxLength(row.note, 200);
    disabled(row.quantity, ({ valueOf }) => valueOf(row.unit) === 'al gusto');
    validate(row.quantity, ({ value }) => {
      const quantity = parseQuantity(value());
      if (quantity === undefined) {
        return { kind: 'quantity', message: 'Escribe un número, como 2, 1.5 o 1/2.' };
      }
      return (quantity ?? 0) > MAX_QUANTITY
        ? { kind: 'max', message: 'La cantidad es demasiado grande.' }
        : undefined;
    });
  });

  applyEach(path.steps, (step) => {
    maxLength(step.text, 2000);
    wholeNumber(step.timerMinutes, 0, MAX_TIMER_MINUTES);
    wholeNumber(step.timerSeconds, 0, 59);
    validate(step.timerSeconds, ({ valueOf }) =>
      (valueOf(step.timerMinutes) ?? 0) === MAX_TIMER_MINUTES && (valueOf(step.timerSeconds) ?? 0)
        ? { kind: 'max', message: 'El temporizador llega hasta 24 horas.' }
        : undefined,
    );
  });
});

function wholeNumber(path: SchemaPath<number | null>, from: number, to: number): void {
  const message = `Usa un número entero entre ${from} y ${to.toLocaleString('es-MX')}.`;
  min(path, from, { message });
  max(path, to, { message });
  validate(path, ({ value }) =>
    value() !== null && !Number.isInteger(value()) ? { kind: 'integer', message } : undefined,
  );
}
