import type { Category, Difficulty, Unit } from './recipe-form';

export const CATEGORIES: Record<Category, string> = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
  postre: 'Postre',
  pan: 'Pan',
  bebida: 'Bebida',
  salsa: 'Salsa',
  botana: 'Botana',
};

export const DIFFICULTIES: Record<Difficulty, string> = {
  facil: 'Fácil',
  media: 'Media',
  dificil: 'Difícil',
};

export const UNITS: Record<Unit, string> = {
  g: 'g',
  kg: 'kg',
  ml: 'ml',
  l: 'l',
  taza: 'taza',
  cucharada: 'cucharada',
  cucharadita: 'cucharadita',
  pieza: 'pieza',
  pizca: 'pizca',
  'al gusto': 'al gusto',
};

/** For the options of a select, in the order written above. */
export const optionsOf = <T extends string>(labels: Record<T, string>) =>
  Object.entries(labels) as [T, string][];
