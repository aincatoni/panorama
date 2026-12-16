import { describe, expect, it } from 'bun:test';
import { TEST_IDS } from '../constants/testIds';

function collectTestIds(obj: unknown, path = 'TEST_IDS'): { path: string; id: string }[] {
  if (typeof obj === 'string') {
    return [{ path, id: obj }];
  }
  if (!obj || typeof obj !== 'object') {
    return [];
  }
  const results: { path: string; id: string }[] = [];
  for (const [key, value] of Object.entries(obj)) {
    results.push(...collectTestIds(value, `${path}.${key}`));
  }
  return results;
}

describe('Catálogo TEST_IDS (A11Y-05)', () => {
  it('contiene identificadores únicos, no vacíos y en kebab-case consistente', () => {
    const entries = collectTestIds(TEST_IDS);
    expect(entries.length).toBeGreaterThan(20);

    const seen = new Set<string>();
    for (const { path, id } of entries) {
      expect(id.trim().length, `${path} no puede estar vacío`).toBeGreaterThan(0);
      expect(
        /^[a-z0-9-]+$/.test(id),
        `${path} ("${id}") debe usar solo minúsculas, números y guiones`
      ).toBe(true);
      expect(seen.has(id), `testID duplicado "${id}" en ${path}`).toBe(false);
      seen.add(id);
    }
  });
});
