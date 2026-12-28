import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { sql } from 'drizzle-orm';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { signSessionToken, verifySessionToken } from './src/lib/auth-tokens.ts';
import { db, ensureDbConnection } from './src/db/index.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  authenticateCompanyStaff,
  ConflictError,
  createCompanyForUser,
  deleteCompanyByAdmin,
  ForbiddenAccessError,
  getCompanyState,
  getCompanySummaryById,
  getOrCreateUser,
  LicenseError,
  listAllCompaniesForAdmin,
  listCompanyStaffForAdminReset,
  listUserCompanies,
  registerStandaloneCompany,
  resetCompanyStaffPasswordByAdmin,
  syncCompanyState,
  updateCompanyLicense,
  updateCompanySupportAccess,
  type CompanyStatePayload,
  type CreateCompanyInput,
  type LicenseStatus,
} from './src/db/queries.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '25mb' }));

const allowedOrigins = new Set(
  (process.env['ALLOWED_ORIGINS'] || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  const origin = req.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Requested-With');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
  }

  if (req.path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
  }
  next();
});

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 20;

function getClientIp(req: express.Request): string {
  if (process.env['TRUST_CLOUDFLARE_IP'] === 'true') {
    const cfIp = req.headers['cf-connecting-ip'];
    if (typeof cfIp === 'string' && cfIp.trim()) {
      return cfIp.trim();
    }
  }
  return req.ip || 'unknown';
}

function checkAuthRateLimit(ip: string): boolean {
  const now = Date.now();
  if (loginAttempts.size > 2000) {
    for (const [k, v] of loginAttempts.entries()) {
      if (v.resetAt <= now) loginAttempts.delete(k);
    }
  }
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

const COMPANY_COOKIE_NAME = 'ertukasa_cs';
const COMPANY_COOKIE_MAX_AGE = 12 * 60 * 60;

function setCompanySessionCookie(res: express.Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `${COMPANY_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/api/auth; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${COMPANY_COOKIE_MAX_AGE}`,
  );
}

function clearCompanySessionCookie(res: express.Response): void {
  res.setHeader(
    'Set-Cookie',
    `${COMPANY_COOKIE_NAME}=; Path=/api/auth; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`,
  );
}

function readCookieValue(req: express.Request, cookieName: string): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  const parts = raw.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === cookieName) {
      const val = part.slice(idx + 1).trim();
      try {
        return decodeURIComponent(val);
      } catch {
        return val;
      }
    }
  }
  return null;
}

function hasTrustedRequestContext(req: express.Request): boolean {
  if (req.headers['x-requested-with'] === 'ErtuKasa') return true;
  const origin = req.headers.origin;
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.host === host) return true;
    } catch {
      return false;
    }
  }
  return false;
}

