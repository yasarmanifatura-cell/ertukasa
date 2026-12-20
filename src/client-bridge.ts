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
}

export interface CloudUser {
  uid: string;
  email: string;
  displayName: string | null;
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
};

window.ErtuCloud = bridge;
if (typeof window.__ertuCloudReady === 'function') {
  window.__ertuCloudReady();
}
