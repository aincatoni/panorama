import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { TEST_IDS } from '../src/constants/testIds';
import { MIN_TOUCH_TARGET } from '../src/theme/spacing';

const REPO_ROOT = join(import.meta.dir, '..');
const SRC_DIR = join(REPO_ROOT, 'src');

function walkFiles(dir: string, extRegex: RegExp, ignoreDirs: string[] = []): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (!ignoreDirs.includes(entry)) {
        results.push(...walkFiles(full, extRegex, ignoreDirs));
      }
      continue;
    }
    if (extRegex.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

function extractOpeningTags(source: string, tagName: string): { line: number; tag: string }[] {
  const tags: { line: number; tag: string }[] = [];
  const needle = `<${tagName}`;
  let idx = 0;

  while (idx < source.length) {
    const start = source.indexOf(needle, idx);
    if (start === -1) {
      break;
    }
    const nextChar = source[start + needle.length];
    if (nextChar && !/[\s>]/.test(nextChar)) {
      idx = start + needle.length;
      continue;
    }

    let braceDepth = 0;
    let inString: '"' | "'" | '`' | null = null;
    let pos = start + needle.length;

    while (pos < source.length) {
      const ch = source[pos];
      if (inString) {
        if (ch === '\\') {
          pos += 2;
          continue;
        }
        if (ch === inString) {
          inString = null;
        }
        pos += 1;
        continue;
      }

      if (ch === '"' || ch === "'" || ch === '`') {
        inString = ch;
      } else if (ch === '{') {
        braceDepth += 1;
      } else if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (ch === '>' && braceDepth === 0) {
        const line = source.slice(0, start).split('\n').length;
        tags.push({ line, tag: source.slice(start, pos + 1) });
        pos += 1;
        break;
      }
      pos += 1;
    }

    idx = pos;
  }

  return tags;
}

function collectTestIds(obj: unknown, path = 'TEST_IDS'): { path: string; id: string }[] {
  if (typeof obj === 'string') {
    return [{ path, id: obj }];
  }
  if (!obj || typeof obj !== 'object') {
    return [];
  }
  const items: { path: string; id: string }[] = [];
  for (const [key, value] of Object.entries(obj)) {
    items.push(...collectTestIds(value, `${path}.${key}`));
  }
  return items;
}

const findings: string[] = [];

if (MIN_TOUCH_TARGET < 44) {
  findings.push(`[A11Y-03] MIN_TOUCH_TARGET es ${MIN_TOUCH_TARGET} (< 44 pt)`);
}

const uiFiles = [
  ...walkFiles(join(SRC_DIR, 'app'), /\.tsx$/),
  ...walkFiles(join(SRC_DIR, 'components'), /\.tsx$/),
];

for (const file of uiFiles) {
  const rel = relative(REPO_ROOT, file);
  const content = readFileSync(file, 'utf8');

  for (const tagName of ['Pressable', 'TouchableOpacity']) {
    for (const { line, tag } of extractOpeningTags(content, tagName)) {
      if (!tag.includes('accessibilityLabel')) {
        findings.push(`[A11Y-04] ${rel}:${line} <${tagName}> sin accessibilityLabel`);
      }
      if (!tag.includes('accessibilityRole')) {
        findings.push(`[A11Y-04] ${rel}:${line} <${tagName}> sin accessibilityRole`);
      }
    }
  }

  for (const { line, tag } of extractOpeningTags(content, 'TextInput')) {
    if (!tag.includes('accessibilityLabel')) {
      findings.push(`[A11Y-04] ${rel}:${line} <TextInput> sin accessibilityLabel`);
    }
  }
}

const testIdEntries = collectTestIds(TEST_IDS);
const seenIds = new Set<string>();
for (const { path, id } of testIdEntries) {
  if (!id.trim() || !/^[a-z0-9-]+$/.test(id)) {
    findings.push(`[A11Y-05] ${path} tiene formato inválido: "${id}"`);
  }
  if (seenIds.has(id)) {
    findings.push(`[A11Y-05] testID duplicado "${id}" en ${path}`);
  }
  seenIds.add(id);
}

const allSrcFiles = walkFiles(SRC_DIR, /\.(ts|tsx)$/, ['__tests__']);
for (const file of allSrcFiles) {
  const rel = relative(REPO_ROOT, file);
  const content = readFileSync(file, 'utf8');
  if (/allowFontScaling\s*=\s*\{\s*false\s*\}/.test(content)) {
    findings.push(`[A11Y-06] ${rel} deshabilita Dynamic Type (allowFontScaling={false})`);
  }
}

if (findings.length > 0) {
  process.stderr.write(`Auditoría de accesibilidad fallida (${findings.length} hallazgos):\n`);
  for (const item of findings) {
    process.stderr.write(` - ${item}\n`);
  }
  process.exit(1);
}

process.stdout.write(
  `[audit:a11y] OK — ${uiFiles.length} vistas/componentes, ${testIdEntries.length} TEST_IDS y Dynamic Type verificados (0 hallazgos).\n`
);
