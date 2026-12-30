import crypto from 'node:crypto';
import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  companies,
  companyStaff,
  registers,
  transactions,
  users,
  type CariListItem,
  type KisiYetki,
  type YetkiAyar,
} from './schema.ts';
import { hashSecret, verifySecret } from '../lib/auth-tokens.ts';

export interface StaffPayload {
  id: string;
  ad: string;
  rol: 'yonetici' | 'saha' | string;
  sifre?: string;
  aramaYetki?: boolean;
  bakiyeYetki?: boolean;
  ozelOps?: Record<string, boolean>;
}

export interface RegisterPayload {
  id: string;
  ad: string;
  tur: 'ana' | 'saha' | string;
  aktif?: boolean;
  yetkiliIds?: string[];
}

export interface TransactionPayload {
  id: number;
  kasaId: string;
  tarih: string;
  tur: string;
  ad: string;
  banka?: string | null;
  hedefBanka?: string | null;
  kaynakKasa?: string | null;
  hedefKasa?: string | null;
  esId?: number | null;
  devirId?: number | null;
  teslimEdildi?: boolean;
  aciklama?: string;
  tutar: number;
  fotolar?: string[];
  kutular?: { s: boolean; m: boolean; k: boolean };
  olusturanId: string;
  olusturanAd: string;
}

export interface CompanyStatePayload {
  firmaAd?: string;
  kutuSayisi?: number;
  sonKutuSayisi?: number;
  sifreSor?: boolean;
  yetkiAyar?: YetkiAyar;
  aktifKulId?: string;
  aktifKasaId?: string;
  kullanicilar?: StaffPayload[];
  kasalar?: RegisterPayload[];
  kayitlar?: TransactionPayload[];
}

export interface CreateCompanyInput {
  name: string;
  companyCode?: string;
  boxCount?: number;
  adminName?: string;
  adminPin?: string;
  mainRegisterName?: string;
  fieldRegisterName?: string;
  fieldStaffName?: string;
  fieldStaffPin?: string;
  licenseStatus?: 'trial' | 'active' | 'suspended';
  trialDays?: number | null;
  licenseNote?: string | null;
  seedState?: CompanyStatePayload;
}

export interface StandaloneRegisterInput {
  name: string;
  companyCode?: string;
  adminName?: string;
  adminPassword: string;
  mainRegisterName?: string;
  boxCount?: number;
}

export type LicenseStatus = 'trial' | 'active' | 'suspended';

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class LicenseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LicenseError';
  }
}

export class ForbiddenAccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenAccessError';
  }
}

const DEFAULT_TRIAL_DAYS = Math.max(
  1,
  Number.parseInt(process.env['DEFAULT_TRIAL_DAYS'] || '60', 10) || 60,
);

export function evaluateLicenseAccess(company: {
  licenseStatus: string;
  expiresAt: Date | null;
}) {
  const rawStatus =
    company.licenseStatus === 'trial' || company.licenseStatus === 'suspended'
      ? (company.licenseStatus as LicenseStatus)
      : ('active' as LicenseStatus);

  const now = Date.now();
  const expMs = company.expiresAt ? new Date(company.expiresAt).getTime() : null;
  const remainingDays =
    expMs !== null ? Math.max(0, Math.ceil((expMs - now) / 86400000)) : null;

  if (rawStatus === 'suspended') {
    return {
      allowed: false,
      status: rawStatus,
      expiresAt: company.expiresAt ? new Date(company.expiresAt).toISOString() : null,
      remainingDays,
      reason: 'Bu firmanın kullanım yetkisi durdurulmuştur. Lisans onayı için program sahibi ile iletişime geçin.',
    };
  }

  if (expMs !== null && expMs <= now) {
    return {
      allowed: false,
      status: rawStatus,
      expiresAt: new Date(expMs).toISOString(),
      remainingDays: 0,
      reason: 'Deneme veya lisans süreniz dolmuştur. Kullanıma devam etmek için program sahibinden süre uzatımı alın.',
    };
  }

  return {
    allowed: true,
    status: rawStatus,
    expiresAt: expMs !== null ? new Date(expMs).toISOString() : null,
    remainingDays,
    reason: null,
  };
}

const DEFAULT_YETKI: YetkiAyar = {
  yoneticiArama: true,
  yoneticiBakiye: true,
  yoneticiOps: {},
  sahaOps: {},
  silinenKasalar: {},
  kisiYetki: {},
  cariListesi: [],
  cariGuncelleme: null,
  cariBazTs: null,
  cariBazTarih: null,
  isCustomerOrg: false,
  supportAccessExpiresAt: null,
  supportAccessGrantedBy: null,
};

export function isSupportAccessActive(raw?: Partial<YetkiAyar> | null): boolean {
  return (
    typeof raw?.supportAccessExpiresAt === 'number' &&
    Number.isFinite(raw.supportAccessExpiresAt) &&
    raw.supportAccessExpiresAt > Date.now()
  );
}

const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i;

function sanitizePhotoList(raw?: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const clean: string[] = [];
  for (const item of raw.slice(0, 10)) {
    if (typeof item === 'string' && item.length <= 2_800_000 && SAFE_DATA_IMAGE_RE.test(item)) {
      clean.push(item);
    }
  }
  return clean;
}

function sanitizeYetki(raw?: Partial<YetkiAyar> | null): YetkiAyar {
  const deletedClean: Record<string, string> = {};
  if (raw?.silinenKasalar && typeof raw.silinenKasalar === 'object') {
    for (const [k, v] of Object.entries(raw.silinenKasalar)) {
      if (k && typeof v === 'string' && v.trim()) {
        deletedClean[k] = v.trim().slice(0, 80);
      }
    }
  }
  const kisiClean: Record<string, KisiYetki> = {};
  if (raw?.kisiYetki && typeof raw.kisiYetki === 'object') {
    for (const [uid, cfg] of Object.entries(raw.kisiYetki)) {
      if (!uid || !cfg || typeof cfg !== 'object') continue;
      const entry: KisiYetki = {};
      if (typeof cfg.ayarlarYetki === 'boolean') entry.ayarlarYetki = cfg.ayarlarYetki;
      if (typeof cfg.tumKasalarYetki === 'boolean') entry.tumKasalarYetki = cfg.tumKasalarYetki;
      if (typeof cfg.cariYetki === 'boolean') entry.cariYetki = cfg.cariYetki;
      if (typeof cfg.transferGondermeYetki === 'boolean') entry.transferGondermeYetki = cfg.transferGondermeYetki;
      if (typeof cfg.islemKasaKilit === 'boolean') entry.islemKasaKilit = cfg.islemKasaKilit;
      if (typeof cfg.islemKasaId === 'string' && cfg.islemKasaId.trim()) {
        entry.islemKasaId = cfg.islemKasaId.trim().slice(0, 80);
      }
      if (cfg.kutuYetki && typeof cfg.kutuYetki === 'object') {
        entry.kutuYetki = {
          s: Boolean(cfg.kutuYetki.s),
          m: Boolean(cfg.kutuYetki.m),
          k: Boolean(cfg.kutuYetki.k),
        };
      }
      if (Object.keys(entry).length > 0) {
        kisiClean[uid] = entry;
      }
    }
  }
  const cariClean: CariListItem[] = [];
  if (Array.isArray(raw?.cariListesi)) {
    const seenNames = new Set<string>();
    for (const item of raw.cariListesi.slice(0, 5000)) {
      if (!item || typeof item !== 'object') continue;
      const ad = String(item.ad || '').trim().slice(0, 120);
      if (!ad) continue;
      const normKey = ad.toLocaleLowerCase('tr');
      if (seenNames.has(normKey)) continue;
      seenNames.add(normKey);
      const bakiyeNum = Number(item.bakiye);
      const bakiye = Number.isFinite(bakiyeNum) ? Number(bakiyeNum.toFixed(2)) : 0;
      const not =
        typeof item.not === 'string' && item.not.trim()
          ? item.not.trim().slice(0, 160)
          : undefined;
      const itemBazTs =
        typeof item.bazTs === 'number' && Number.isFinite(item.bazTs) && item.bazTs > 0
          ? Math.floor(item.bazTs)
          : undefined;
      const itemBazTarih =
        typeof item.bazTarih === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(item.bazTarih.trim())
          ? item.bazTarih.trim()
          : undefined;
      const cleanItem: CariListItem = { ad, bakiye };
      if (not) cleanItem.not = not;
      if (itemBazTs) cleanItem.bazTs = itemBazTs;
      if (itemBazTarih) cleanItem.bazTarih = itemBazTarih;
      cariClean.push(cleanItem);
    }
  }
  const cariGuncelleme =
    typeof raw?.cariGuncelleme === 'string' && raw.cariGuncelleme.trim()
      ? raw.cariGuncelleme.trim().slice(0, 40)
      : null;
  const cariBazTs =
    typeof raw?.cariBazTs === 'number' && Number.isFinite(raw.cariBazTs) && raw.cariBazTs > 0
      ? Math.floor(raw.cariBazTs)
      : null;
  const cariBazTarih =
    typeof raw?.cariBazTarih === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.cariBazTarih.trim())
      ? raw.cariBazTarih.trim()
      : null;
  const expVal =
    typeof raw?.supportAccessExpiresAt === 'number' &&
    Number.isFinite(raw.supportAccessExpiresAt) &&
    raw.supportAccessExpiresAt > 0
      ? raw.supportAccessExpiresAt
      : null;
  const grantedBy =
    typeof raw?.supportAccessGrantedBy === 'string' && raw.supportAccessGrantedBy.trim()
      ? raw.supportAccessGrantedBy.trim().slice(0, 80)
      : null;
  const sanitizeKutuGorunurluk = (val: unknown) => {
    if (!val || typeof val !== 'object') return undefined;
    const obj = val as Record<string, unknown>;
    return {
      s: Boolean(obj['s']),
      m: Boolean(obj['m']),
      k: Boolean(obj['k']),
    };
  };
  const kutuGorunurluk = sanitizeKutuGorunurluk(raw?.kutuGorunurluk);
  const sonKutuGorunurluk = sanitizeKutuGorunurluk(raw?.sonKutuGorunurluk);
  return {
    yoneticiArama: raw?.yoneticiArama !== false,
    yoneticiBakiye: raw?.yoneticiBakiye !== false,
    yoneticiOps: raw?.yoneticiOps ? { ...raw.yoneticiOps } : {},
    sahaOps: raw?.sahaOps ? { ...raw.sahaOps } : {},
    silinenKasalar: deletedClean,
    kisiYetki: kisiClean,
    cariListesi: cariClean,
    cariGuncelleme,
    cariBazTs,
    cariBazTarih,
    ...(kutuGorunurluk ? { kutuGorunurluk } : {}),
    ...(sonKutuGorunurluk ? { sonKutuGorunurluk } : {}),
    isCustomerOrg: Boolean(raw?.isCustomerOrg),
    supportAccessExpiresAt: expVal,
    supportAccessGrantedBy: grantedBy,
  };
}

