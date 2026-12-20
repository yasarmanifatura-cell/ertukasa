import crypto from 'node:crypto';

const SESSION_SIGNING_KEY =
  process.env['SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');

const TOKEN_PREFIX = 'etk1.';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export interface CompanyTokenPayload {
  companyId: number;
  staffKey: string;
  staffName: string;
  role: 'yonetici' | 'saha';
  exp: number;
}

export function hashSecret(plain: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(plain, salt, 64, (err, derived) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`${salt}:${derived.toString('hex')}`);
    });
  });
}

export function verifySecret(plain: string, stored: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = stored.split(':');
    if (parts.length !== 2) {
      resolve(false);
      return;
    }
    const [salt, expectedHex] = parts;
    if (!salt || !expectedHex) {
      resolve(false);
      return;
    }
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    crypto.scrypt(plain, salt, 64, (err, derived) => {
      if (err || derived.length !== expectedBuf.length) {
        resolve(false);
        return;
      }
      resolve(crypto.timingSafeEqual(derived, expectedBuf));
    });
  });
}

export function signSessionToken(
  data: Omit<CompanyTokenPayload, 'exp'>,
): string {
  const payload: CompanyTokenPayload = {
    ...data,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  return `${TOKEN_PREFIX}${encoded}.${sig}`;
}

export function verifySessionToken(token: string): CompanyTokenPayload | null {
  if (!token.startsWith(TOKEN_PREFIX)) return null;
  const rest = token.slice(TOKEN_PREFIX.length);
  const dotIdx = rest.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = rest.slice(0, dotIdx);
  const sig = rest.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as CompanyTokenPayload;
    if (
      !parsed ||
      typeof parsed.companyId !== 'number' ||
      typeof parsed.staffKey !== 'string' ||
      (parsed.role !== 'yonetici' && parsed.role !== 'saha') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isCompanySessionToken(token: string): boolean {
  return token.startsWith(TOKEN_PREFIX);
}
