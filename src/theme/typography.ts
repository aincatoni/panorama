import type { TextStyle } from 'react-native';

export const TYPOGRAPHY: Record<
  | 'largeTitle'
  | 'title1'
  | 'title2'
  | 'title3'
  | 'headline'
  | 'body'
  | 'callout'
  | 'subheadline'
  | 'footnote'
  | 'caption',
  Pick<TextStyle, 'fontSize' | 'lineHeight' | 'fontWeight'>
> = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700' },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600' },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  subheadline: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
};

/** Límites máximos de escalado Dynamic Type según rol visual, sin desactivar allowFontScaling. */
export const FONT_SCALE_LIMITS = {
  header: 1.35,
  control: 1.6,
  input: 1.6,
  content: 2.0,
} as const;

/** Estilo base para TextInput de una línea sin lineHeight fijo para evitar recorte en Dynamic Type. */
export const INPUT_TEXT_STYLE: Pick<TextStyle, 'fontSize' | 'fontWeight'> = {
  fontSize: 17,
  fontWeight: '400',
};