function getProgramOwnerEmails(): Set<string> {
  const raw = (process.env['PROGRAM_OWNER_EMAILS'] || 'yasarmanifatura@gmail.com').trim();
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

function isProgramOwner(req: AuthRequest): boolean {
  if (!req.user || req.companySession) return false;
  const email = (req.user.email || '').trim().toLowerCase();
  if (!email) return false;
  if (req.user.email_verified === false) return false;
  return getProgramOwnerEmails().has(email);
}

function requireProgramOwner(
  req: AuthRequest,
  res: express.Response,
  next: express.NextFunction,
): void {
  if (!isProgramOwner(req)) {
    res.status(403).json({ error: 'Bu işlem yalnızca program sahibine açıktır.' });
    return;
  }
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/auth/register-company', async (req, res) => {
  const ip = `reg:${getClientIp(req)}`;
  if (!checkAuthRateLimit(ip)) {
    res.status(429).json({ error: 'Çok fazla deneme yapıldı. Lütfen birkaç dakika bekleyin.' });
    return;
  }

  try {
    const body = (req.body || {}) as {
      name?: string;
      companyCode?: string;
      adminName?: string;
      adminPassword?: string;
      mainRegisterName?: string;
      boxCount?: number;
    };
    const result = await registerStandaloneCompany({
      name: String(body.name || ''),
      companyCode: body.companyCode ? String(body.companyCode) : undefined,
      adminName: body.adminName ? String(body.adminName) : undefined,
      adminPassword: String(body.adminPassword || ''),
      mainRegisterName: body.mainRegisterName ? String(body.mainRegisterName) : undefined,
      boxCount: Number(body.boxCount) || 0,
    });

    const token = signSessionToken({
      companyId: result.company.companyId,
      staffKey: result.staffKey,
      staffName: result.staffName,
      role: result.role,
    });

    setCompanySessionCookie(res, token);
    res.status(201).json({
      token,
      session: {
        mode: 'company',
        companyId: result.company.companyId,
        companyCode: result.company.firmaKod,
        staffKey: result.staffKey,
        staffName: result.staffName,
        role: result.role,
      },
      company: result.company,
      companies: [
        {
          id: result.company.companyId,
          name: result.company.firmaAd,
          companyCode: result.company.firmaKod,
          boxCount: result.company.kutuSayisi,
        },
      ],
    });
  } catch (error: unknown) {
    if (error instanceof ConflictError) {
      res.status(409).json({ error: error.message });
      return;
    }
    console.error('POST /api/auth/register-company failed:', error);
    const message = error instanceof Error ? error.message : 'Firma hesabı oluşturulamadı.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/auth/company-login', async (req, res) => {
  const loginKey = `login:${getClientIp(req)}`;
  if (!checkAuthRateLimit(loginKey)) {
    res.status(429).json({ error: 'Çok fazla hatalı giriş denemesi. Lütfen biraz bekleyin.' });
    return;
  }

  try {
    const body = (req.body || {}) as {
      companyCode?: string;
      username?: string;
      password?: string;
    };
    const companyCode = String(body.companyCode || '').trim();
    const username = String(body.username || '').trim();
    const password = String(body.password || '').trim();
    if (!companyCode || !username || !password) {
      res.status(400).json({ error: 'Firma kodu, kullanıcı adı ve şifre zorunludur.' });
      return;
    }

    const verified = await authenticateCompanyStaff(companyCode, username, password);
    if (!verified) {
      res.status(401).json({ error: 'Firma kodu, kullanıcı adı veya şifre hatalı.' });
      return;
    }
    loginAttempts.delete(loginKey);

    const companyState = await getCompanyState(verified.companyId, {
      staffKey: verified.staffKey,
      staffRole: verified.role,
    });
    if (!companyState) {
      res.status(404).json({ error: 'Firma bulunamadı.' });
      return;
    }

    const token = signSessionToken({
      companyId: verified.companyId,
      staffKey: verified.staffKey,
      staffName: verified.staffName,
      role: verified.role,
    });

    setCompanySessionCookie(res, token);
    res.json({
      token,
      session: {
        mode: 'company',
        companyId: verified.companyId,
        companyCode: verified.companyCode,
        staffKey: verified.staffKey,
        staffName: verified.staffName,
        role: verified.role,
      },
      company: companyState,
      companies: [
        {
          id: companyState.companyId,
          name: companyState.firmaAd,
          companyCode: companyState.firmaKod,
          boxCount: companyState.kutuSayisi,
        },
      ],
    });
  } catch (error: unknown) {
    if (error instanceof LicenseError) {
      res.status(403).json({ error: error.message });
      return;
    }
    console.error('POST /api/auth/company-login failed:', error);
    const message = error instanceof Error ? error.message : 'Giriş yapılamadı.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/auth/company-session', async (req, res) => {
  if (!hasTrustedRequestContext(req)) {
    res.status(403).json({ error: 'Geçersiz istek kaynağı.' });
    return;
  }
  const cookieToken = readCookieValue(req, COMPANY_COOKIE_NAME);
  if (!cookieToken) {
    res.json({ authenticated: false });
    return;
  }
  const session = verifySessionToken(cookieToken);
  if (!session) {
    clearCompanySessionCookie(res);
    res.json({ authenticated: false });
    return;
  }

  try {
    const companyState = await getCompanyState(session.companyId, {
      staffKey: session.staffKey,
      staffRole: session.role,
    });
    if (!companyState) {
      clearCompanySessionCookie(res);
      res.json({ authenticated: false });
      return;
    }

    const freshToken = signSessionToken({
      companyId: session.companyId,
      staffKey: session.staffKey,
      staffName: session.staffName,
      role: session.role,
    });
    setCompanySessionCookie(res, freshToken);
    const companiesList = await getCompanySummaryById(session.companyId);

    res.json({
      authenticated: true,
      token: freshToken,
      session: {
        mode: 'company',
        companyId: companyState.companyId,
        companyCode: companyState.firmaKod || '',
        staffKey: session.staffKey,
        staffName: session.staffName,
        role: session.role,
      },
      company: companyState,
      companies: companiesList,
    });
  } catch (error: unknown) {
    if (error instanceof LicenseError) {
      clearCompanySessionCookie(res);
      res.json({ authenticated: false, reason: error.message });
      return;
    }
    console.error('GET /api/auth/company-session failed:', error);
    res.status(500).json({ error: 'Oturum geri yüklenemedi.' });
  }
});

app.post('/api/auth/company-logout', (req, res) => {
  if (!hasTrustedRequestContext(req)) {
    res.status(403).json({ error: 'Geçersiz istek kaynağı.' });
    return;
  }
  clearCompanySessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/companies', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (req.companySession) {
      const list = await getCompanySummaryById(req.companySession.companyId);
      res.json({
        session: { mode: 'company', ...req.companySession },
        isProgramOwner: false,
        companies: list,
      });
      return;
    }
    const dbUser = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );
    const list = await listUserCompanies(dbUser.id);
    res.json({
      user: { uid: dbUser.uid, email: dbUser.email },
      isProgramOwner: isProgramOwner(req),
      companies: list,
    });
  } catch (error: unknown) {
    console.error('GET /api/companies failed:', error);
    const message = error instanceof Error ? error.message : 'Firmalar alınamadı.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/companies', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user) {
      res.status(403).json({
        error: 'Firma içi oturumda yeni bağımsız firma açılamaz.',
      });
      return;
    }
    const ownerFlag = isProgramOwner(req);
    const body = (req.body || {}) as CreateCompanyInput;
    const name = String(body.name || body.seedState?.firmaAd || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Firma adı boş olamaz.' });
      return;
    }

    const dbUser = await getOrCreateUser(
      req.user.uid,
      req.user.email ?? '',
      req.user.name ?? null,
    );
    const existingList = await listUserCompanies(dbUser.id);
    if (!ownerFlag && existingList.length >= 1) {
      res.status(403).json({
        error: 'Ek firma açma yetkisi yalnızca program sahibine aittir.',
      });
      return;
    }

    const companyState = await createCompanyForUser(
      dbUser.id,
      { ...body, name },
      { isProgramOwner: ownerFlag },
    );
    const companiesList = await listUserCompanies(dbUser.id);
    res.status(201).json({ company: companyState, companies: companiesList });
  } catch (error: unknown) {
    if (error instanceof ConflictError) {
      res.status(409).json({ error: error.message });
      return;
    }
    if (error instanceof LicenseError) {
      res.status(403).json({ error: error.message });
      return;
    }
    console.error('POST /api/companies failed:', error);
    const message = error instanceof Error ? error.message : 'Firma oluşturulamadı.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/companies/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const companyId = Number(req.params['id']);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      res.status(400).json({ error: 'Geçersiz firma numarası.' });
      return;
    }

    if (req.companySession) {
      if (req.companySession.companyId !== companyId) {
        res.status(403).json({ error: 'Bu firmaya erişim yetkiniz yok.' });
        return;
      }
      const state = await getCompanyState(companyId, {
        staffKey: req.companySession.staffKey,
        staffRole: req.companySession.role,
      });
      if (!state) {
        res.status(404).json({ error: 'Firma bulunamadı.' });
        return;
      }
      res.json({ company: state });
      return;
    }

    const ownerFlag = isProgramOwner(req);
    const dbUser = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );
    const state = await getCompanyState(companyId, {
      ownerUserId: dbUser.id,
      isProgramOwner: ownerFlag,
    });
    if (!state) {
      res.status(404).json({ error: 'Firma bulunamadı veya erişim yetkiniz yok.' });
      return;
    }
    res.json({ company: state });
  } catch (error: unknown) {
    if (error instanceof LicenseError || error instanceof ForbiddenAccessError) {
      res.status(403).json({ error: error.message });
      return;
    }
    console.error('GET /api/companies/:id failed:', error);
    const message = error instanceof Error ? error.message : 'Firma verisi yüklenemedi.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/companies/:id/support-access', requireAuth, async (req: AuthRequest, res) => {
  try {
    const companyId = Number(req.params['id']);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      res.status(400).json({ error: 'Geçersiz firma numarası.' });
      return;
    }

    const body = (req.body || {}) as {
      action?: 'grant' | 'revoke' | string;
      durationHours?: number;
    };
    const action = body.action === 'grant' ? 'grant' : 'revoke';
    const durationHours = Number(body.durationHours) || 1;

    if (req.companySession) {
      if (req.companySession.companyId !== companyId) {
        res.status(403).json({ error: 'Bu firmaya erişim yetkiniz yok.' });
        return;
      }
      const destekErisim = await updateCompanySupportAccess(
        companyId,
        {
          staffKey: req.companySession.staffKey,
          staffRole: req.companySession.role,
          actorName: req.companySession.staffName,
        },
        { action, durationHours },
      );
      if (!destekErisim) {
        res.status(404).json({ error: 'Firma bulunamadı.' });
        return;
      }
      res.json({ ok: true, destekErisim });
      return;
    }

    const dbUser = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );
    const destekErisim = await updateCompanySupportAccess(
      companyId,
      {
        ownerUserId: dbUser.id,
        actorName: dbUser.displayName || dbUser.email || 'Firma Sahibi',
      },
      { action, durationHours },
    );
    if (!destekErisim) {
      res.status(404).json({ error: 'Firma bulunamadı.' });
      return;
    }
    res.json({ ok: true, destekErisim });
  } catch (error: unknown) {
    if (error instanceof ForbiddenAccessError) {
      res.status(403).json({ error: error.message });
      return;
    }
    console.error('POST /api/companies/:id/support-access failed:', error);
    const message = error instanceof Error ? error.message : 'Destek erişim izni güncellenemedi.';
    res.status(500).json({ error: message });
  }
});