export function normalizeCompanyCode(raw: string): string {
  const trMap: Record<string, string> = {
    ç: 'c',
    ğ: 'g',
    ı: 'i',
    i: 'i',
    ö: 'o',
    ş: 's',
    ü: 'u',
    Ç: 'c',
    Ğ: 'g',
    İ: 'i',
    I: 'i',
    Ö: 'o',
    Ş: 's',
    Ü: 'u',
  };
  const replaced = String(raw || '')
    .trim()
    .split('')
    .map((ch) => trMap[ch] ?? ch)
    .join('')
    .toLowerCase();
  return replaced
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
}

async function resolveUniqueCompanyCode(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  companyName: string,
  preferredCode?: string,
): Promise<string> {
  const explicit = preferredCode ? normalizeCompanyCode(preferredCode) : '';
  if (preferredCode && explicit.length < 3) {
    throw new ConflictError('Firma kodu en az 3 karakter (harf/rakam) olmalıdır.');
  }

  if (explicit) {
    const existing = await tx
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.companyCode, explicit));
    if (existing.length > 0) {
      throw new ConflictError('Bu firma kodu zaten kullanılıyor. Lütfen farklı bir kod seçin.');
    }
    return explicit;
  }

  const base = normalizeCompanyCode(companyName) || 'firma';
  for (let i = 0; i < 8; i++) {
    const suffix = i === 0 ? '' : `-${Math.floor(100 + Math.random() * 900)}`;
    const candidate = `${base.slice(0, 24)}${suffix}`;
    const existing = await tx
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.companyCode, candidate));
    if (existing.length === 0) return candidate;
  }
  return `firma-${Date.now().toString(36)}`;
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string | null) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email: email || '',
        displayName: displayName || null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: email || '',
          ...(displayName ? { displayName } : {}),
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Kullanıcı hesabı senkronize edilemedi.', { cause: error });
  }
}

export async function listUserCompanies(userId: number) {
  try {
    const rows = await db
      .select({
        id: companies.id,
        name: companies.name,
        companyCode: companies.companyCode,
        boxCount: companies.boxCount,
        licenseStatus: companies.licenseStatus,
        expiresAt: companies.expiresAt,
        createdAt: companies.createdAt,
        permissionsConfig: companies.permissionsConfig,
      })
      .from(companies)
      .where(eq(companies.ownerUserId, userId))
      .orderBy(asc(companies.id));

    return rows
      .filter((r) => !sanitizeYetki(r.permissionsConfig).isCustomerOrg)
      .map(({ permissionsConfig: _ignored, ...rest }) => rest);
  } catch (error) {
    console.error('Database listUserCompanies failed:', error);
    throw new Error('Firma listesi alınamadı.', { cause: error });
  }
}

export async function listAllCompaniesForAdmin(viewerUserId?: number) {
  try {
    const [allCompanies, allUsers, allTx, allRegs, allStaff] = await Promise.all([
      db.select().from(companies).orderBy(asc(companies.id)),
      db.select({ id: users.id, email: users.email, displayName: users.displayName }).from(users),
      db.select({ companyId: transactions.companyId }).from(transactions),
      db.select({ companyId: registers.companyId }).from(registers),
      db.select({ companyId: companyStaff.companyId }).from(companyStaff),
    ]);

    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const txCountMap = new Map<number, number>();
    const regCountMap = new Map<number, number>();
    const staffCountMap = new Map<number, number>();

    for (const row of allTx) {
      txCountMap.set(row.companyId, (txCountMap.get(row.companyId) || 0) + 1);
    }
    for (const row of allRegs) {
      regCountMap.set(row.companyId, (regCountMap.get(row.companyId) || 0) + 1);
    }
    for (const row of allStaff) {
      staffCountMap.set(row.companyId, (staffCountMap.get(row.companyId) || 0) + 1);
    }

    return allCompanies.map((c) => {
      const owner = userMap.get(c.ownerUserId);
      const lic = evaluateLicenseAccess(c);
      const yetki = sanitizeYetki(c.permissionsConfig);
      const isOwnPersonalCompany = Boolean(
        viewerUserId && c.ownerUserId === viewerUserId && !yetki.isCustomerOrg,
      );
      const supportActive = isSupportAccessActive(yetki);
      const supportExpMs =
        supportActive && yetki.supportAccessExpiresAt ? yetki.supportAccessExpiresAt : null;
      return {
        id: c.id,
        name: c.name,
        companyCode: c.companyCode || `firma-${c.id}`,
        ownerEmail: owner?.email || '',
        ownerName: owner?.displayName || '',
        licenseStatus: lic.status,
        expiresAt: lic.expiresAt,
        remainingDays: lic.remainingDays,
        expired: !lic.allowed,
        licenseNote: c.licenseNote || '',
        transactionCount: txCountMap.get(c.id) || 0,
        registerCount: regCountMap.get(c.id) || 0,
        staffCount: staffCountMap.get(c.id) || 0,
        isOwnPersonalCompany,
        supportAccessActive: supportActive,
        supportAccessExpiresAt: supportExpMs ? new Date(supportExpMs).toISOString() : null,
        supportAccessRemainingMinutes: supportExpMs
          ? Math.max(1, Math.ceil((supportExpMs - Date.now()) / 60000))
          : null,
        createdAt: c.createdAt,
      };
    });
  } catch (error) {
    console.error('Database listAllCompaniesForAdmin failed:', error);
    throw new Error('Firma listesi alınamadı.', { cause: error });
  }
}

