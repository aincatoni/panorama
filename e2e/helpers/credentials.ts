import fs from 'node:fs';
import path from 'node:path';

export interface E2ECredentials {
  email: string;
  password: string;
}

function parseDotEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) {
    return {};
  }
  const result: Record<string, string> = {};
  const lines = fs.readFileSync(filePath, 'utf8').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

export function getE2ECredentials(): E2ECredentials {
  const envEmail = process.env.E2E_EMAIL?.trim();
  const envPassword = process.env.E2E_PASSWORD?.trim();
  if (envEmail && envPassword) {
    return { email: envEmail, password: envPassword };
  }

  const parsed = parseDotEnvFile(path.resolve(process.cwd(), '.env'));
  const email = envEmail || parsed.E2E_EMAIL?.trim();
  const password = envPassword || parsed.E2E_PASSWORD?.trim();

  if (!email || !password) {
    throw new Error(
      'Faltan E2E_EMAIL y E2E_PASSWORD en las variables de entorno o en panorama/.env.'
    );
  }

  return { email, password };
}