app.put('/api/companies/:id/state', requireAuth, async (req: AuthRequest, res) => {
  try {
    const companyId = Number(req.params['id']);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      res.status(400).json({ error: 'Geçersiz firma numarası.' });
      return;
    }
    const payload = (req.body || {}) as CompanyStatePayload;

    if (req.companySession) {
      if (req.companySession.companyId !== companyId) {
        res.status(403).json({ error: 'Bu firmaya erişim yetkiniz yok.' });
        return;
      }
      const ok = await syncCompanyState(companyId, payload, {
        staffKey: req.companySession.staffKey,
        staffRole: req.companySession.role,
      });
      if (!ok) {
        res.status(404).json({ error: 'Firma bulunamadı.' });
        return;
      }
      const companiesList = await getCompanySummaryById(companyId);
      res.json({ ok: true, companies: companiesList });
      return;
    }

    const ownerFlag = isProgramOwner(req);
    const dbUser = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
    );
    const ok = await syncCompanyState(companyId, payload, {
      ownerUserId: dbUser.id,
      isProgramOwner: ownerFlag,
    });
    if (!ok) {
      res.status(404).json({ error: 'Firma bulunamadı veya erişim yetkiniz yok.' });
      return;
    }
    const companiesList = await listUserCompanies(dbUser.id);
    res.json({ ok: true, companies: companiesList });
  } catch (error: unknown) {
    if (error instanceof ConflictError) {
      res.status(400).json({ error: error.message });
      return;
    }
    if (error instanceof LicenseError || error instanceof ForbiddenAccessError) {
      res.status(403).json({ error: error.message });
      return;
    }
    console.error('PUT /api/companies/:id/state failed:', error);
    const message = error instanceof Error ? error.message : 'Veriler kaydedilemedi.';
    res.status(500).json({ error: message });
  }
});