export async function getCompanySummaryById(companyId: number) {
  try {
    return await db
      .select({
        id: companies.id,
        name: companies.name,
        companyCode: companies.companyCode,
        boxCount: companies.boxCount,
        licenseStatus: companies.licenseStatus,
        expiresAt: companies.expiresAt,
        createdAt: companies.createdAt,
      })
      .from(companies)
      .where(eq(companies.id, companyId));
  } catch (error) {
    console.error('Database getCompanySummaryById failed:', error);
    throw new Error('Firma bilgisi alınamadı.', { cause: error });
  }
}

export async function getCompanyState(
  companyId: number,
  options: {
    ownerUserId?: number;
    staffKey?: string;
    staffRole?: 'yonetici' | 'saha';
    isProgramOwner?: boolean;
  } = {},
) {
  try {
    const whereClause =
      options.ownerUserId && !options.isProgramOwner
        ? and(eq(companies.id, companyId), eq(companies.ownerUserId, options.ownerUserId))
        : eq(companies.id, companyId);

    const [company] = await db.select().from(companies).where(whereClause);
    if (!company) return null;

    const cleanYetki = sanitizeYetki(company.permissionsConfig);
    const isDirectOwner = Boolean(
      options.ownerUserId &&
        company.ownerUserId === options.ownerUserId &&
        !cleanYetki.isCustomerOrg,
    );
    const supportActive = isSupportAccessActive(cleanYetki);
    const enteringAsSupport = Boolean(options.isProgramOwner && !options.staffKey && !isDirectOwner);

    if (enteringAsSupport && !supportActive) {
      throw new ForbiddenAccessError(
        'Bu firmanın kayıtları gizlidir. İşlemleri görebilmek için firmanın Ayarlar ekranından geçici Destek Erişim İzni vermesi gerekir.',
      );
    }

    const licenseInfo = evaluateLicenseAccess(company);
    if (!options.isProgramOwner && !licenseInfo.allowed) {
      throw new LicenseError(licenseInfo.reason || 'Firma lisansı aktif değil.');
    }

    let resolvedCode = company.companyCode;
    if (!resolvedCode) {
      resolvedCode = `firma-${company.id}`;
      await db
        .update(companies)
        .set({ companyCode: resolvedCode })
        .where(eq(companies.id, company.id));
    }

    const [staffRows, regRows, txRows] = await Promise.all([
      db
        .select()
        .from(companyStaff)
        .where(eq(companyStaff.companyId, companyId))
        .orderBy(asc(companyStaff.id)),
      db
        .select()
        .from(registers)
        .where(eq(registers.companyId, companyId))
        .orderBy(asc(registers.id)),
      db
        .select()
        .from(transactions)
        .where(eq(transactions.companyId, companyId))
        .orderBy(desc(transactions.txDate), desc(transactions.clientId)),
    ]);

    const kisiCfg = options.staffKey ? cleanYetki.kisiYetki?.[options.staffKey] : undefined;
    const isFieldSession = options.staffRole === 'saha';
    const tumKasalar =
      !options.staffKey || options.staffKey === 'u_admin'
        ? true
        : isFieldSession
          ? Boolean(kisiCfg?.tumKasalarYetki)
          : typeof kisiCfg?.tumKasalarYetki === 'boolean'
            ? kisiCfg.tumKasalarYetki
            : true;
    const assignedRegKeys = new Set(
      regRows
        .filter((r) => {
          if (!r.active) return false;
          if (tumKasalar) return true;
          if (kisiCfg?.islemKasaId && kisiCfg.islemKasaId !== '__aktif__' && r.clientKey === kisiCfg.islemKasaId) {
            return true;
          }
          return (
            Array.isArray(r.authorizedStaffKeys) &&
            Boolean(options.staffKey) &&
            r.authorizedStaffKeys.includes(options.staffKey!)
          );
        })
        .map((r) => r.clientKey),
    );

    const visibleTx = isFieldSession
      ? txRows.filter((t) => assignedRegKeys.has(t.registerKey))
      : txRows;

    const fixedIslemReg =
      kisiCfg?.islemKasaId && kisiCfg.islemKasaId !== '__aktif__' && assignedRegKeys.has(kisiCfg.islemKasaId)
        ? kisiCfg.islemKasaId
        : null;
    const anaRegKey = regRows.find((r) => r.active && (r.type === 'ana' || r.clientKey === 'ana'))?.clientKey || null;
    const preferredFallbackReg =
      (anaRegKey && assignedRegKeys.has(anaRegKey) ? anaRegKey : null) ||
      Array.from(assignedRegKeys)[0] ||
      '__none__';

    return {
      companyId: company.id,
      firmaKod: resolvedCode,
      firmaAd: company.name,
      lisans: {
        status: licenseInfo.status,
        expiresAt: licenseInfo.expiresAt,
        remainingDays: licenseInfo.remainingDays,
        note: company.licenseNote || '',
      },
      destekErisim: {
        aktif: supportActive,
        bitisTarihi:
          supportActive && cleanYetki.supportAccessExpiresAt
            ? new Date(cleanYetki.supportAccessExpiresAt).toISOString()
            : null,
        verilenKisi: cleanYetki.supportAccessGrantedBy || null,
        destekModu: enteringAsSupport && supportActive,
      },
      kutuSayisi: company.boxCount,
      sonKutuSayisi: company.lastBoxCount,
      kutuGoster: company.boxCount > 0,
      sifreSor: company.requirePin,
      yetkiAyar: cleanYetki,
      aktifKulId: options.staffKey || company.activeStaffKey,
      aktifKasaId: fixedIslemReg
        ? fixedIslemReg
        : !tumKasalar || isFieldSession
          ? preferredFallbackReg
          : company.activeRegisterKey,
      kullanicilar: staffRows
        .filter((s) => !isFieldSession || s.clientKey === options.staffKey)
        .map((s) => ({
          id: s.clientKey,
          ad: s.name,
          rol: s.role,
          sifre: '',
          aramaYetki: s.searchEnabled,
          bakiyeYetki: s.balanceEnabled,
          ...(s.customOps ? { ozelOps: s.customOps } : {}),
        })),
      kasalar: regRows.map((r) => ({
        id: r.clientKey,
        ad: r.name,
        tur: r.type,
        aktif: r.active,
        yetkiliIds: Array.isArray(r.authorizedStaffKeys) ? r.authorizedStaffKeys : [],
      })),
      kayitlar: visibleTx.map((t) => ({
        id: Number(t.clientId),
        kasaId: t.registerKey,
        tarih: t.txDate,
        tur: t.category,
        ad: t.operationName,
        banka: t.bank,
        hedefBanka: t.targetBank,
        kaynakKasa: t.sourceRegisterKey,
        hedefKasa: t.targetRegisterKey,
        ...(t.pairClientId ? { esId: Number(t.pairClientId) } : {}),
        ...(t.handoverId ? { devirId: Number(t.handoverId) } : {}),
        ...(t.handedOver ? { teslimEdildi: true } : {}),
        aciklama: t.description,
        tutar: Number(t.amount) || 0,
        fotolar: sanitizePhotoList(t.photos),
        kutular: t.boxes || { s: false, m: false, k: false },
        olusturanId: t.createdByKey,
        olusturanAd: t.createdByName,
      })),
    };
  } catch (error) {
    if (error instanceof LicenseError || error instanceof ForbiddenAccessError) throw error;
    console.error('Database getCompanyState failed:', error);
    throw new Error('Firma verileri yüklenemedi.', { cause: error });
  }
}

