import { onAuthStateChanged, type User } from 'firebase/auth';
import * as XLSX from 'xlsx';
import {
  auth,
  getGoogleRedirectResult,
  logOut,
  signInWithGoogle,
  signInWithGoogleRedirect,
} from './lib/firebase.ts';

export interface CariListItem {
  ad: string;
  bakiye: number;
  not?: string;
  bazTs?: number | null;
  bazTarih?: string | null;
}

export interface BakiyeExcelColMap {
  dateCol: number;
  nameCol: number;
  amountCol: number;
  debitCol: number;
  creditCol: number;
  typeCol: number;
  descCol: number;
}

export interface BakiyeExcelSheetData {
  fileName: string;
  sheetName: string;
  rows: unknown[][];
  headerIdx: number;
  headers: string[];
  detected: BakiyeExcelColMap;
}

export interface BakiyeExcelRow {
  tarih: string;
  ad: 'Satış' | 'Satın Alma' | 'Borç Ekle' | 'Alacak Ekle';
  cari: string;
  aciklama: string;
  tutar: number;
}

export interface BakiyeExcelParseOpts {
  mode: 'auto' | 'satis' | 'satin-alma';
  defaultDate: string;
  fallbackOp: 'Satış' | 'Satın Alma' | 'Borç Ekle' | 'Alacak Ekle';
  colMap: BakiyeExcelColMap;
}

export interface CloudUser {
  uid: string;
  email: string;
  displayName: string | null;
}

export interface SiteMetrics {
  totalVisits: number;
  todayVisits: number;
  last7DaysVisits: number;
  totalDownloads: number;
  todayDownloads: number;
  last7DaysDownloads: number;
}

export interface CompanySessionInfo {
  mode: 'company';
  companyId: number;
  companyCode: string;
  staffKey: string;
  staffName: string;
  role: 'yonetici' | 'saha';
}

export interface CompanySummary {
  id: number;
  name: string;
  companyCode?: string | null;
  boxCount: number;
  createdAt?: string;
}

export interface CompanyLicenseInfo {
  status: 'trial' | 'active' | 'suspended';
  expiresAt: string | null;
  remainingDays: number | null;
  note?: string;
}

export interface CompanySupportAccessInfo {
  aktif: boolean;
  bitisTarihi: string | null;
  verilenKisi: string | null;
  destekModu?: boolean;
}

export interface AdminCompanySummary {
  id: number;
  name: string;
  companyCode: string;
  ownerEmail: string;
  ownerName: string;
  licenseStatus: 'trial' | 'active' | 'suspended';
  expiresAt: string | null;
  remainingDays: number | null;
  expired: boolean;
  licenseNote: string;
  transactionCount: number;
  registerCount: number;
  staffCount: number;
  isOwnPersonalCompany?: boolean;
  supportAccessActive?: boolean;
  supportAccessExpiresAt?: string | null;
  supportAccessRemainingMinutes?: number | null;
  createdAt: string;
}

export interface CompanyStateResponse {
  companyId: number;
  firmaKod?: string;
  firmaAd: string;
  lisans?: CompanyLicenseInfo;
  destekErisim?: CompanySupportAccessInfo;
  kutuSayisi: number;
  sonKutuSayisi: number;
  kutuGoster: boolean;
  sifreSor: boolean;
  yetkiAyar: Record<string, unknown>;
  aktifKulId: string;
  aktifKasaId: string;
  kullanicilar: unknown[];
  kasalar: unknown[];
  kayitlar: unknown[];
}