app.delete('/api/companies/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    if (!req.user || !isProgramOwner(req)) {
      res.status(403).json({ error: 'Firma silme işlemi yalnızca program sahibine aittir.' });
      return;
    }
    const companyId = Number(req.params['id']);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      res.status(400).json({ error: 'Geçersiz firma numarası.' });
      return;
    }
    const dbUser = await getOrCreateUser(
      req.user.uid,
      req.user.email ?? '',
      req.user.name ?? null,
    );
    const outcome = await deleteCompanyByAdmin(companyId);
    if (outcome.status === 'NOT_FOUND') {
      res.status(404).json({ error: 'Firma bulunamadı.' });
      return;
    }
    if (outcome.status === 'LAST_COMPANY') {
      res.status(400).json({ error: 'Son kalan firma silinemez.' });
      return;
    }
    const companiesList = await listUserCompanies(dbUser.id);
    res.json({ ok: true, companies: companiesList });
  } catch (error: unknown) {
    console.error('DELETE /api/companies/:id failed:', error);
    const message = error instanceof Error ? error.message : 'Firma silinemedi.';
    res.status(500).json({ error: message });
  }
});

app.get(
  '/api/admin/companies',
  requireAuth,
  requireProgramOwner,
  async (req: AuthRequest, res) => {
    try {
      const dbUser = await getOrCreateUser(
        req.user!.uid,
        req.user!.email ?? '',
        req.user!.name ?? null,
      );
      const companiesList = await listAllCompaniesForAdmin(dbUser.id);
      res.json({ companies: companiesList });
    } catch (error: unknown) {
      console.error('GET /api/admin/companies failed:', error);
      const message = error instanceof Error ? error.message : 'Firma listesi alınamadı.';
      res.status(500).json({ error: message });
    }
  },
);