export async function createCompanyForUser(
  userId: number,
  input: CreateCompanyInput,
  options: { isProgramOwner?: boolean; isCustomerOrg?: boolean } = {},
) {
  try {
    const seed = input.seedState;
    const rawName = (seed?.firmaAd || input.name || '').trim() || 'Yeni Firma';
    const boxCount = Math.max(0, Math.min(3, Number(seed?.kutuSayisi ?? input.boxCount ?? 0) || 0));
    const lastBoxCount =
      seed?.sonKutuSayisi && seed.sonKutuSayisi >= 1 && seed.sonKutuSayisi <= 3
        ? seed.sonKutuSayisi
        : boxCount > 0
          ? boxCount
          : 3;

    const staffList: StaffPayload[] =
      seed?.kullanicilar && seed.kullanicilar.length
        ? seed.kullanicilar
        : [
            {
              id: 'u_admin',
              ad: (input.adminName || '').trim() || 'Yönetici',
              rol: 'yonetici',
              sifre: (input.adminPin || '').trim() || '1234',
              aramaYetki: true,
              bakiyeYetki: true,
            },
            ...(input.fieldStaffName && input.fieldStaffName.trim()
              ? [
                  {
                    id: 'u_saha1',
                    ad: input.fieldStaffName.trim(),
                    rol: 'saha',
                    sifre: (input.fieldStaffPin || '').trim() || '0000',
                    aramaYetki: false,
                    bakiyeYetki: false,
                  },
                ]
              : []),
          ];

    const staffHashes = await Promise.all(
      staffList.map((s) => hashSecret(String(s.sifre || '0000'))),
    );

    const companyId = await db.transaction(async (tx) => {
      const companyCode = await resolveUniqueCompanyCode(tx, rawName, input.companyCode);
      const mainRegName = (input.mainRegisterName || '').trim() || 'Ana Kasa';
      const fieldRegName = (input.fieldRegisterName || '').trim();
      const staffKeysForField = staffList.map((s) => s.id);

      const regList: RegisterPayload[] =
        seed?.kasalar && seed.kasalar.length
          ? seed.kasalar
          : [
              {
                id: 'ana',
                ad: mainRegName,
                tur: 'ana',
                aktif: true,
                yetkiliIds: ['u_admin'],
              },
              ...(fieldRegName
                ? [
                    {
                      id: `kasa_${Date.now()}`,
                      ad: fieldRegName,
                      tur: 'saha',
                      aktif: true,
                      yetkiliIds: staffKeysForField,
                    },
                  ]
                : []),
            ];

      const resolvedLicenseStatus: LicenseStatus = options.isProgramOwner
        ? input.licenseStatus === 'trial' || input.licenseStatus === 'suspended'
          ? input.licenseStatus
          : 'active'
        : 'trial';
      const resolvedTrialDays = options.isProgramOwner
        ? typeof input.trialDays === 'number' && input.trialDays > 0
          ? input.trialDays
          : null
        : DEFAULT_TRIAL_DAYS;
      const resolvedExpiresAt =
        resolvedTrialDays !== null
          ? new Date(Date.now() + resolvedTrialDays * 86400000)
          : null;

      const baseYetki = sanitizeYetki(seed?.yetkiAyar || DEFAULT_YETKI);
      if (options.isCustomerOrg) baseYetki.isCustomerOrg = true;

      const [created] = await tx
        .insert(companies)
        .values({
          ownerUserId: userId,
          companyCode,
          name: rawName,
          boxCount,
          lastBoxCount,
          requirePin: Boolean(seed?.sifreSor),
          activeStaffKey: seed?.aktifKulId || staffList[0]?.id || 'u_admin',
          activeRegisterKey: seed?.aktifKasaId || regList[0]?.id || 'ana',
          permissionsConfig: baseYetki,
          licenseStatus: resolvedLicenseStatus,
          expiresAt: resolvedExpiresAt,
          licenseNote: options.isProgramOwner ? input.licenseNote || null : `${DEFAULT_TRIAL_DAYS} günlük deneme`,
        })
        .returning({ id: companies.id });

      if (staffList.length) {
        await tx.insert(companyStaff).values(
          staffList.map((s, idx) => ({
            companyId: created.id,
            clientKey: String(s.id),
            name: String(s.ad || 'Kullanıcı'),
            role: s.rol === 'yonetici' ? 'yonetici' : 'saha',
            pin: '***',
            pinHash: staffHashes[idx] || null,
            searchEnabled: s.aramaYetki !== false,
            balanceEnabled: s.bakiyeYetki !== false,
            customOps: s.ozelOps || null,
          })),
        );
      }

      if (regList.length) {
        await tx.insert(registers).values(
          regList.map((r) => ({
            companyId: created.id,
            clientKey: String(r.id),
            name: String(r.ad || 'Kasa'),
            type: r.tur === 'ana' ? 'ana' : 'saha',
            active: r.aktif !== false,
            authorizedStaffKeys: Array.isArray(r.yetkiliIds) ? r.yetkiliIds : ['u_admin'],
          })),
        );
      }

      const txList = seed?.kayitlar || [];
      for (let i = 0; i < txList.length; i += 200) {
        const chunk = txList.slice(i, i + 200);
        await tx.insert(transactions).values(
          chunk.map((k) => ({
            companyId: created.id,
            clientId: Number(k.id) || Date.now() + i,
            registerKey: String(k.kasaId || 'ana'),
            txDate: String(k.tarih || new Date().toISOString().slice(0, 10)),
            category: String(k.tur || 'gelir'),
            operationName: String(k.ad || 'Nakit Tahsilat'),
            bank: k.banka || null,
            targetBank: k.hedefBanka || null,
            sourceRegisterKey: k.kaynakKasa || null,
            targetRegisterKey: k.hedefKasa || null,
            pairClientId: k.esId ? Number(k.esId) : null,
            handoverId: k.devirId ? Number(k.devirId) : null,
            handedOver: Boolean(k.teslimEdildi),
            description: String(k.aciklama || '-'),
            amount: Number(k.tutar) || 0,
            photos: sanitizePhotoList(k.fotolar),
            boxes: k.kutular || { s: false, m: false, k: false },
            createdByKey: String(k.olusturanId || 'u_admin'),
            createdByName: String(k.olusturanAd || 'Yönetici'),
          })),
        );
      }

      return created.id;
    });

    return await getCompanyState(companyId, {
      ownerUserId: userId,
      isProgramOwner: options.isProgramOwner && !options.isCustomerOrg,
    });
  } catch (error) {
    if (error instanceof ConflictError || error instanceof LicenseError || error instanceof ForbiddenAccessError) throw error;
    console.error('Database createCompanyForUser failed:', error);
    throw new Error('Yeni firma oluşturulamadı.', { cause: error });
  }
}

export async function registerStandaloneCompany(input: StandaloneRegisterInput) {
  try {
    const cleanName = String(input.name || '').trim();
    const cleanAdmin = String(input.adminName || '').trim() || 'Yönetici';
    const cleanPassword = String(input.adminPassword || '').trim();
    if (!cleanName) throw new ConflictError('Firma adı boş olamaz.');
    if (cleanPassword.length < 4) {
      throw new ConflictError('Yönetici şifresi en az 4 karakter olmalıdır.');
    }

    const ownerUid = `org_${crypto.randomUUID()}`;
    const owner = await getOrCreateUser(ownerUid, '', cleanName);
    const createdState = await createCompanyForUser(owner.id, {
      name: cleanName,
      companyCode: input.companyCode,
      boxCount: input.boxCount ?? 0,
      adminName: cleanAdmin,
      adminPin: cleanPassword,
      mainRegisterName: input.mainRegisterName || 'Ana Kasa',
    });

    return {
      company: createdState!,
      staffKey: 'u_admin',
      staffName: cleanAdmin,
      role: 'yonetici' as const,
    };
  } catch (error) {
    if (error instanceof ConflictError) throw error;
    console.error('Database registerStandaloneCompany failed:', error);
    throw new Error('Firma kaydı oluşturulamadı.', { cause: error });
  }
}

