/** Names of the fixed values of a recipe, in the order in which they are offered. */
export const CATEGORIES = {
  desayuno: 'Desayuno',
  comida: 'Comida',
  cena: 'Cena',
  postre: 'Postre',
  pan: 'Pan',
  bebida: 'Bebida',
  salsa: 'Salsa',
  botana: 'Botana',
} as const;

export const DIFFICULTIES = {
  facil: 'Fácil',
  media: 'Media',
  dificil: 'Difícil',
} as const;

export type Category = keyof typeof CATEGORIES;
export type Difficulty = keyof typeof DIFFICULTIES;