app.post(
  '/api/admin/companies',
  requireAuth,
  requireProgramOwner,
  async (req: AuthRequest, res) => {
    try {
      const body = (req.body || {}) as CreateCompanyInput;
      const name = String(body.name || '').trim();
      if (!name) {
        res.status(400).json({ error: 'Firma adı boş olamaz.' });
        return;
      }
      const dbUser = await getOrCreateUser(
        req.user!.uid,
        req.user!.email ?? '',
        req.user!.name ?? null,
      );
      const customerOwner = await getOrCreateUser(
        `org_${crypto.randomUUID()}`,
        '',
        name,
      );
      const companyState = await createCompanyForUser(
        customerOwner.id,
        { ...body, name },
        { isProgramOwner: true, isCustomerOrg: true },
      );
      const adminList = await listAllCompaniesForAdmin(dbUser.id);
      const userCompanies = await listUserCompanies(dbUser.id);
      res.status(201).json({
        company: {
          companyId: companyState?.companyId,
          firmaAd: companyState?.firmaAd,
          firmaKod: companyState?.firmaKod,
        },
        adminCompanies: adminList,
        companies: userCompanies,
      });
    } catch (error: unknown) {
      if (error instanceof ConflictError) {
        res.status(409).json({ error: error.message });
        return;
      }
      console.error('POST /api/admin/companies failed:', error);
      const message = error instanceof Error ? error.message : 'Firma oluşturulamadı.';
      res.status(500).json({ error: message });
    }
  },
);

app.get(
  '/api/admin/companies/:id/staff',
  requireAuth,
  requireProgramOwner,
  async (req: AuthRequest, res) => {
    try {
      const companyId = Number(req.params['id']);
      if (!Number.isInteger(companyId) || companyId <= 0) {
        res.status(400).json({ error: 'Geçersiz firma numarası.' });
        return;
      }
      const info = await listCompanyStaffForAdminReset(companyId);
      if (!info) {
        res.status(404).json({ error: 'Firma bulunamadı.' });
        return;
      }
      res.json(info);
    } catch (error: unknown) {
      console.error('GET /api/admin/companies/:id/staff failed:', error);
      const message = error instanceof Error ? error.message : 'Kullanıcı listesi alınamadı.';
      res.status(500).json({ error: message });
    }
  },
);