export async function authenticateCompanyStaff(
  companyCode: string,
  username: string,
  password: string,
) {
  try {
    const codeNorm = normalizeCompanyCode(companyCode);
    const nameTrNorm = String(companyCode || '').trim().toLocaleLowerCase('tr');
    const userNorm = String(username || '').trim().toLocaleLowerCase('tr');
    const passRaw = String(password || '').trim();
    if (!codeNorm || !userNorm || !passRaw) return null;

    let [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.companyCode, codeNorm));

    if (!company) {
      const allCompanies = await db.select().from(companies);
      const nameMatches = allCompanies.filter(
        (c) =>
          c.name.trim().toLocaleLowerCase('tr') === nameTrNorm ||
          normalizeCompanyCode(c.name) === codeNorm,
      );
      if (nameMatches.length === 1) {
        company = nameMatches[0];
      }
    }
    if (!company) return null;

    const staffList = await db
      .select()
      .from(companyStaff)
      .where(eq(companyStaff.companyId, company.id));

    const match =
      staffList.find((s) => {
        const n = s.name.trim().toLocaleLowerCase('tr');
        const k = s.clientKey.trim().toLocaleLowerCase('tr');
        if (n === userNorm || k === userNorm) return true;
        if (
          (userNorm === 'yönetici' || userNorm === 'yonetici' || userNorm === 'admin') &&
          k === 'u_admin'
        ) {
          return true;
        }
        return false;
      }) ||
      (() => {
        const prefixMatches = staffList.filter((s) =>
          s.name.trim().toLocaleLowerCase('tr').startsWith(`${userNorm} `),
        );
        return prefixMatches.length === 1 ? prefixMatches[0] : undefined;
      })();

    if (!match) return null;

    let valid = false;
    if (match.pinHash) {
      valid = await verifySecret(passRaw, match.pinHash);
    } else if (match.pin !== '***' && match.pin === passRaw) {
      valid = true;
      const upgradedHash = await hashSecret(passRaw);
      await db
        .update(companyStaff)
        .set({ pin: '***', pinHash: upgradedHash })
        .where(eq(companyStaff.id, match.id));
    }

    if (!valid) return null;

    const licenseCheck = evaluateLicenseAccess(company);
    if (!licenseCheck.allowed) {
      throw new LicenseError(licenseCheck.reason || 'Firma lisansı aktif değil.');
    }

    return {
      companyId: company.id,
      companyCode: company.companyCode || codeNorm,
      staffKey: match.clientKey,
      staffName: match.name,
      role: (match.role === 'yonetici' ? 'yonetici' : 'saha') as 'yonetici' | 'saha',
    };
  } catch (error) {
    if (error instanceof LicenseError) throw error;
    console.error('Database authenticateCompanyStaff failed:', error);
    throw new Error('Firma girişi doğrulanamadı.', { cause: error });
  }
}

