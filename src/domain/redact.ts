const SENSITIVE_KEYS = new Set([
  'password',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'token',
  'apikey',
  'secret',
  'client_secret',
]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function redactSensitiveData(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveData(item));
  }

  if (isPlainRecord(value)) {
    const result: Record<string, unknown> = {};
    for (const [key, entryValue] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = redactSensitiveData(entryValue);
      }
    }
    return result;
  }

  return value;
}
