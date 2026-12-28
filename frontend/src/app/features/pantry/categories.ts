import { CATEGORIES as LABELS, Category } from '../../shared/recipe/labels';

export type { Category };

export const CATEGORIES = Object.entries(LABELS).map(([id, label]) => ({
  id: id as Category,
  label,
}));

export const isCategory = (value: string | null): value is Category =>
  value !== null && Object.hasOwn(LABELS, value);