app.post(
  '/api/admin/companies/:id/reset-password',
  requireAuth,
  requireProgramOwner,
  async (req: AuthRequest, res) => {
    try {
      const companyId = Number(req.params['id']);
      if (!Number.isInteger(companyId) || companyId <= 0) {
        res.status(400).json({ error: 'Geçersiz firma numarası.' });
        return;
      }
      const body = (req.body || {}) as {
        staffKey?: string;
        newPassword?: string;
      };
      const outcome = await resetCompanyStaffPasswordByAdmin(
        companyId,
        String(body.staffKey || ''),
        String(body.newPassword || ''),
      );
      if (!outcome) {
        res.status(404).json({ error: 'Firma bulunamadı.' });
        return;
      }
      res.json({ ok: true, reset: outcome });
    } catch (error: unknown) {
      if (error instanceof ConflictError) {
        res.status(400).json({ error: error.message });
        return;
      }
      console.error('POST /api/admin/companies/:id/reset-password failed:', error);
      const message = error instanceof Error ? error.message : 'Şifre sıfırlanamadı.';
      res.status(500).json({ error: message });
    }
  },
);

app.put(
  '/api/admin/companies/:id/license',
  requireAuth,
  requireProgramOwner,
  async (req: AuthRequest, res) => {
    try {
      const companyId = Number(req.params['id']);
      if (!Number.isInteger(companyId) || companyId <= 0) {
        res.status(400).json({ error: 'Geçersiz firma numarası.' });
        return;
      }
      const dbUser = await getOrCreateUser(
        req.user!.uid,
        req.user!.email ?? '',
        req.user!.name ?? null,
      );
      const body = (req.body || {}) as {
        licenseStatus?: LicenseStatus;
        addDays?: number | null;
        expiresAt?: string | null;
        unlimited?: boolean;
        licenseNote?: string;
      };
      const updated = await updateCompanyLicense(companyId, body);
      if (!updated) {
        res.status(404).json({ error: 'Firma bulunamadı.' });
        return;
      }
      const adminList = await listAllCompaniesForAdmin(dbUser.id);
      res.json({ company: updated, companies: adminList });
    } catch (error: unknown) {
      console.error('PUT /api/admin/companies/:id/license failed:', error);
      const message = error instanceof Error ? error.message : 'Lisans güncellenemedi.';
      res.status(500).json({ error: message });
    }
  },
);

app.delete(
  '/api/admin/companies/:id',
  requireAuth,
  requireProgramOwner,
  async (req: AuthRequest, res) => {
    try {
      const companyId = Number(req.params['id']);
      if (!Number.isInteger(companyId) || companyId <= 0) {
        res.status(400).json({ error: 'Geçersiz firma numarası.' });
        return;
      }
      const dbUser = await getOrCreateUser(
        req.user!.uid,
        req.user!.email ?? '',
        req.user!.name ?? null,
      );
      const outcome = await deleteCompanyByAdmin(companyId);
      if (outcome.status === 'NOT_FOUND') {
        res.status(404).json({ error: 'Firma bulunamadı.' });
        return;
      }
      if (outcome.status === 'LAST_COMPANY') {
        res.status(400).json({ error: 'Sistemdeki son kalan firma silinemez.' });
        return;
      }
      const adminList = await listAllCompaniesForAdmin(dbUser.id);
      res.json({ ok: true, companies: adminList });
    } catch (error: unknown) {
      console.error('DELETE /api/admin/companies/:id failed:', error);
      const message = error instanceof Error ? error.message : 'Firma silinemedi.';
      res.status(500).json({ error: message });
    }
  },
);

const metricsAttempts = new Map<string, { count: number; resetAt: number }>();
const METRICS_WINDOW_MS = 60 * 60 * 1000;

function checkSimpleRateLimit(bucket: string, ip: string, maxAttempts: number): boolean {
  const now = Date.now();
  if (metricsAttempts.size > 4000) {
    for (const [k, v] of metricsAttempts.entries()) {
      if (v.resetAt <= now) metricsAttempts.delete(k);
    }
  }
  const key = `${bucket}:${ip}`;
  const entry = metricsAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    metricsAttempts.set(key, { count: 1, resetAt: now + METRICS_WINDOW_MS });
    return true;
  }
  if (entry.count >= maxAttempts) return false;
  entry.count += 1;
  return true;
}

function istanbulDayKey(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(d);
}

function isLikelyBot(uaHeader: unknown): boolean {
  if (typeof uaHeader !== 'string' || !uaHeader.trim()) return true;
  return /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime/i.test(uaHeader);
}