export async function syncCompanyState(
  companyId: number,
  payload: CompanyStatePayload,
  authCtx: {
    ownerUserId?: number;
    staffKey?: string;
    staffRole?: 'yonetici' | 'saha';
    isProgramOwner?: boolean;
  },
) {
  try {
    const isFieldSession = authCtx.staffRole === 'saha';
    const incomingPins =
      !isFieldSession && Array.isArray(payload.kullanicilar)
        ? payload.kullanicilar.map((s) => {
            const p = typeof s.sifre === 'string' ? s.sifre.trim() : '';
            return p && p !== '***' ? p : '';
          })
        : [];
    const newPinHashes = await Promise.all(
      incomingPins.map((p) => (p ? hashSecret(p) : Promise.resolve(null))),
    );

    const updated = await db.transaction(async (tx) => {
      const whereClause =
        authCtx.ownerUserId && !authCtx.isProgramOwner
          ? and(eq(companies.id, companyId), eq(companies.ownerUserId, authCtx.ownerUserId))
          : eq(companies.id, companyId);

      const [existing] = await tx
        .select({
          id: companies.id,
          ownerUserId: companies.ownerUserId,
          permissionsConfig: companies.permissionsConfig,
          licenseStatus: companies.licenseStatus,
          expiresAt: companies.expiresAt,
        })
        .from(companies)
        .where(whereClause);

      if (!existing) return false;

      const existingYetki = sanitizeYetki(existing.permissionsConfig);
      const isDirectOwner = Boolean(
        authCtx.ownerUserId &&
          existing.ownerUserId === authCtx.ownerUserId &&
          !existingYetki.isCustomerOrg,
      );
      if (authCtx.isProgramOwner && !authCtx.staffKey && !isDirectOwner && !isSupportAccessActive(existingYetki)) {
        throw new ForbiddenAccessError(
          'Bu firmanın kayıtlarına erişim/düzenleme izniniz yok. Firma önce Destek Erişim İzni vermelidir.',
        );
      }

      if (!authCtx.isProgramOwner) {
        const lic = evaluateLicenseAccess(existing);
        if (!lic.allowed) {
          throw new LicenseError(lic.reason || 'Firma lisansı aktif değil.');
        }
      }

      if (isFieldSession && authCtx.staffKey) {
        const [companyRow] = await tx
          .select({ permissionsConfig: companies.permissionsConfig })
          .from(companies)
          .where(eq(companies.id, companyId));
        const [staffRow] = await tx
          .select({ customOps: companyStaff.customOps })
          .from(companyStaff)
          .where(and(eq(companyStaff.companyId, companyId), eq(companyStaff.clientKey, authCtx.staffKey)));
        const cleanYetki = sanitizeYetki(companyRow?.permissionsConfig);
        const kisiCfg = cleanYetki.kisiYetki?.[authCtx.staffKey];
        const tumKasalar = Boolean(kisiCfg?.tumKasalarYetki);
        const canTransfer = Boolean(staffRow?.customOps?.['kasa-transferi']);
        const canTransferSend = Boolean(kisiCfg?.transferGondermeYetki);

        const regRows = await tx
          .select()
          .from(registers)
          .where(eq(registers.companyId, companyId));
        const activeRegKeys = new Set(regRows.filter((r) => r.active).map((r) => r.clientKey));
        const mainRegKeys = new Set(
          regRows.filter((r) => r.type === 'ana' || r.clientKey === 'ana').map((r) => r.clientKey),
        );
        const assignedRegKeys = new Set(
          regRows
            .filter((r) => {
              if (!r.active) return false;
              if (tumKasalar) return true;
              if (kisiCfg?.islemKasaId && kisiCfg.islemKasaId !== '__aktif__' && r.clientKey === kisiCfg.islemKasaId) {
                return true;
              }
              return Array.isArray(r.authorizedStaffKeys) && r.authorizedStaffKeys.includes(authCtx.staffKey!);
            })
            .map((r) => r.clientKey),
        );
        const hasAnaAuth = Array.from(mainRegKeys).some((k) => assignedRegKeys.has(k));

        if (Array.isArray(payload.kayitlar)) {
          const existingTx = await tx
            .select()
            .from(transactions)
            .where(eq(transactions.companyId, companyId));

          const isTransferTx = (opAd: string | null | undefined) =>
            opAd === 'Kasa Transferi (Giden)' || opAd === 'Kasa Transferi (Gelen)';

          const existingById = new Map(existingTx.map((t) => [Number(t.clientId), t]));

          const incomingIds = new Set(payload.kayitlar.map((k) => Number(k.id)));
          const allowedIncoming = payload.kayitlar.filter((k) => {
            if (k.teslimEdildi || String(k.olusturanId || '') !== authCtx.staffKey) return false;
            const regKey = String(k.kasaId || '');
            if (canTransfer && isTransferTx(k.ad)) {
              if (!activeRegKeys.has(regKey)) return false;
              const prevRow = existingById.get(Number(k.id));
              const unchangedExisting = Boolean(
                prevRow &&
                  prevRow.registerKey === regKey &&
                  String(prevRow.sourceRegisterKey || '') === String(k.kaynakKasa || '') &&
                  String(prevRow.targetRegisterKey || '') === String(k.hedefKasa || '') &&
                  Number(prevRow.amount) === Number(k.tutar || 0),
              );
              if (unchangedExisting) {
                return (
                  assignedRegKeys.has(regKey) ||
                  (k.kaynakKasa ? assignedRegKeys.has(String(k.kaynakKasa)) : false) ||
                  (k.hedefKasa ? assignedRegKeys.has(String(k.hedefKasa)) : false)
                );
              }
              const srcKey = k.ad === 'Kasa Transferi (Giden)' ? regKey : String(k.kaynakKasa || '');
              const dstKey = k.ad === 'Kasa Transferi (Gelen)' ? regKey : String(k.hedefKasa || '');
              if (!srcKey || !dstKey || srcKey === dstKey || !activeRegKeys.has(srcKey) || !activeRegKeys.has(dstKey)) {
                return false;
              }
              if (!hasAnaAuth && (mainRegKeys.has(regKey) || mainRegKeys.has(srcKey) || mainRegKeys.has(dstKey))) {
                return false;
              }
              return assignedRegKeys.has(dstKey) || (canTransferSend && assignedRegKeys.has(srcKey));
            }
            return assignedRegKeys.has(regKey);
          });

          const allowedIncomingById = new Map(
            allowedIncoming.map((k) => [Number(k.id), k]),
          );
          const allowedPairUpdates = new Map<number, typeof allowedIncoming[number]>();
          for (const k of allowedIncoming) {
            if (canTransfer && isTransferTx(k.ad) && k.esId) {
              const pairId = Number(k.esId);
              if (pairId && !allowedIncomingById.has(pairId)) {
                allowedPairUpdates.set(pairId, k);
              }
            }
          }

          const preservedRows = existingTx.filter((t) => {
            if (t.handedOver || t.createdByKey !== authCtx.staffKey) return true;
            if (!assignedRegKeys.has(t.registerKey)) {
              if (canTransfer && isTransferTx(t.operationName)) {
                if (allowedIncomingById.has(Number(t.clientId))) {
                  return false;
                }
                if (t.pairClientId && !incomingIds.has(Number(t.pairClientId))) {
                  return false;
                }
              }
              return true;
            }
            return false;
          });

          await tx.delete(transactions).where(eq(transactions.companyId, companyId));

          const mergedRows = [
            ...preservedRows.map((p) => {
              const pairSrc = allowedPairUpdates.get(Number(p.clientId));
              if (pairSrc && !p.handedOver && p.createdByKey === authCtx.staffKey && isTransferTx(p.operationName)) {
                const pairOut = p.operationName === 'Kasa Transferi (Giden)';
                const srcReg = pairSrc.ad === 'Kasa Transferi (Giden)' ? String(pairSrc.kasaId) : String(pairSrc.kaynakKasa || '');
                const dstReg = pairSrc.ad === 'Kasa Transferi (Gelen)' ? String(pairSrc.kasaId) : String(pairSrc.hedefKasa || '');
                return {
                  companyId,
                  clientId: Number(p.clientId),
                  registerKey: pairOut ? srcReg : dstReg,
                  txDate: String(pairSrc.tarih || p.txDate),
                  category: p.category,
                  operationName: p.operationName,
                  bank: p.bank,
                  targetBank: p.targetBank,
                  sourceRegisterKey: pairOut ? null : srcReg,
                  targetRegisterKey: pairOut ? dstReg : null,
                  pairClientId: p.pairClientId,
                  handoverId: p.handoverId,
                  handedOver: p.handedOver,
                  description: String(pairSrc.aciklama || p.description),
                  amount: Number(pairSrc.tutar) || 0,
                  photos: sanitizePhotoList(pairSrc.fotolar),
                  boxes: p.boxes,
                  createdByKey: p.createdByKey,
                  createdByName: p.createdByName,
                };
              }
              return {
                companyId,
                clientId: Number(p.clientId),
                registerKey: p.registerKey,
                txDate: p.txDate,
                category: p.category,
                operationName: p.operationName,
                bank: p.bank,
                targetBank: p.targetBank,
                sourceRegisterKey: p.sourceRegisterKey,
                targetRegisterKey: p.targetRegisterKey,
                pairClientId: p.pairClientId,
                handoverId: p.handoverId,
                handedOver: p.handedOver,
                description: p.description,
                amount: p.amount,
                photos: p.photos,
                boxes: p.boxes,
                createdByKey: p.createdByKey,
                createdByName: p.createdByName,
              };
            }),
            ...allowedIncoming.map((k, idx) => {
              const transfer = canTransfer && isTransferTx(k.ad);
              return {
                companyId,
                clientId: Number(k.id) || Date.now() + idx,
                registerKey: String(k.kasaId),
                txDate: String(k.tarih || new Date().toISOString().slice(0, 10)),
                category: String(k.tur || 'gelir'),
                operationName: String(k.ad || 'Nakit Tahsilat'),
                bank: k.banka || null,
                targetBank: k.hedefBanka || null,
                sourceRegisterKey: transfer && k.kaynakKasa ? String(k.kaynakKasa) : null,
                targetRegisterKey: transfer && k.hedefKasa ? String(k.hedefKasa) : null,
                pairClientId: transfer && k.esId ? Number(k.esId) : null,
                handoverId: null,
                handedOver: false,
                description: String(k.aciklama || '-'),
                amount: Number(k.tutar) || 0,
                photos: sanitizePhotoList(k.fotolar),
                boxes: { s: false, m: false, k: false },
                createdByKey: authCtx.staffKey!,
                createdByName: String(k.olusturanAd || 'Personel'),
              };
            }),
          ];

          for (let i = 0; i < mergedRows.length; i += 200) {
            await tx.insert(transactions).values(mergedRows.slice(i, i + 200));
          }
        }
        return true;
      }

      const isRestrictedManager = Boolean(authCtx.staffKey && authCtx.staffKey !== 'u_admin');
      const managerCfg = authCtx.staffKey ? existingYetki.kisiYetki?.[authCtx.staffKey] : undefined;
      const canManageSettings =
        !isRestrictedManager ||
        (typeof managerCfg?.ayarlarYetki === 'boolean' ? managerCfg.ayarlarYetki : true);

      const modifiesAdminState =
        payload.firmaAd !== undefined ||
        payload.kutuSayisi !== undefined ||
        payload.sonKutuSayisi !== undefined ||
        payload.sifreSor !== undefined ||
        payload.yetkiAyar !== undefined ||
        payload.kullanicilar !== undefined ||
        payload.kasalar !== undefined;

      if (!canManageSettings && modifiesAdminState) {
        throw new ForbiddenAccessError(
          'Ayarlar, kasa veya kullanıcı yönetimi için yetkiniz bulunmuyor.',
        );
      }

      const companyPatch: Partial<typeof companies.$inferInsert> = {};
      if (canManageSettings && typeof payload.firmaAd === 'string' && payload.firmaAd.trim()) {
        companyPatch.name = payload.firmaAd.trim();
      }
      if (canManageSettings && payload.kutuSayisi !== undefined) {
        companyPatch.boxCount = Math.max(0, Math.min(3, Number(payload.kutuSayisi) || 0));
      }
      if (canManageSettings && payload.sonKutuSayisi !== undefined) {
        const s = Number(payload.sonKutuSayisi) || 3;
        companyPatch.lastBoxCount = s >= 1 && s <= 3 ? s : 3;
      }
      if (canManageSettings && payload.sifreSor !== undefined) {
        companyPatch.requirePin = Boolean(payload.sifreSor);
      }
      if (canManageSettings && typeof payload.aktifKulId === 'string' && payload.aktifKulId) {
        companyPatch.activeStaffKey = payload.aktifKulId;
      }
      if (typeof payload.aktifKasaId === 'string' && payload.aktifKasaId) {
        companyPatch.activeRegisterKey = payload.aktifKasaId;
      }
      if (canManageSettings && payload.yetkiAyar) {
        const nextYetki = sanitizeYetki(payload.yetkiAyar);
        // Server-authoritative privacy and support-access fields cannot be altered via state sync
        nextYetki.isCustomerOrg = existingYetki.isCustomerOrg;
        nextYetki.supportAccessExpiresAt = existingYetki.supportAccessExpiresAt ?? null;
        nextYetki.supportAccessGrantedBy = existingYetki.supportAccessGrantedBy ?? null;
        companyPatch.permissionsConfig = nextYetki;
      }

      if (Object.keys(companyPatch).length > 0) {
        await tx.update(companies).set(companyPatch).where(eq(companies.id, companyId));
      }

      if (canManageSettings && Array.isArray(payload.kullanicilar)) {
        const existingStaffRows = await tx
          .select()
          .from(companyStaff)
          .where(eq(companyStaff.companyId, companyId));
        const existingStaffMap = new Map(existingStaffRows.map((row) => [row.clientKey, row]));

        const nextStaffValues = payload.kullanicilar.map((s, idx) => {
          const clientKey = String(s.id);
          const prevStaff = existingStaffMap.get(clientKey);
          const newPin = incomingPins[idx] || '';
          const newHash = newPinHashes[idx] || null;

          if (newPin && authCtx.staffKey && authCtx.staffKey !== 'u_admin' && clientKey === 'u_admin') {
            throw new ForbiddenAccessError(
              'Ana yöneticinin şifresi yalnızca ana yönetici veya firma sahibi tarafından değiştirilebilir.',
            );
          }

          if (newPin) {
            if (newPin.length < 4 || newPin.length > 64) {
              throw new ConflictError('Şifre en az 4, en fazla 64 karakter olmalıdır.');
            }
            return {
              companyId,
              clientKey,
              name: String(s.ad || 'Kullanıcı'),
              role: s.rol === 'yonetici' ? 'yonetici' : 'saha',
              pin: '***',
              pinHash: newHash,
              searchEnabled: s.aramaYetki !== false,
              balanceEnabled: s.bakiyeYetki !== false,
              customOps: s.ozelOps || null,
            };
          }

          if (!prevStaff) {
            throw new ConflictError('Yeni kullanıcı için en az 4 karakterli bir şifre belirleyin.');
          }

          return {
            companyId,
            clientKey,
            name: String(s.ad || 'Kullanıcı'),
            role: s.rol === 'yonetici' ? 'yonetici' : 'saha',
            pin: prevStaff.pinHash ? '***' : prevStaff.pin,
            pinHash: prevStaff.pinHash,
            searchEnabled: s.aramaYetki !== false,
            balanceEnabled: s.bakiyeYetki !== false,
            customOps: s.ozelOps || null,
          };
        });

        await tx.delete(companyStaff).where(eq(companyStaff.companyId, companyId));
        if (nextStaffValues.length > 0) {
          await tx.insert(companyStaff).values(nextStaffValues);
        }
      }

      if (Array.isArray(payload.kasalar)) {
        await tx.delete(registers).where(eq(registers.companyId, companyId));
        if (payload.kasalar.length > 0) {
          await tx.insert(registers).values(
            payload.kasalar.map((r) => ({
              companyId,
              clientKey: String(r.id),
              name: String(r.ad || 'Kasa'),
              type: r.tur === 'ana' ? 'ana' : 'saha',
              active: r.aktif !== false,
              authorizedStaffKeys: Array.isArray(r.yetkiliIds) ? r.yetkiliIds : ['u_admin'],
            })),
          );
        }
      }

      if (Array.isArray(payload.kayitlar)) {
        if (authCtx.staffKey && authCtx.staffKey !== 'u_admin') {
          const [regRows, existingTx] = await Promise.all([
            tx.select().from(registers).where(eq(registers.companyId, companyId)),
            tx.select().from(transactions).where(eq(transactions.companyId, companyId)),
          ]);
          const kisiCfg = existingYetki.kisiYetki?.[authCtx.staffKey];
          const canTransferSend = Boolean(kisiCfg?.transferGondermeYetki);
          const tumKasalar =
            kisiCfg && typeof kisiCfg.tumKasalarYetki === 'boolean'
              ? kisiCfg.tumKasalarYetki
              : true;
          const mainRegKeys = new Set(
            regRows.filter((r) => r.type === 'ana' || r.clientKey === 'ana').map((r) => r.clientKey),
          );
          const assignedRegKeys = new Set(
            regRows
              .filter((r) => {
                if (!r.active) return false;
                if (tumKasalar) return true;
                if (
                  kisiCfg?.islemKasaId &&
                  kisiCfg.islemKasaId !== '__aktif__' &&
                  r.clientKey === kisiCfg.islemKasaId
                ) {
                  return true;
                }
                return Array.isArray(r.authorizedStaffKeys) && r.authorizedStaffKeys.includes(authCtx.staffKey!);
              })
              .map((r) => r.clientKey),
          );
          const hasAnaAuth = Array.from(mainRegKeys).some((k) => assignedRegKeys.has(k));
          const existingById = new Map(existingTx.map((t) => [Number(t.clientId), t]));

          for (const k of payload.kayitlar) {
            if (k.ad !== 'Kasa Transferi (Giden)' && k.ad !== 'Kasa Transferi (Gelen)') continue;
            const regKey = String(k.kasaId || '');
            const prev = existingById.get(Number(k.id));
            const unchanged = Boolean(
              prev &&
                prev.operationName === k.ad &&
                prev.registerKey === regKey &&
                String(prev.sourceRegisterKey || '') === String(k.kaynakKasa || '') &&
                String(prev.targetRegisterKey || '') === String(k.hedefKasa || '') &&
                Number(prev.amount) === Number(k.tutar || 0) &&
                Boolean(prev.handedOver) === Boolean(k.teslimEdildi),
            );
            if (unchanged) continue;

            const srcKey = k.ad === 'Kasa Transferi (Giden)' ? regKey : String(k.kaynakKasa || '');
            const dstKey = k.ad === 'Kasa Transferi (Gelen)' ? regKey : String(k.hedefKasa || '');
            if (!hasAnaAuth && (mainRegKeys.has(regKey) || mainRegKeys.has(srcKey) || mainRegKeys.has(dstKey))) {
              throw new ForbiddenAccessError(
                'Ana Kasa yetkiniz olmadığı için Ana Kasa ile transfer işlemi yapamazsınız.',
              );
            }
            const canDoThisTransfer =
              assignedRegKeys.has(dstKey) || (canTransferSend && assignedRegKeys.has(srcKey));
            if (!canDoThisTransfer) {
              throw new ForbiddenAccessError(
                canTransferSend
                  ? 'Kasa transferini yalnızca yetkili olduğunuz kasadan veya kasaya yapabilirsiniz.'
                  : 'Kasa transferini yalnızca alıcı kasanın yetkili kullanıcısı yapabilir.',
              );
            }
          }
        }

        await tx.delete(transactions).where(eq(transactions.companyId, companyId));
        for (let i = 0; i < payload.kayitlar.length; i += 200) {
          const chunk = payload.kayitlar.slice(i, i + 200);
          await tx.insert(transactions).values(
            chunk.map((k) => ({
              companyId,
              clientId: Number(k.id) || Date.now() + i,
              registerKey: String(k.kasaId || 'ana'),
              txDate: String(k.tarih || new Date().toISOString().slice(0, 10)),
              category: String(k.tur || 'gelir'),
              operationName: String(k.ad || 'Nakit Tahsilat'),
              bank: k.banka || null,
              targetBank: k.hedefBanka || null,
              sourceRegisterKey: k.kaynakKasa || null,
              targetRegisterKey: k.hedefKasa || null,
              pairClientId: k.esId ? Number(k.esId) : null,
              handoverId: k.devirId ? Number(k.devirId) : null,
              handedOver: Boolean(k.teslimEdildi),
              description: String(k.aciklama || '-'),
              amount: Number(k.tutar) || 0,
              photos: sanitizePhotoList(k.fotolar),
              boxes: k.kutular || { s: false, m: false, k: false },
              createdByKey: String(k.olusturanId || 'u_admin'),
              createdByName: String(k.olusturanAd || 'Yönetici'),
            })),
          );
        }
      }

      return true;
    });

    return updated;
  } catch (error) {
    if (error instanceof ConflictError || error instanceof LicenseError || error instanceof ForbiddenAccessError) throw error;
    console.error('Database syncCompanyState failed:', error);
    throw new Error('Firma verileri kaydedilemedi.', { cause: error });
  }
}