export interface ErtuCloudBridge {
  onAuthChange: (cb: (user: CloudUser | null) => void) => () => void;
  signIn: () => Promise<CloudUser>;
  signOut: () => Promise<void>;
  companyLogin: (input: {
    companyCode: string;
    username: string;
    password: string;
  }) => Promise<{
    session: CompanySessionInfo;
    company: CompanyStateResponse;
    companies: CompanySummary[];
  }>;
  registerCompany: (input: {
    name: string;
    companyCode?: string;
    adminName?: string;
    adminPassword: string;
    mainRegisterName?: string;
    boxCount?: number;
  }) => Promise<{
    session: CompanySessionInfo;
    company: CompanyStateResponse;
    companies: CompanySummary[];
  }>;
  getCompanySession: () => CompanySessionInfo | null;
  restoreCompanySession: () => Promise<{
    session: CompanySessionInfo;
    company: CompanyStateResponse;
    companies: CompanySummary[];
  } | null>;
  listCompanies: () => Promise<{
    user?: CloudUser;
    isProgramOwner?: boolean;
    companies: CompanySummary[];
  }>;
  createCompany: (input: Record<string, unknown>) => Promise<{
    company: CompanyStateResponse;
    companies: CompanySummary[];
  }>;
  loadCompany: (companyId: number) => Promise<{ company: CompanyStateResponse }>;
  syncState: (
    companyId: number,
    payload: Record<string, unknown>,
  ) => Promise<{ ok: boolean; companies?: CompanySummary[] }>;
  deleteCompany: (companyId: number) => Promise<{
    ok: boolean;
    companies: CompanySummary[];
  }>;
  adminListCompanies: () => Promise<{ companies: AdminCompanySummary[] }>;
  adminCreateCompany: (input: Record<string, unknown>) => Promise<{
    company: CompanyStateResponse;
    adminCompanies: AdminCompanySummary[];
    companies: CompanySummary[];
  }>;
  adminUpdateLicense: (
    companyId: number,
    input: {
      licenseStatus?: 'trial' | 'active' | 'suspended';
      addDays?: number | null;
      expiresAt?: string | null;
      unlimited?: boolean;
      licenseNote?: string;
    },
  ) => Promise<{ company: AdminCompanySummary; companies: AdminCompanySummary[] }>;
  adminDeleteCompany: (companyId: number) => Promise<{
    ok: boolean;
    companies: AdminCompanySummary[];
  }>;
  trackSiteVisit: () => void;
  adminGetMetrics: () => Promise<SiteMetrics>;
  setSupportAccess: (
    companyId: number,
    input: { action: 'grant' | 'revoke'; durationHours?: number },
  ) => Promise<{ ok: boolean; destekErisim: CompanySupportAccessInfo }>;
  adminListCompanyStaff: (companyId: number) => Promise<{
    companyId: number;
    companyName: string;
    companyCode: string;
    staff: Array<{ id: string; name: string; role: string }>;
  }>;
  adminResetCompanyPassword: (
    companyId: number,
    input: { staffKey: string; newPassword: string },
  ) => Promise<{
    ok: boolean;
    reset: {
      companyId: number;
      companyName: string;
      companyCode: string;
      staffKey: string;
      staffName: string;
      role: string;
    };
  }>;
  flushSync: () => Promise<void>;
  parseExcelCari: (file: File) => Promise<CariListItem[]>;
  readExcelBakiyeSheet: (file: File) => Promise<BakiyeExcelSheetData>;
  parseBakiyeSheetRows: (
    sheet: BakiyeExcelSheetData,
    opts: BakiyeExcelParseOpts,
  ) => { rows: BakiyeExcelRow[]; skipped: number };
  downloadBakiyeExcelTemplate: () => boolean;
  exportExcelKayitlar: (input: {
    fileName: string;
    firmaAd: string;
    tarihEtiket: string;
    kasaEtiket: string;
    filtreNot?: string;
    olusturmaZamani: string;
    kutuAcik: boolean;
    toplamGiris: number;
    toplamCikis: number;
    netToplam: number;
    gunSonuTarih?: string;
    gunSonuNakit?: number;
    rows: Array<{
      sira: number;
      tarih: string;
      saat: string;
      kasa: string;
      islemTuru: string;
      banka: string;
      aciklama: string;
      giris: number | null;
      cikis: number | null;
      net: number;
      kaydeden: string;
      durum: string;
      kutuS?: string;
      kutuM?: string;
      kutuK?: string;
    }>;
    ozetRows: Array<{
      islemTuru: string;
      adet: number;
      yon: string;
      toplam: number;
    }>;
    kasaBakiyeRows?: Array<{
      kasa: string;
      bakiye: number;
    }>;
  }) => boolean;
  exportExcelKapanis: (input: {
    fileName: string;
    firmaAd: string;
    kasaAd: string;
    tarihEtiket: string;
    olusturmaZamani: string;
    sorumluAd: string;
    durumEtiket: string;
    not?: string;
    oncekiDevir: number;
    gunGiris: number;
    gunCikis: number;
    kasaTutar: number;
    sayimToplam: number;
    fark: number;
    kapanisBilgi?: string;
    hareketRows: Array<{
      sira: number;
      saat: string;
      islemTuru: string;
      aciklama: string;
      giris: number | null;
      cikis: number | null;
      kaydeden: string;
    }>;
    digerGruplar?: Array<{
      baslik: string;
      toplam: number;
      rows: Array<{
        sira: number;
        saat: string;
        islemTuru: string;
        banka: string;
        aciklama: string;
        tutar: number;
        yon: string;
        kaydeden: string;
      }>;
    }>;
    paraDokumRows: Array<{
      etiket: string;
      birim: number;
      adet: number;
      tutar: number;
    }>;
  }) => boolean;
}

declare global {
  interface Window {
    ErtuCloud?: ErtuCloudBridge;
    __ertuCloudReady?: () => void;
  }
}

// Held strictly in JS memory (never persisted to localStorage/sessionStorage).
let companyBearerToken: string | null = null;
let activeCompanySession: CompanySessionInfo | null = null;
let syncChain: Promise<unknown> = Promise.resolve();

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const errMsg =
      body &&
      typeof body === 'object' &&
      'error' in body &&
      typeof (body as { error: unknown }).error === 'string'
        ? (body as { error: string }).error
        : `Sunucu hatası (${res.status})`;
    throw new Error(errMsg);
  }
  return body as T;
}

async function smartAuthFetch(input: string, init: RequestInit = {}): Promise<Response> {
  let token: string | null = companyBearerToken;
  if (!token) {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) {
      throw new Error('Oturum açmanız gerekiyor.');
    }
    token = await user.getIdToken();
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

function toCloudUser(u: User): CloudUser {
  return {
    uid: u.uid,
    email: u.email || '',
    displayName: u.displayName || null,
  };
}

function parseCariNum(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? Number(raw.toFixed(2)) : 0;
  }
  const str = String(raw ?? '').trim();
  if (!str) return 0;

  let sign = 1;
  const upper = str.toLocaleUpperCase('tr');
  if (/\bA\b|\(A\)|ALACAK/.test(upper)) sign = -1;
  else if (/\bB\b|\(B\)|BOR[ÇC]/.test(upper)) sign = 1;

  let cleaned = str
    .replace(/₺|TL|TRY|USD|EUR|\b[BA]\b|\([BA]\)|ALACAK|BOR[ÇC]/gi, '')
    .replace(/\s+/g, '');
  if (!cleaned) return 0;

  if (cleaned.startsWith('-')) {
    sign = -sign;
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith('+')) {
    cleaned = cleaned.slice(1);
  }
  if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
    sign = -sign;
    cleaned = cleaned.slice(1, -1);
  }
  cleaned = cleaned.replace(/[^0-9.,]/g, '');
  if (!cleaned) return 0;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    if (lastComma > lastDot) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    const decimals = cleaned.length - lastComma - 1;
    if (decimals === 3 && cleaned.indexOf(',') === lastComma && Number(cleaned.replace(',', '')) >= 1000) {
      // Ambiguous like 1,250 -> treat comma as decimal if <=2 digits, otherwise thousands
      cleaned = cleaned.replace(',', '');
    } else {
      cleaned = cleaned.replace(',', '.');
    }
  } else if (lastDot !== -1) {
    const dotCount = (cleaned.match(/\./g) || []).length;
    const decimals = cleaned.length - lastDot - 1;
    if (dotCount > 1 || decimals === 3) {
      cleaned = cleaned.replace(/\./g, '');
    }
  }

  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Number((sign * num).toFixed(2)) : 0;
}

