import { describe, expect, it } from 'bun:test';
import {
  contrastRatio,
  meetsWcagAA,
  parseHexColor,
  relativeLuminance,
  resolveAnimationDuration,
} from '../domain/contrast';
import {
  CATEGORY_META,
  getCategoryStyle,
} from '../theme/categories';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../theme/spacing';
import { DARK_COLORS, getThemeColors, LIGHT_COLORS, type ThemeColors } from '../theme/tokens';
import {
  FONT_SCALE_LIMITS,
  INPUT_TEXT_STYLE,
  TYPOGRAPHY,
} from '../theme/typography';
import type { EventCategory } from '../types/event';

function assertThemeContrast(colors: ThemeColors, label: string): void {
  const normalTextPairs: [string, string, string][] = [
    ['textPrimary on background', colors.textPrimary, colors.background],
    ['textPrimary on surface', colors.textPrimary, colors.surface],
    ['textPrimary on surfaceElevated', colors.textPrimary, colors.surfaceElevated],
    ['textSecondary on background', colors.textSecondary, colors.background],
    ['textSecondary on surface', colors.textSecondary, colors.surface],
    ['onPrimary on primary', colors.onPrimary, colors.primary],
    ['link on background', colors.link, colors.background],
    ['link on surface', colors.link, colors.surface],
    ['onDestructive on destructive', colors.onDestructive, colors.destructive],
    ['destructiveText on background', colors.destructiveText, colors.background],
    ['destructiveText on surface', colors.destructiveText, colors.surface],
    ['successText on background', colors.successText, colors.background],
    ['successText on surface', colors.successText, colors.surface],
    ['warningText on background', colors.warningText, colors.background],
    ['warningText on surface', colors.warningText, colors.surface],
  ];

  for (const [pairName, fg, bg] of normalTextPairs) {
    const ratio = contrastRatio(fg, bg);
    expect(
      meetsWcagAA(fg, bg, 'normal'),
      `${label} ${pairName} (${fg} vs ${bg}) tuvo ratio ${ratio.toFixed(2)}:1 (< 4.5:1)`
    ).toBe(true);
  }

  const uiPairs: [string, string, string][] = [
    ['border on background', colors.border, colors.background],
    ['border on surface', colors.border, colors.surface],
  ];

  for (const [pairName, fg, bg] of uiPairs) {
    const ratio = contrastRatio(fg, bg);
    expect(
      meetsWcagAA(fg, bg, 'large'),
      `${label} ${pairName} (${fg} vs ${bg}) tuvo ratio ${ratio.toFixed(2)}:1 (< 3.0:1)`
    ).toBe(true);
  }
}

describe('Accesibilidad WCAG 2.1 AA y Apple HIG (A11Y-01, A11Y-02, A11Y-03, A11Y-06)', () => {
  it('calcula luminancia y ratio de contraste WCAG correctamente', () => {
    expect(parseHexColor('#FFFFFF')).toEqual({ r: 255, g: 255, b: 255 });
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#FFFFFF')).toBe(1);
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(meetsWcagAA('#000000', '#FFFFFF', 'normal')).toBe(true);
  });

  it('A11Y-01: cumple contraste WCAG AA en toda la paleta Light Mode (R21)', () => {
    assertThemeContrast(LIGHT_COLORS, 'Light');
    expect(getThemeColors('light')).toEqual(LIGHT_COLORS);
  });

  it('A11Y-02: cumple contraste WCAG AA en toda la paleta Dark Mode (R21)', () => {
    assertThemeContrast(DARK_COLORS, 'Dark');
    expect(getThemeColors('dark')).toEqual(DARK_COLORS);
  });

  it('A11Y-03: garantiza área táctil mínima >= 44 pt y grilla de 8 pt (R21)', () => {
    expect(MIN_TOUCH_TARGET).toBeGreaterThanOrEqual(44);
    expect(SPACING.xs).toBe(4);
    expect(SPACING.sm).toBe(8);
    expect(SPACING.md).toBe(16);
    expect(SPACING.lg).toBe(24);
    expect(SPACING.xl).toBe(32);
    expect(RADIUS.md).toBe(12);
    expect(TYPOGRAPHY.largeTitle.fontSize).toBeGreaterThanOrEqual(32);
    expect(TYPOGRAPHY.body.fontSize).toBeGreaterThanOrEqual(16);
  });

  it('A11Y-06: desactiva duración de animaciones cuando Reduce Motion está activo (R22)', () => {
    expect(resolveAnimationDuration(300, true)).toBe(0);
    expect(resolveAnimationDuration(300, false)).toBe(300);
  });

  it('A11Y-07: define límites seguros de Dynamic Type e inputs sin lineHeight fijo (R22)', () => {
    expect(FONT_SCALE_LIMITS.header).toBeGreaterThanOrEqual(1.25);
    expect(FONT_SCALE_LIMITS.control).toBeGreaterThanOrEqual(1.5);
    expect(FONT_SCALE_LIMITS.input).toBeGreaterThanOrEqual(1.5);
    expect(FONT_SCALE_LIMITS.content).toBeGreaterThanOrEqual(2.0);
    expect(INPUT_TEXT_STYLE.fontSize).toBeGreaterThanOrEqual(16);
    expect('lineHeight' in INPUT_TEXT_STYLE).toBe(false);
  });

  it('A11Y-01b / A11Y-02b: categorías tienen etiqueta, ícono y contraste WCAG AA en Light y Dark Mode', () => {
    const categories: EventCategory[] = [
      'tech',
      'music',
      'sports',
      'community',
      'study',
      'other',
    ];

    for (const category of categories) {
      const meta = CATEGORY_META[category];
      expect(meta.label.trim().length).toBeGreaterThan(2);
      expect(meta.icon.trim().length).toBeGreaterThan(2);

      for (const scheme of ['light', 'dark'] as const) {
        const style = getCategoryStyle(category, scheme);
        const chipRatio = contrastRatio(style.chipText, style.chipBg);
        expect(
          meetsWcagAA(style.chipText, style.chipBg, 'normal'),
          `Chip ${category} (${scheme}) tuvo ratio ${chipRatio.toFixed(2)}:1 (< 4.5:1)`
        ).toBe(true);

        const bannerRatio = contrastRatio(style.bannerText, style.bannerBg);
        expect(
          meetsWcagAA(style.bannerText, style.bannerBg, 'normal'),
          `Banner ${category} (${scheme}) tuvo ratio ${bannerRatio.toFixed(2)}:1 (< 4.5:1)`
        ).toBe(true);
      }
    }
  });
});
