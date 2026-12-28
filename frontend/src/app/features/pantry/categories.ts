import type { Operation, ReadOptions } from '../../core/api/api-types';

export type Category = NonNullable<
  NonNullable<ReadOptions<Operation<'/recipes', 'get'>>['query']>['category']
>;

/** A record, so that the compiler complains if the contract adds or removes one. */
const LABELS: Record<Category, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
  postre: 'Postre',
  pan: 'Pan',
  bebida: 'Bebida',
  salsa: 'Salsa',
  botana: 'Botana',
};

export const CATEGORIES = Object.entries(LABELS).map(([id, label]) => ({
  id: id as Category,
  label,
}));

export const isCategory = (value: string | null): value is Category =>
  value !== null && Object.hasOwn(LABELS, value);