const bridge: ErtuCloudBridge = {
  onAuthChange(cb) {
    void getGoogleRedirectResult().catch(() => null);
    return onAuthStateChanged(auth, (user) => {
      if (user) {
        companyBearerToken = null;
        activeCompanySession = null;
      }
      cb(user ? toCloudUser(user) : null);
    });
  },

  async signIn() {
    companyBearerToken = null;
    activeCompanySession = null;
    try {
      const cred = await signInWithGoogle();
      void fetch('/api/auth/company-logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'ErtuKasa' },
      }).catch(() => undefined);
      return toCloudUser(cred.user);
    } catch (err: unknown) {
      const code =
        err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
      if (code === 'auth/popup-blocked' && window.top === window.self) {
        await signInWithGoogleRedirect();
      }
      throw err;
    }
  },

  async signOut() {
    await syncChain.catch(() => undefined);
    companyBearerToken = null;
    activeCompanySession = null;
    await fetch('/api/auth/company-logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'ErtuKasa' },
    }).catch(() => undefined);
    if (auth.currentUser) {
      await logOut();
    }
  },

  async companyLogin(input) {
    await syncChain.catch(() => undefined);
    if (auth.currentUser) {
      await logOut().catch(() => undefined);
    }
    const res = await fetch('/api/auth/company-login', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'ErtuKasa',
      },
      body: JSON.stringify(input),
    });
    const data = await parseJsonOrThrow<{
      token: string;
      session: CompanySessionInfo;
      company: CompanyStateResponse;
      companies: CompanySummary[];
    }>(res);
    companyBearerToken = data.token;
    activeCompanySession = data.session;
    return {
      session: data.session,
      company: data.company,
      companies: data.companies,
    };
  },

  async registerCompany(input) {
    await syncChain.catch(() => undefined);
    if (auth.currentUser) {
      await logOut().catch(() => undefined);
    }
    const res = await fetch('/api/auth/register-company', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'ErtuKasa',
      },
      body: JSON.stringify(input),
    });
    const data = await parseJsonOrThrow<{
      token: string;
      session: CompanySessionInfo;
      company: CompanyStateResponse;
      companies: CompanySummary[];
    }>(res);
    companyBearerToken = data.token;
    activeCompanySession = data.session;
    return {
      session: data.session,
      company: data.company,
      companies: data.companies,
    };
  },

  getCompanySession() {
    return activeCompanySession;
  },

  async restoreCompanySession() {
    const res = await fetch('/api/auth/company-session', {
      method: 'GET',
      credentials: 'include',
      headers: { 'X-Requested-With': 'ErtuKasa' },
    });
    if (res.status === 401 || res.status === 404) {
      companyBearerToken = null;
      activeCompanySession = null;
      return null;
    }
    const data = await parseJsonOrThrow<{
      authenticated?: boolean;
      token?: string;
      session?: CompanySessionInfo;
      company?: CompanyStateResponse;
      companies?: CompanySummary[];
    }>(res);
    if (data.authenticated === false || !data.token || !data.session || !data.company) {
      companyBearerToken = null;
      activeCompanySession = null;
      return null;
    }
    companyBearerToken = data.token;
    activeCompanySession = data.session;
    return {
      session: data.session,
      company: data.company,
      companies: data.companies || [],
    };
  },

  async listCompanies() {
    const res = await smartAuthFetch('/api/companies');
    return parseJsonOrThrow<{
      user?: CloudUser;
      isProgramOwner?: boolean;
      companies: CompanySummary[];
    }>(res);
  },

  async createCompany(input) {
    await syncChain.catch(() => undefined);
    const res = await smartAuthFetch('/api/companies', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{
      company: CompanyStateResponse;
      companies: CompanySummary[];
    }>(res);
  },

  async loadCompany(companyId) {
    await syncChain.catch(() => undefined);
    const res = await smartAuthFetch(`/api/companies/${companyId}`);
    return parseJsonOrThrow<{ company: CompanyStateResponse }>(res);
  },

  syncState(companyId, payload) {
    const next = syncChain
      .catch(() => undefined)
      .then(async () => {
        const res = await smartAuthFetch(`/api/companies/${companyId}/state`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        return parseJsonOrThrow<{ ok: boolean; companies?: CompanySummary[] }>(res);
      });
    syncChain = next;
    return next;
  },

  async deleteCompany(companyId) {
    await syncChain.catch(() => undefined);
    const res = await smartAuthFetch(`/api/companies/${companyId}`, {
      method: 'DELETE',
    });
    return parseJsonOrThrow<{ ok: boolean; companies: CompanySummary[] }>(res);
  },

  async adminListCompanies() {
    const res = await smartAuthFetch('/api/admin/companies');
    return parseJsonOrThrow<{ companies: AdminCompanySummary[] }>(res);
  },

  async adminCreateCompany(input) {
    await syncChain.catch(() => undefined);
    const res = await smartAuthFetch('/api/admin/companies', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{
      company: CompanyStateResponse;
      adminCompanies: AdminCompanySummary[];
      companies: CompanySummary[];
    }>(res);
  },

  async adminUpdateLicense(companyId, input) {
    const res = await smartAuthFetch(`/api/admin/companies/${companyId}/license`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{
      company: AdminCompanySummary;
      companies: AdminCompanySummary[];
    }>(res);
  },

  async adminDeleteCompany(companyId) {
    await syncChain.catch(() => undefined);
    const res = await smartAuthFetch(`/api/admin/companies/${companyId}`, {
      method: 'DELETE',
    });
    return parseJsonOrThrow<{ ok: boolean; companies: AdminCompanySummary[] }>(res);
  },

  trackSiteVisit() {
    try {
      if (sessionStorage.getItem('ertukasa_visit_counted')) return;
      sessionStorage.setItem('ertukasa_visit_counted', '1');
    } catch {
      // sessionStorage kapalıysa yine de tekil istek gönder
    }
    fetch('/api/metrics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
    }).catch(() => undefined);
  },

  async adminGetMetrics() {
    const res = await smartAuthFetch('/api/admin/metrics');
    return parseJsonOrThrow<SiteMetrics>(res);
  },

  async setSupportAccess(companyId, input) {
    const res = await smartAuthFetch(`/api/companies/${companyId}/support-access`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{ ok: boolean; destekErisim: CompanySupportAccessInfo }>(res);
  },

  async adminListCompanyStaff(companyId) {
    const res = await smartAuthFetch(`/api/admin/companies/${companyId}/staff`);
    return parseJsonOrThrow<{
      companyId: number;
      companyName: string;
      companyCode: string;
      staff: Array<{ id: string; name: string; role: string }>;
    }>(res);
  },

  async adminResetCompanyPassword(companyId, input) {
    const res = await smartAuthFetch(`/api/admin/companies/${companyId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
    return parseJsonOrThrow<{
      ok: boolean;
      reset: {
        companyId: number;
        companyName: string;
        companyCode: string;
        staffKey: string;
        staffName: string;
        role: string;
      };
    }>(res);
  },

  async flushSync() {
    await syncChain.catch(() => undefined);
  },

  async parseExcelCari(file) {
    const buf = await file.arrayBuffer();
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    let wb: XLSX.WorkBook;
    if (ext === 'csv' || ext === 'txt') {
      let text = '';
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
      } catch {
        text = new TextDecoder('windows-1254').decode(buf);
      }
      wb = XLSX.read(text, { type: 'string' });
    } else {
      wb = XLSX.read(buf, { type: 'array' });
    }

    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) return [];
    const ws = wb.Sheets[firstSheet];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });
    if (!rows.length) return [];

    let headerIdx = -1;
    let nameCol = -1;
    let balCol = -1;
    let debitCol = -1;
    let creditCol = -1;
    let sideCol = -1;
    let noteCol = -1;

    const norm = (v: unknown) =>
      String(v ?? '')
        .trim()
        .toLocaleLowerCase('tr')
        .replace(/[_.-]+/g, ' ')
        .replace(/\s+/g, ' ');

    const maxScan = Math.min(rows.length, 15);
    for (let r = 0; r < maxScan; r++) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;
      let cName = -1;
      let cBal = -1;
      let cDebit = -1;
      let cCredit = -1;
      let cSide = -1;
      let cNote = -1;

      for (let c = 0; c < row.length; c++) {
        const h = norm(row[c]);
        if (!h) continue;
        if (
          cName === -1 &&
          /unvan|ünvan|müşteri|musteri|cari ad|firma|hesap ad|ad soyad|isim|customer|title|^cari$|^ad$/.test(h)
        ) {
          cName = c;
        } else if (cBal === -1 && /bakiye|balance|net bakiye|son bakiye|kalan|genel toplam/.test(h)) {
          cBal = c;
        } else if (cDebit === -1 && /^bor[çc]$|bor[çc] toplam|debit/.test(h)) {
          cDebit = c;
        } else if (cCredit === -1 && /^alacak$|alacak toplam|credit/.test(h)) {
          cCredit = c;
        } else if (cSide === -1 && /^(b\/a|ba|tip|tür|tur|durum|b\/a durum)$/.test(h)) {
          cSide = c;
        } else if (cNote === -1 && /telefon|tel|not|açıklama|aciklama|şehir|sehir|bölge|bolge|grup/.test(h)) {
          cNote = c;
        }
      }

      if (cName !== -1 && (cBal !== -1 || cDebit !== -1 || cCredit !== -1)) {
        headerIdx = r;
        nameCol = cName;
        balCol = cBal;
        debitCol = cDebit;
        creditCol = cCredit;
        sideCol = cSide;
        noteCol = cNote;
        break;
      }
    }

    if (headerIdx === -1) {
      // Fallback: auto-detect columns from first populated row
      const sampleRow = rows.find((r) => Array.isArray(r) && r.some((cell) => String(cell ?? '').trim() !== ''));
      if (!sampleRow) return [];
      for (let c = 0; c < sampleRow.length; c++) {
        const val = String(sampleRow[c] ?? '').trim();
        if (!val) continue;
        const looksNumeric = /^[-+]?[\d.,\s]+(₺|TL|[BA])?$/i.test(val);
        if (nameCol === -1 && !looksNumeric && !/^\d{2,}(\.\d+)*$/.test(val)) {
          nameCol = c;
        } else if (balCol === -1 && looksNumeric) {
          balCol = c;
        }
      }
      if (nameCol === -1) nameCol = 0;
      if (balCol === -1) balCol = sampleRow.length > 1 ? 1 : 0;
    }

    const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;
    const byName = new Map<string, CariListItem>();

    for (let r = startRow; r < rows.length; r++) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;
      const ad = String(row[nameCol] ?? '').trim().slice(0, 120);
      if (!ad) continue;
      const adLower = ad.toLocaleLowerCase('tr');
      if (
        r === startRow &&
        headerIdx === -1 &&
        /unvan|ünvan|müşteri|musteri|cari|firma|isim/.test(adLower)
      ) {
        continue;
      }
      if (/^(toplam|genel toplam|ara toplam|sayfa toplam)$/i.test(adLower)) continue;

      let bakiye = 0;
      if (balCol !== -1) {
        bakiye = parseCariNum(row[balCol]);
        if (sideCol !== -1) {
          const sideVal = norm(row[sideCol]);
          if ((sideVal === 'a' || sideVal.startsWith('alacak')) && bakiye > 0) {
            bakiye = -bakiye;
          } else if ((sideVal === 'b' || sideVal.startsWith('borc') || sideVal.startsWith('borç')) && bakiye < 0) {
            bakiye = Math.abs(bakiye);
          }
        }
      } else {
        const borc = debitCol !== -1 ? parseCariNum(row[debitCol]) : 0;
        const alacak = creditCol !== -1 ? parseCariNum(row[creditCol]) : 0;
        bakiye = Number((borc - alacak).toFixed(2));
      }

      const not = noteCol !== -1 ? String(row[noteCol] ?? '').trim().slice(0, 160) : '';
      const existing = byName.get(adLower);
      if (existing) {
        existing.bakiye = Number((existing.bakiye + bakiye).toFixed(2));
        if (!existing.not && not) existing.not = not;
      } else {
        byName.set(adLower, not ? { ad, bakiye, not } : { ad, bakiye });
      }
      if (byName.size >= 5000) break;
    }

    return Array.from(byName.values());
  },

  async readExcelBakiyeSheet(file) {
    const buf = await file.arrayBuffer();
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    let wb: XLSX.WorkBook;
    if (ext === 'csv' || ext === 'txt') {
      let text = '';
      try {
        text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
      } catch {
        text = new TextDecoder('windows-1254').decode(buf);
      }
      wb = XLSX.read(text, { type: 'string', cellDates: true });
    } else {
      wb = XLSX.read(buf, { type: 'array', cellDates: true });
    }
    const sheetName = wb.SheetNames[0] || '';
    if (!sheetName) {
      return {
        fileName: file.name,
        sheetName: '',
        rows: [],
        headerIdx: -1,
        headers: [],
        detected: {
          dateCol: -1,
          nameCol: -1,
          amountCol: -1,
          debitCol: -1,
          creditCol: -1,
          typeCol: -1,
          descCol: -1,
        },
      };
    }
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '', raw: true });
    const norm = (v: unknown) =>
      String(v ?? '')
        .trim()
        .toLocaleLowerCase('tr')
        .replace(/[_.-]+/g, ' ')
        .replace(/\s+/g, ' ');

    let headerIdx = -1;
    let maxCols = 0;
    const scanLimit = Math.min(rows.length, 20);
    for (let r = 0; r < scanLimit; r++) {
      if (Array.isArray(rows[r]) && rows[r].length > maxCols) maxCols = rows[r].length;
    }

    const detected: BakiyeExcelColMap = {
      dateCol: -1,
      nameCol: -1,
      amountCol: -1,
      debitCol: -1,
      creditCol: -1,
      typeCol: -1,
      descCol: -1,
    };

    for (let r = 0; r < scanLimit; r++) {
      const row = rows[r];
      if (!Array.isArray(row)) continue;
      let cDate = -1;
      let cName = -1;
      let cAmt = -1;
      let cDebit = -1;
      let cCredit = -1;
      let cType = -1;
      let cDesc = -1;

      for (let c = 0; c < row.length; c++) {
        const h = norm(row[c]);
        if (!h) continue;
        if (cDate === -1 && /tarih|date|belge tar|fatura tar|islem tar|işlem tar/.test(h)) {
          cDate = c;
        } else if (
          cName === -1 &&
          /unvan|ünvan|müşteri|musteri|cari ad|cari unvan|firma|tedarik|hesap ad|ad soyad|isim|customer|supplier|title|^cari$|^ad$/.test(h)
        ) {
          cName = c;
        } else if (
          cType === -1 &&
          /işlem tür|islem tur|evrak tip|fatura tip|belge tip|hareket|^tip$|^tür$|^tur$|^type$/.test(h)
        ) {
          cType = c;
        } else if (
          cAmt === -1 &&
          /genel toplam|net tutar|fatura tutar|toplam tutar|meblağ|meblag|tutar|amount|total|^toplam$|^fiyat$|^net$/.test(h)
        ) {
          cAmt = c;
        } else if (cDebit === -1 && /^bor[çc]$|bor[çc] tutar|bor[çc] toplam|debit/.test(h)) {
          cDebit = c;
        } else if (cCredit === -1 && /^alacak$|alacak tutar|alacak toplam|credit/.test(h)) {
          cCredit = c;
        } else if (
          cDesc === -1 &&
          /açıklama|aciklama|belge no|fatura no|evrak no|fiş no|fis no|detay|not|ürün|urun|stok|referans|desc/.test(h)
        ) {
          cDesc = c;
        }
      }

      if (cName !== -1 && (cAmt !== -1 || cDebit !== -1 || cCredit !== -1)) {
        headerIdx = r;
        detected.dateCol = cDate;
        detected.nameCol = cName;
        detected.amountCol = cAmt;
        detected.debitCol = cDebit;
        detected.creditCol = cCredit;
        detected.typeCol = cType;
        detected.descCol = cDesc;
        break;
      }
    }

    const colLabel = (idx: number) => {
      const letters = XLSX.utils.encode_col(idx);
      if (headerIdx >= 0 && Array.isArray(rows[headerIdx])) {
        const txt = String(rows[headerIdx][idx] ?? '').trim();
        return txt ? `${letters} · ${txt}` : `${letters} Sütunu`;
      }
      return `${letters} Sütunu`;
    };

    const headers: string[] = [];
    for (let c = 0; c < maxCols; c++) {
      headers.push(colLabel(c));
    }

    if (headerIdx === -1 && maxCols > 0) {
      detected.dateCol = 0;
      detected.nameCol = maxCols > 1 ? 1 : 0;
      detected.amountCol = maxCols > 2 ? 2 : 1;
      detected.typeCol = maxCols > 3 ? 3 : -1;
      detected.descCol = maxCols > 4 ? 4 : -1;
    }

    return {
      fileName: file.name,
      sheetName,
      rows,
      headerIdx,
      headers,
      detected,
    };
  },

  parseBakiyeSheetRows(sheet, opts) {
    const { rows, headerIdx } = sheet;
    const { mode, defaultDate, fallbackOp, colMap } = opts;
    const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;
    const out: BakiyeExcelRow[] = [];
    let skipped = 0;

    const toIsoDate = (raw: unknown): string => {
      if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
        const y = raw.getFullYear();
        const m = String(raw.getMonth() + 1).padStart(2, '0');
        const d = String(raw.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
      }
      if (typeof raw === 'number' && raw > 20000 && raw < 80000) {
        const parsed = XLSX.SSF.parse_date_code(raw);
        if (parsed && parsed.y && parsed.m && parsed.d) {
          return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
        }
      }
      const s = String(raw ?? '').trim();
      if (!s) return defaultDate;
      const mIso = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
      if (mIso) {
        return `${mIso[1]}-${mIso[2].padStart(2, '0')}-${mIso[3].padStart(2, '0')}`;
      }
      const mTr = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
      if (mTr) {
        return `${mTr[3]}-${mTr[2].padStart(2, '0')}-${mTr[1].padStart(2, '0')}`;
      }
      const mTr2 = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2})$/);
      if (mTr2) {
        const yr = Number(mTr2[3]) >= 70 ? `19${mTr2[3]}` : `20${mTr2[3]}`;
        return `${yr}-${mTr2[2].padStart(2, '0')}-${mTr2[1].padStart(2, '0')}`;
      }
      return defaultDate;
    };

    const mapOp = (
      rawType: unknown,
      isNegative: boolean,
      hasDebit: boolean,
      hasCredit: boolean,
    ): 'Satış' | 'Satın Alma' | 'Borç Ekle' | 'Alacak Ekle' => {
      if (mode === 'satis') return 'Satış';
      if (mode === 'satin-alma') return 'Satın Alma';
      const t = String(rawType ?? '')
        .trim()
        .toLocaleLowerCase('tr');
      if (t) {
        if (/sat[ıi]n\s*alma|^al[ıi][şs]|mal\s*al[ıi]m|al[ıi][şs]\s*fat|giri[şs]\s*fat/.test(t)) {
          return 'Satın Alma';
        }
        if (/sat[ıi][şs]|ç[ıi]k[ıi][şs]\s*fat|irsaliye\s*sat|perakende|toptan\s*sat/.test(t)) {
          return 'Satış';
        }
        if (/alacak|tahsilat/.test(t)) return 'Alacak Ekle';
        if (/bor[çc]|ödeme|odeme/.test(t)) return 'Borç Ekle';
      }
      if (hasCredit && !hasDebit) return 'Satın Alma';
      if (hasDebit && !hasCredit) return 'Satış';
      if (isNegative) return 'Satın Alma';
      return fallbackOp;
    };

    const maxRows = 15000;
    for (let r = startRow; r < rows.length && out.length < maxRows; r++) {
      const row = rows[r];
      if (!Array.isArray(row)) {
        skipped++;
        continue;
      }
      const cari =
        colMap.nameCol >= 0 ? String(row[colMap.nameCol] ?? '').trim().slice(0, 120) : '';
      if (!cari) {
        const hasAny = row.some((cell) => String(cell ?? '').trim() !== '');
        if (hasAny) skipped++;
        continue;
      }
      const cariLow = cari.toLocaleLowerCase('tr');
      if (/^(toplam|genel toplam|ara toplam|sayfa toplam|nakli yekün|yekün)$/.test(cariLow)) {
        skipped++;
        continue;
      }

      let amt = 0;
      let isNeg = false;
      let hasDebit = false;
      let hasCredit = false;
      if (colMap.amountCol >= 0) {
        const parsed = parseCariNum(row[colMap.amountCol]);
        if (parsed < 0) isNeg = true;
        amt = Math.abs(parsed);
      } else {
        const dVal = colMap.debitCol >= 0 ? Math.abs(parseCariNum(row[colMap.debitCol])) : 0;
        const cVal = colMap.creditCol >= 0 ? Math.abs(parseCariNum(row[colMap.creditCol])) : 0;
        if (dVal > 0) {
          amt = dVal;
          hasDebit = true;
        } else if (cVal > 0) {
          amt = cVal;
          hasCredit = true;
        }
      }
      if (!Number.isFinite(amt) || amt <= 0.004) {
        skipped++;
        continue;
      }

      const tarih = colMap.dateCol >= 0 ? toIsoDate(row[colMap.dateCol]) : defaultDate;
      const op = mapOp(colMap.typeCol >= 0 ? row[colMap.typeCol] : '', isNeg, hasDebit, hasCredit);
      const rawDesc =
        colMap.descCol >= 0 ? String(row[colMap.descCol] ?? '').trim().slice(0, 180) : '';
      const aciklama = rawDesc && rawDesc !== '-' ? `${cari} · ${rawDesc}` : cari;

      out.push({
        tarih,
        ad: op,
        cari,
        aciklama,
        tutar: Number(amt.toFixed(2)),
      });
    }

    return { rows: out, skipped };
  },

  downloadBakiyeExcelTemplate() {
    const wb = XLSX.utils.book_new();
    const today = new Date();
    const trDate = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;
    const aoa = [
      ['Tarih', 'Müşteri / Cari Adı', 'İşlem Türü', 'Tutar', 'Belge No / Açıklama'],
      [trDate, 'Örnek Müşteri Ltd.', 'Satış', 12500.5, 'FAT-2026-001'],
      [trDate, 'Örnek Tedarikçi A.Ş.', 'Satın Alma', 8400, 'ALIS-2026-014'],
      [trDate, 'Örnek Müşteri Ltd.', 'Satış', 3200, 'FAT-2026-002'],
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 14 }, { wch: 28 }, { wch: 16 }, { wch: 14 }, { wch: 26 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Satış ve Satın Alma');
    XLSX.writeFile(wb, 'ErtuKasa_Bakiye_Sablon.xlsx');
    return true;
  },

  exportExcelKayitlar(input) {
    const wb = XLSX.utils.book_new();
    const headers = [
      'Sıra',
      'Tarih',
      'Saat',
      'Kasa',
      'İşlem Türü',
      'Banka / Hedef',
      'Açıklama',
      'Giriş (+)',
      'Çıkış (-)',
      'Net Tutar',
      'Kaydeden',
      'Durum',
    ];
    if (input.kutuAcik) {
      headers.push('Siyah Kutu', 'Mavi Kutu', 'Kırmızı Kutu');
    }

    const aoa: Array<Array<string | number | null>> = [
      [`${input.firmaAd || 'ErtuKasa'} — Kasa İşlem Raporu`],
      [`Tarih Aralığı: ${input.tarihEtiket}`, '', '', `Kasa: ${input.kasaEtiket}`, '', '', `Rapor Tarihi: ${input.olusturmaZamani}`],
    ];
    if (input.filtreNot) {
      aoa.push([`Aktif Filtreler: ${input.filtreNot}`]);
    }
    aoa.push([]);
    const headerRowIdx = aoa.length;
    aoa.push(headers);

    for (const r of input.rows) {
      const row: Array<string | number | null> = [
        r.sira,
        r.tarih,
        r.saat,
        r.kasa,
        r.islemTuru,
        r.banka,
        r.aciklama,
        r.giris,
        r.cikis,
        r.net,
        r.kaydeden,
        r.durum,
      ];
      if (input.kutuAcik) {
        row.push(r.kutuS || '', r.kutuM || '', r.kutuK || '');
      }
      aoa.push(row);
    }

    const totalRowIdx = aoa.length;
    aoa.push([
      '',
      '',
      '',
      '',
      '',
      '',
      `TOPLAM (${input.rows.length} kayıt)`,
      input.toplamGiris,
      input.toplamCikis,
      input.netToplam,
      '',
      '',
    ]);

    if (input.gunSonuTarih !== undefined && input.gunSonuNakit !== undefined) {
      aoa.push([
        '',
        '',
        '',
        '',
        '',
        '',
        `Gün Bitimi Kasa Nakit (${input.gunSonuTarih} · ${input.kasaEtiket})`,
        null,
        null,
        input.gunSonuNakit,
        '',
        '',
      ]);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const numCols = [7, 8, 9];
    for (let r = headerRowIdx + 1; r < aoa.length; r++) {
      for (const c of numCols) {
        const ref = XLSX.utils.encode_cell({ r, c });
        const cell = ws[ref];
        if (cell && typeof cell.v === 'number') {
          cell.z = '#,##0.00';
        }
      }
    }

    const merges: XLSX.Range[] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 2 } },
      { s: { r: 1, c: 3 }, e: { r: 1, c: 5 } },
      { s: { r: 1, c: 6 }, e: { r: 1, c: headers.length - 1 } },
    ];
    if (input.filtreNot) {
      merges.push({ s: { r: 2, c: 0 }, e: { r: 2, c: headers.length - 1 } });
    }
    ws['!merges'] = merges;

    ws['!autofilter'] = {
      ref: XLSX.utils.encode_range({
        s: { r: headerRowIdx, c: 0 },
        e: { r: Math.max(headerRowIdx, totalRowIdx - 1), c: headers.length - 1 },
      }),
    };

    const colWidths = [
      { wch: 6 },
      { wch: 12 },
      { wch: 7 },
      { wch: 18 },
      { wch: 22 },
      { wch: 18 },
      { wch: 34 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 16 },
      { wch: 11 },
    ];
    if (input.kutuAcik) {
      colWidths.push({ wch: 11 }, { wch: 11 }, { wch: 11 });
    }
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, 'Kayıtlar');

    const ozetAoa: Array<Array<string | number>> = [
      [`${input.firmaAd || 'ErtuKasa'} — Dönem Özeti`],
      [`Tarih: ${input.tarihEtiket}`, `Kasa: ${input.kasaEtiket}`, `Rapor Tarihi: ${input.olusturmaZamani}`],
      [],
      ['İşlem Türü', 'Adet', 'Yön', 'Toplam Tutar'],
    ];
    const ozetStart = ozetAoa.length;
    for (const o of input.ozetRows) {
      ozetAoa.push([o.islemTuru, o.adet, o.yon, o.toplam]);
    }
    ozetAoa.push([]);
    ozetAoa.push(['Toplam Giriş (+)', '', '+', input.toplamGiris]);
    ozetAoa.push(['Toplam Çıkış (-)', '', '-', input.toplamCikis]);
    ozetAoa.push(['Net Toplam', input.rows.length, input.netToplam >= 0 ? '+' : '-', input.netToplam]);

    if (input.kasaBakiyeRows && input.kasaBakiyeRows.length) {
      ozetAoa.push([]);
      ozetAoa.push([`Gün Bitimi Kasa Nakit Bakiyeleri (${input.gunSonuTarih || ''})`, '', '', '']);
      for (const kb of input.kasaBakiyeRows) {
        ozetAoa.push([kb.kasa, '', '', kb.bakiye]);
      }
    }

    const wsOzet = XLSX.utils.aoa_to_sheet(ozetAoa);
    for (let r = ozetStart; r < ozetAoa.length; r++) {
      const ref = XLSX.utils.encode_cell({ r, c: 3 });
      const cell = wsOzet[ref];
      if (cell && typeof cell.v === 'number') cell.z = '#,##0.00';
    }
    wsOzet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }];
    wsOzet['!cols'] = [{ wch: 30 }, { wch: 10 }, { wch: 8 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsOzet, 'Özet');

    const safeName = (input.fileName || 'ErtuKasa_Kayitlar.xlsx').replace(/[\\/:*?"<>|]/g, '_');
    XLSX.writeFile(wb, safeName.endsWith('.xlsx') ? safeName : `${safeName}.xlsx`);
    return true;
  },

  exportExcelKapanis(input) {
    const wb = XLSX.utils.book_new();
    const aoa: Array<Array<string | number | null>> = [
      [`${input.firmaAd || 'ErtuKasa'} — Kasa Kapanış Raporu`],
      [`Kasa: ${input.kasaAd}`, '', `Tarih: ${input.tarihEtiket}`, '', `Rapor Tarihi: ${input.olusturmaZamani}`, '', `Sorumlu: ${input.sorumluAd}`],
    ];
    if (input.kapanisBilgi) {
      aoa.push([input.kapanisBilgi]);
    }
    if (input.not) {
      aoa.push([`Kapanış Notu: ${input.not}`]);
    }
    aoa.push([]);
    const ozetHeaderIdx = aoa.length;
    aoa.push(['Önceki Devir', 'Gün İçi Giriş (+)', 'Gün İçi Çıkış (-)', 'Nakit Döküm Tutarı', 'Kasa Tutarı (Sistem)', 'Fark', 'Durum']);
    const ozetValIdx = aoa.length;
    aoa.push([
      input.oncekiDevir,
      input.gunGiris,
      input.gunCikis,
      input.sayimToplam,
      input.kasaTutar,
      input.fark,
      input.durumEtiket,
    ]);
    aoa.push([]);
    aoa.push(['GÜNÜN NAKİT HAREKETLERİ']);
    const movHeaderIdx = aoa.length;
    aoa.push(['Sıra', 'Saat', 'İşlem Türü', 'Açıklama', 'Giriş (+)', 'Çıkış (-)', 'Kaydeden']);
    for (const r of input.hareketRows) {
      aoa.push([r.sira, r.saat, r.islemTuru, r.aciklama, r.giris, r.cikis, r.kaydeden]);
    }
    if (!input.hareketRows.length) {
      aoa.push(['', '', 'Bu tarihte nakit hareketi yok.', '', null, null, '']);
    }
    const movTotalIdx = aoa.length;
    aoa.push(['', '', '', `TOPLAM (${input.hareketRows.length} nakit işlem)`, input.gunGiris, input.gunCikis, '']);

    const merges: XLSX.Range[] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 6 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
      { s: { r: 1, c: 2 }, e: { r: 1, c: 3 } },
      { s: { r: 1, c: 4 }, e: { r: 1, c: 5 } },
      { s: { r: ozetHeaderIdx - 1, c: 0 }, e: { r: ozetHeaderIdx - 1, c: 6 } },
      { s: { r: movHeaderIdx - 1, c: 0 }, e: { r: movHeaderIdx - 1, c: 6 } },
    ];
    const currencyCells: Array<{ r: number; c: number }> = [];
    for (let c = 0; c <= 5; c++) currencyCells.push({ r: ozetValIdx, c });
    for (let r = movHeaderIdx + 1; r <= movTotalIdx; r++) {
      currencyCells.push({ r, c: 4 }, { r, c: 5 });
    }

    // Kompakt Para Dökümü (sadece sıfır olmayanlar) nakit hareketlerinin hemen altında
    const nonZeroDokum = input.paraDokumRows.filter((d) => d.adet > 0 && d.tutar > 0);
    aoa.push([]);
    const dokumTitleIdx = aoa.length;
    aoa.push(['NAKİT PARA DÖKÜMÜ']);
    merges.push({ s: { r: dokumTitleIdx, c: 0 }, e: { r: dokumTitleIdx, c: 6 } });
    if (nonZeroDokum.length) {
      aoa.push(['Para Birimi', 'Adet', 'Tutar (TL)', '', 'Para Birimi', 'Adet', 'Tutar (TL)']);
      const half = Math.ceil(nonZeroDokum.length / 2);
      for (let i = 0; i < half; i++) {
        const left = nonZeroDokum[i];
        const right = nonZeroDokum[i + half];
        const rIdx = aoa.length;
        aoa.push([
          left ? left.etiket : '',
          left ? left.adet : null,
          left ? left.tutar : null,
          '',
          right ? right.etiket : '',
          right ? right.adet : null,
          right ? right.tutar : null,
        ]);
        if (left) currencyCells.push({ r: rIdx, c: 2 });
        if (right) currencyCells.push({ r: rIdx, c: 6 });
      }
    } else {
      aoa.push(['Girilen para dökümü yok.']);
    }
    const dokumOzetIdx = aoa.length;
    aoa.push(['SAYIM TOPLAMI', input.sayimToplam, 'KASA TUTARI', input.kasaTutar, 'FARK', input.fark, input.durumEtiket]);
    currencyCells.push(
      { r: dokumOzetIdx, c: 1 },
      { r: dokumOzetIdx, c: 3 },
      { r: dokumOzetIdx, c: 5 },
    );

    // O günün nakit dışı diğer işlemleri (Visa, Banka, Ödeme vb. grup grup) para dökümünün altında
    if (input.digerGruplar && input.digerGruplar.length) {
      aoa.push([]);
      const digerTitleIdx = aoa.length;
      aoa.push(['DİĞER İŞLEMLER (NAKİT DIŞI — GRUP BAZLI)']);
      merges.push({ s: { r: digerTitleIdx, c: 0 }, e: { r: digerTitleIdx, c: 6 } });
      for (const grp of input.digerGruplar) {
        const gHeadIdx = aoa.length;
        aoa.push([`${grp.baslik} (${grp.rows.length} işlem)`, '', '', '', '', grp.toplam, '']);
        merges.push({ s: { r: gHeadIdx, c: 0 }, e: { r: gHeadIdx, c: 4 } });
        currencyCells.push({ r: gHeadIdx, c: 5 });
        aoa.push(['Sıra', 'Saat', 'İşlem Türü', 'Banka / Açıklama', 'Yön', 'Tutar', 'Kaydeden']);
        for (const dr of grp.rows) {
          const rIdx = aoa.length;
          const desc = dr.banka && dr.banka !== '-'
            ? (dr.aciklama && dr.aciklama !== '-' ? `${dr.banka} · ${dr.aciklama}` : dr.banka)
            : (dr.aciklama || '-');
          aoa.push([dr.sira, dr.saat, dr.islemTuru, desc, dr.yon, dr.tutar, dr.kaydeden]);
          currencyCells.push({ r: rIdx, c: 5 });
        }
      }
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    for (const pos of currencyCells) {
      const ref = XLSX.utils.encode_cell(pos);
      if (ws[ref] && typeof ws[ref].v === 'number') ws[ref].z = '#,##0.00';
    }
    ws['!merges'] = merges;
    ws['!cols'] = [
      { wch: 16 },
      { wch: 13 },
      { wch: 20 },
      { wch: 30 },
      { wch: 14 },
      { wch: 14 },
      { wch: 16 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Kasa Kapanış');

    const safeName = (input.fileName || 'ErtuKasa_Kapanis.xlsx').replace(/[\\/:*?"<>|]/g, '_');
    XLSX.writeFile(wb, safeName.endsWith('.xlsx') ? safeName : `${safeName}.xlsx`);
    return true;
  },
};

window.ErtuCloud = bridge;
if (typeof window.__ertuCloudReady === 'function') {
  window.__ertuCloudReady();
}
