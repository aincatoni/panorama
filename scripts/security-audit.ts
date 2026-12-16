import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const REPO_ROOT = join(import.meta.dir, '..');
const SRC_DIR = join(REPO_ROOT, 'src');

function walkSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (entry !== '__tests__' && entry !== 'node_modules') {
        results.push(...walkSourceFiles(full));
      }
      continue;
    }
    if (/\.(ts|tsx|js|jsx)$/.test(entry)) {
      results.push(full);
    }
  }
  return results;
}

const findings: string[] = [];
const srcFiles = walkSourceFiles(SRC_DIR);

const JWT_REGEX = /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/;
const SECRET_TOKENS = ['service_role', 'client_secret', 'sb_secret_'];
const BG_LOCATION_TOKENS = [
  'NSLocationAlwaysUsageDescription',
  'NSLocationAlwaysAndWhenInUseUsageDescription',
  'locationAlwaysPermission',
  'locationAlwaysAndWhenInUsePermission',
  'requestBackgroundPermissionsAsync',
  'getBackgroundPermissionsAsync',
  'startLocationUpdatesAsync',
];

for (const file of srcFiles) {
  const rel = relative(REPO_ROOT, file);
  const content = readFileSync(file, 'utf8');

  for (const secret of SECRET_TOKENS) {
    if (secret === 'client_secret' && rel === 'src/domain/redact.ts') {
      continue;
    }
    if (content.includes(secret)) {
      findings.push(`[SEC-01] ${rel} contiene token prohibido "${secret}"`);
    }
  }
  if (JWT_REGEX.test(content)) {
    findings.push(`[SEC-01] ${rel} contiene un JWT hardcodeado`);
  }
  if (rel !== 'src/adapters/devLogger.ts' && content.includes('console.')) {
    findings.push(`[SEC-05] ${rel} contiene console.* fuera de devLogger.ts`);
  }
  if (content.includes('http://')) {
    findings.push(`[SEC-06] ${rel} contiene URL insegura http://`);
  }
  for (const bg of BG_LOCATION_TOKENS) {
    if (content.includes(bg)) {
      findings.push(`[SEC-08] ${rel} referencia permiso/API en segundo plano "${bg}"`);
    }
  }
}

const appJson = readFileSync(join(REPO_ROOT, 'app.json'), 'utf8');
for (const secret of SECRET_TOKENS) {
  if (appJson.includes(secret)) {
    findings.push(`[SEC-01] app.json contiene "${secret}"`);
  }
}
for (const bg of BG_LOCATION_TOKENS) {
  if (appJson.includes(bg)) {
    findings.push(`[SEC-08] app.json contiene permiso de ubicación en segundo plano "${bg}"`);
  }
}

const gitignore = readFileSync(join(REPO_ROOT, '.gitignore'), 'utf8');
if (!gitignore.split('\n').some((line) => line.trim() === '.env')) {
  findings.push('[SEC-01] .gitignore no ignora .env');
}

const envExample = readFileSync(join(REPO_ROOT, '.env.example'), 'utf8');
if (JWT_REGEX.test(envExample)) {
  findings.push('[SEC-01] .env.example contiene un JWT real');
}

if (findings.length > 0) {
  process.stderr.write(`Auditoría de seguridad fallida (${findings.length} hallazgos):\n`);
  for (const item of findings) {
    process.stderr.write(` - ${item}\n`);
  }
  process.exit(1);
}

process.stdout.write(
  `[audit:security] OK — ${srcFiles.length} archivos en src/, app.json, .gitignore y .env.example verificados (0 hallazgos).\n`
);
