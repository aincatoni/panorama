import type { EventCategory } from '../types/event';

export type CategoryIconName =
  | 'hardware-chip-outline'
  | 'musical-notes-outline'
  | 'fitness-outline'
  | 'people-outline'
  | 'book-outline'
  | 'sparkles-outline';

export interface CategorySchemeColors {
  chipBg: string;
  chipText: string;
  bannerBg: string;
  bannerText: string;
}

export interface CategoryMeta {
  label: string;
  icon: CategoryIconName;
  light: CategorySchemeColors;
  dark: CategorySchemeColors;
}

export const CATEGORY_META: Record<EventCategory, CategoryMeta> = {
  tech: {
    label: 'Tecnología',
    icon: 'hardware-chip-outline',
    light: {
      chipBg: '#E8F1FC',
      chipText: '#0052AD',
      bannerBg: '#1D4ED8',
      bannerText: '#FFFFFF',
    },
    dark: {
      chipBg: '#0F294A',
      chipText: '#93C5FD',
      bannerBg: '#1E3A8A',
      bannerText: '#FFFFFF',
    },
  },
  music: {
    label: 'Música',
    icon: 'musical-notes-outline',
    light: {
      chipBg: '#F3E8FF',
      chipText: '#6B21A8',
      bannerBg: '#6B21A8',
      bannerText: '#FFFFFF',
    },
    dark: {
      chipBg: '#2E1065',
      chipText: '#E9D5FF',
      bannerBg: '#4C1D95',
      bannerText: '#FFFFFF',
    },
  },
  sports: {
    label: 'Deportes',
    icon: 'fitness-outline',
    light: {
      chipBg: '#E6F6EC',
      chipText: '#14532D',
      bannerBg: '#166534',
      bannerText: '#FFFFFF',
    },
    dark: {
      chipBg: '#0A3320',
      chipText: '#86EFAC',
      bannerBg: '#14532D',
      bannerText: '#FFFFFF',
    },
  },
  community: {
    label: 'Comunidad',
    icon: 'people-outline',
    light: {
      chipBg: '#FEF3C7',
      chipText: '#78350F',
      bannerBg: '#92400E',
      bannerText: '#FFFFFF',
    },
    dark: {
      chipBg: '#422006',
      chipText: '#FDE68A',
      bannerBg: '#78350F',
      bannerText: '#FFFFFF',
    },
  },
  study: {
    label: 'Estudio',
    icon: 'book-outline',
    light: {
      chipBg: '#E0F2FE',
      chipText: '#075985',
      bannerBg: '#075985',
      bannerText: '#FFFFFF',
    },
    dark: {
      chipBg: '#082F49',
      chipText: '#7DD3FC',
      bannerBg: '#0C4A6E',
      bannerText: '#FFFFFF',
    },
  },
  other: {
    label: 'Otros',
    icon: 'sparkles-outline',
    light: {
      chipBg: '#E5E5EA',
      chipText: '#3A3A3C',
      bannerBg: '#3A3A3C',
      bannerText: '#FFFFFF',
    },
    dark: {
      chipBg: '#2C2C2E',
      chipText: '#E5E5EA',
      bannerBg: '#3A3A3C',
      bannerText: '#FFFFFF',
    },
  },
};

export function getCategoryStyle(
  category: EventCategory,
  scheme: 'light' | 'dark' | null | undefined
): CategorySchemeColors {
  const meta = CATEGORY_META[category];
  return scheme === 'dark' ? meta.dark : meta.light;
}
