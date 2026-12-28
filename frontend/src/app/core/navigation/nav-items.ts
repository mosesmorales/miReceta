export interface NavItem {
  label: string;
  path: string;
  /** Path data of a 24 × 24 outline icon. */
  icon: string;
  /** What people come to do most: it stands out from the rest. */
  featured?: boolean;
}

/** Main navigation: a bottom bar on phones, a side column on wider screens. */
export const NAV_ITEMS: NavItem[] = [
  {
    label: 'Alacena',
    path: '/',
    icon: 'M7 3h10v3H7zM6 9.5C6 7.5 7 6 7 6h10s1 1.5 1 3.5V19a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM9 12h6v4H9z',
  },
  { label: 'Nueva receta', path: '/recetas/nueva', icon: 'M12 5v14M5 12h14', featured: true },
  {
    label: 'Ajustes',
    path: '/ajustes',
    icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  },
];
