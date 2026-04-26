const SENSITIVE_KEYS = new Set(
  [
    'password',
    'token',
    'refreshtoken',
    'accesstoken',
    'authorization',
    'refresh',
    'secret',
  ].map((k) => k.toLowerCase()),
);

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEYS.has(key.toLowerCase());
}

export function sanitizeForLog(input: unknown): unknown {
  if (input === null || input === undefined) {
    return input;
  }
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeForLog(item));
  }
  if (typeof input === 'object' && !Buffer.isBuffer(input)) {
    const o = input as Record<string, unknown>;
    if (o.constructor && o.constructor !== Object) {
      return '[Object]';
    }
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(o)) {
      if (isSensitiveKey(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeForLog(o[k]);
      }
    }
    return out;
  }
  return input;
}