async function ensureSiteMetricsTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS site_metrics (
      day_key text PRIMARY KEY,
      visits integer NOT NULL DEFAULT 0,
      downloads integer NOT NULL DEFAULT 0,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

app.post('/api/metrics/visit', async (req, res) => {
  try {
    const ip = getClientIp(req);
    if (isLikelyBot(req.headers['user-agent']) || !checkSimpleRateLimit('visit', ip, 20)) {
      res.json({ ok: true });
      return;
    }
    const dayKey = istanbulDayKey();
    await db.execute(sql`
      INSERT INTO site_metrics (day_key, visits, downloads, updated_at)
      VALUES (${dayKey}, 1, 0, now())
      ON CONFLICT (day_key)
      DO UPDATE SET visits = site_metrics.visits + 1, updated_at = now()
    `);
    res.json({ ok: true });
  } catch (err) {
    console.warn('POST /api/metrics/visit skipped:', err instanceof Error ? err.message : err);
    res.json({ ok: true });
  }
});

app.get('/api/download/local', async (req, res) => {
  const prodPath = path.resolve(__dirname, 'dist', 'indir', 'ErtuKasa-Yerel.html');
  const devPath = path.resolve(__dirname, 'public', 'indir', 'ErtuKasa-Yerel.html');
  const filePath = fs.existsSync(prodPath) ? prodPath : fs.existsSync(devPath) ? devPath : null;
  if (!filePath) {
    res.status(404).send('İndirilebilir dosya bulunamadı.');
    return;
  }

  const ip = getClientIp(req);
  if (!isLikelyBot(req.headers['user-agent']) && checkSimpleRateLimit('download', ip, 30)) {
    const dayKey = istanbulDayKey();
    db.execute(sql`
      INSERT INTO site_metrics (day_key, visits, downloads, updated_at)
      VALUES (${dayKey}, 0, 1, now())
      ON CONFLICT (day_key)
      DO UPDATE SET downloads = site_metrics.downloads + 1, updated_at = now()
    `).catch((err) => {
      console.warn('Download counter increment skipped:', err instanceof Error ? err.message : err);
    });
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="ErtuKasa-Yerel.html"');
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(filePath);
});

app.get(
  '/api/admin/metrics',
  requireAuth,
  requireProgramOwner,
  async (_req: AuthRequest, res) => {
    try {
      const todayKey = istanbulDayKey(0);
      const sevenDaysAgoKey = istanbulDayKey(-6);
      const result = await db.execute(sql`
        SELECT
          COALESCE(SUM(visits), 0)::int AS total_visits,
          COALESCE(SUM(CASE WHEN day_key = ${todayKey} THEN visits ELSE 0 END), 0)::int AS today_visits,
          COALESCE(SUM(CASE WHEN day_key >= ${sevenDaysAgoKey} THEN visits ELSE 0 END), 0)::int AS last7_visits,
          COALESCE(SUM(downloads), 0)::int AS total_downloads,
          COALESCE(SUM(CASE WHEN day_key = ${todayKey} THEN downloads ELSE 0 END), 0)::int AS today_downloads,
          COALESCE(SUM(CASE WHEN day_key >= ${sevenDaysAgoKey} THEN downloads ELSE 0 END), 0)::int AS last7_downloads
        FROM site_metrics
      `);
      const row = (result.rows && result.rows[0] ? result.rows[0] : {}) as Record<string, unknown>;
      res.json({
        totalVisits: Number(row['total_visits'] || 0),
        todayVisits: Number(row['today_visits'] || 0),
        last7DaysVisits: Number(row['last7_visits'] || 0),
        totalDownloads: Number(row['total_downloads'] || 0),
        todayDownloads: Number(row['today_downloads'] || 0),
        last7DaysDownloads: Number(row['last7_downloads'] || 0),
      });
    } catch (error: unknown) {
      console.error('GET /api/admin/metrics failed:', error);
      res.status(500).json({ error: 'Ziyaret istatistikleri alınamadı.' });
    }
  },
);

async function startServer() {
  await ensureDbConnection();
  try {
    await ensureSiteMetricsTable();
  } catch (err) {
    console.warn('ensureSiteMetricsTable skipped:', err instanceof Error ? err.message : err);
  }
  const port = Number(process.env['PORT']) || 3000;
  const isProduction = process.env['NODE_ENV'] === 'production' || Boolean(process.env['RENDER']);
  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