export async function updateCompanySupportAccess(
  companyId: number,
  actor: {
    ownerUserId?: number;
    staffKey?: string;
    staffRole?: 'yonetici' | 'saha';
    actorName?: string;
  },
  input: {
    action: 'grant' | 'revoke';
    durationHours?: number;
  },
) {
  try {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId));
    if (!company) return null;

    const currentYetki = sanitizeYetki(company.permissionsConfig);
    const isDirectOwner = Boolean(
      actor.ownerUserId &&
        company.ownerUserId === actor.ownerUserId &&
        !currentYetki.isCustomerOrg,
    );
    const isPrimaryCompanyAdmin =
      actor.staffKey === 'u_admin' && actor.staffRole === 'yonetici';

    if (!isDirectOwner && !isPrimaryCompanyAdmin) {
      throw new ForbiddenAccessError(
        'Destek erişim iznini yalnızca firmanın kendi ana yöneticisi açıp kapatabilir.',
      );
    }

    const nextYetki: YetkiAyar = { ...currentYetki };
    if (input.action === 'grant') {
      const hours = Math.max(1, Math.min(24, Number(input.durationHours) || 1));
      nextYetki.supportAccessExpiresAt = Date.now() + hours * 3600 * 1000;
      nextYetki.supportAccessGrantedBy =
        (actor.actorName || 'Ana Yönetici').trim().slice(0, 80) || 'Ana Yönetici';
    } else {
      nextYetki.supportAccessExpiresAt = null;
      nextYetki.supportAccessGrantedBy = null;
    }

    await db
      .update(companies)
      .set({ permissionsConfig: nextYetki })
      .where(eq(companies.id, companyId));

    const aktif = isSupportAccessActive(nextYetki);
    return {
      aktif,
      bitisTarihi:
        aktif && nextYetki.supportAccessExpiresAt
          ? new Date(nextYetki.supportAccessExpiresAt).toISOString()
          : null,
      verilenKisi: nextYetki.supportAccessGrantedBy || null,
      destekModu: false,
    };
  } catch (error) {
    if (error instanceof ForbiddenAccessError) throw error;
    console.error('Database updateCompanySupportAccess failed:', error);
    throw new Error('Destek erişim izni güncellenemedi.', { cause: error });
  }
}

export async function listCompanyStaffForAdminReset(companyId: number) {
  try {
    const [company] = await db
      .select({
        id: companies.id,
        name: companies.name,
        companyCode: companies.companyCode,
      })
      .from(companies)
      .where(eq(companies.id, companyId));
    if (!company) return null;

    const staff = await db
      .select({
        id: companyStaff.clientKey,
        name: companyStaff.name,
        role: companyStaff.role,
      })
      .from(companyStaff)
      .where(eq(companyStaff.companyId, companyId))
      .orderBy(asc(companyStaff.id));

    return {
      companyId: company.id,
      companyName: company.name,
      companyCode: company.companyCode || `firma-${company.id}`,
      staff,
    };
  } catch (error) {
    console.error('Database listCompanyStaffForAdminReset failed:', error);
    throw new Error('Firma kullanıcı listesi alınamadı.', { cause: error });
  }
}

export async function resetCompanyStaffPasswordByAdmin(
  companyId: number,
  staffKey: string,
  newPassword: string,
) {
  const cleanKey = String(staffKey || '').trim();
  const cleanPass = String(newPassword || '').trim();
  if (!cleanKey) {
    throw new ConflictError('Lütfen şifresi sıfırlanacak kullanıcıyı seçin.');
  }
  if (cleanPass.length < 4 || cleanPass.length > 64) {
    throw new ConflictError('Yeni şifre en az 4, en fazla 64 karakter olmalıdır.');
  }

  try {
    const [company] = await db
      .select({
        id: companies.id,
        name: companies.name,
        companyCode: companies.companyCode,
      })
      .from(companies)
      .where(eq(companies.id, companyId));
    if (!company) return null;

    const [staffRow] = await db
      .select()
      .from(companyStaff)
      .where(and(eq(companyStaff.companyId, companyId), eq(companyStaff.clientKey, cleanKey)));
    if (!staffRow) {
      throw new ConflictError('Seçilen kullanıcı bu firmada bulunamadı.');
    }

    const pinHash = await hashSecret(cleanPass);
    await db
      .update(companyStaff)
      .set({ pin: '***', pinHash })
      .where(eq(companyStaff.id, staffRow.id));

    return {
      companyId: company.id,
      companyName: company.name,
      companyCode: company.companyCode || `firma-${company.id}`,
      staffKey: staffRow.clientKey,
      staffName: staffRow.name,
      role: staffRow.role,
    };
  } catch (error) {
    if (error instanceof ConflictError) throw error;
    console.error('Database resetCompanyStaffPasswordByAdmin failed:', error);
    throw new Error('Şifre sıfırlanamadı.', { cause: error });
  }
}

export async function updateCompanyLicense(
  companyId: number,
  input: {
    licenseStatus?: LicenseStatus;
    addDays?: number | null;
    expiresAt?: string | null;
    unlimited?: boolean;
    licenseNote?: string;
  },
) {
  try {
    const [existing] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId));
    if (!existing) return null;

    let nextStatus: LicenseStatus =
      input.licenseStatus === 'trial' ||
      input.licenseStatus === 'active' ||
      input.licenseStatus === 'suspended'
        ? input.licenseStatus
        : ((existing.licenseStatus === 'trial' || existing.licenseStatus === 'suspended'
            ? existing.licenseStatus
            : 'active') as LicenseStatus);

    let nextExpiresAt = existing.expiresAt ? new Date(existing.expiresAt) : null;
    if (input.unlimited) {
      nextExpiresAt = null;
      if (!input.licenseStatus) nextStatus = 'active';
    } else if (typeof input.addDays === 'number' && Number.isFinite(input.addDays) && input.addDays > 0) {
      const baseMs = Math.max(Date.now(), nextExpiresAt ? nextExpiresAt.getTime() : 0);
      nextExpiresAt = new Date(baseMs + input.addDays * 86400000);
      if (!input.licenseStatus && nextStatus === 'suspended') {
        nextStatus = 'active';
      }
    } else if (input.expiresAt !== undefined) {
      if (input.expiresAt === null || input.expiresAt === '') {
        nextExpiresAt = null;
      } else {
        const parsed = new Date(input.expiresAt);
        if (!Number.isNaN(parsed.getTime())) {
          nextExpiresAt = parsed;
        }
      }
    }

    const [updated] = await db
      .update(companies)
      .set({
        licenseStatus: nextStatus,
        expiresAt: nextExpiresAt,
        ...(input.licenseNote !== undefined
          ? { licenseNote: String(input.licenseNote || '').slice(0, 160) || null }
          : {}),
      })
      .where(eq(companies.id, companyId))
      .returning();

    const lic = evaluateLicenseAccess(updated);
    return {
      id: updated.id,
      name: updated.name,
      companyCode: updated.companyCode || `firma-${updated.id}`,
      licenseStatus: lic.status,
      expiresAt: lic.expiresAt,
      remainingDays: lic.remainingDays,
      expired: !lic.allowed,
      licenseNote: updated.licenseNote || '',
    };
  } catch (error) {
    console.error('Database updateCompanyLicense failed:', error);
    throw new Error('Firma lisansı güncellenemedi.', { cause: error });
  }
}

export async function deleteCompanyByAdmin(companyId: number) {
  try {
    const all = await db.select({ id: companies.id }).from(companies);
    const target = all.find((c) => c.id === companyId);
    if (!target) return { status: 'NOT_FOUND' as const };
    if (all.length <= 1) return { status: 'LAST_COMPANY' as const };

    await db.delete(companies).where(eq(companies.id, companyId));
    return { status: 'DELETED' as const };
  } catch (error) {
    console.error('Database deleteCompanyByAdmin failed:', error);
    throw new Error('Firma silinemedi.', { cause: error });
  }
}

export async function deleteCompanyForUser(userId: number, companyId: number) {
  try {
    const owned = await listUserCompanies(userId);
    const target = owned.find((c) => c.id === companyId);
    if (!target) return { status: 'NOT_FOUND' as const };
    if (owned.length <= 1) return { status: 'LAST_COMPANY' as const };

    await db
      .delete(companies)
      .where(and(eq(companies.id, companyId), eq(companies.ownerUserId, userId)));
    return { status: 'DELETED' as const };
  } catch (error) {
    console.error('Database deleteCompanyForUser failed:', error);
    throw new Error('Firma silinemedi.', { cause: error });
  }
}
