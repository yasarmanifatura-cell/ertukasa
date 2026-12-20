import {
  AppStateData,
  CashRegister,
  CategoryKey,
  LedgerEntry,
  OperationDef,
} from '../types';

export const STORAGE_KEY = 'kasadefteri_state_v1';

export const DEFAULT_BANKS = [
  'Ziraat Bankası',
  'Garanti BBVA',
  'İş Bankası',
  'Yapı Kredi',
  'Akbank',
  'Halkbank',
  'VakıfBank',
  'QNB Finansbank',
  'DenizBank',
  'Diğer Banka',
];

export const CATEGORIES: {
  key: CategoryKey;
  label: string;
  managerOnly?: boolean;
}[] = [
  { key: 'tahsilat', label: 'TAHSİLAT' },
  { key: 'odeme', label: 'ÖDEME' },
  { key: 'gider', label: 'GİDER / MASRAF' },
  { key: 'banka', label: 'BANKA İŞLEMLERİ' },
  { key: 'bakiye', label: 'BAKİYE İŞLEMLERİ' },
  { key: 'kasa', label: 'KASA TRANSFERİ (YÖNETİCİ)', managerOnly: true },
];

export const OPERATIONS: OperationDef[] = [
  // 1. TAHSİLAT
  { id: 'nakit-tahsilat', category: 'tahsilat', label: '+ NAKİT', name: 'Nakit Tahsilat', effect: 'gelir', bankMode: 'none', sahaAllowed: true },
  { id: 'visa-tahsilat', category: 'tahsilat', label: '+ VİSA', name: 'Visa Tahsilat', effect: 'gelir', bankMode: 'single', sahaAllowed: true },
  { id: 'cek-tahsilat', category: 'tahsilat', label: '+ ÇEK', name: 'Çek Tahsilat', effect: 'gelir', bankMode: 'optional', sahaAllowed: true },
  { id: 'senet-tahsilat', category: 'tahsilat', label: '+ SENET', name: 'Senet Tahsilat', effect: 'gelir', bankMode: 'none', sahaAllowed: true },
  { id: 'bankaya-gelen', category: 'tahsilat', label: '+ BANKAYA GELEN', name: 'Bankaya Gelen', effect: 'gelir', bankMode: 'single', sahaAllowed: false },
  { id: 'mail-order-tahsilat', category: 'tahsilat', label: '+ MAİL ORDER', name: 'Mail Order Tahsilat', effect: 'gelir', bankMode: 'single', sahaAllowed: false },

  // 2. ÖDEME
  { id: 'nakit-odeme', category: 'odeme', label: '- NAKİT', name: 'Nakit Ödeme', effect: 'gider', bankMode: 'none', sahaAllowed: false },
  { id: 'visa-odeme', category: 'odeme', label: '- VİSA', name: 'Visa Ödeme', effect: 'gider', bankMode: 'single', sahaAllowed: false },
  { id: 'havale-odeme', category: 'odeme', label: '- HAVALE', name: 'Havale Ödeme', effect: 'gider', bankMode: 'single', sahaAllowed: false },
  { id: 'mail-order-odeme', category: 'odeme', label: '- MAİL ORDER', name: 'Mail Order Ödeme', effect: 'gider', bankMode: 'single', sahaAllowed: false },
  { id: 'cek-senet-odeme', category: 'odeme', label: '- ÇEK SENET', name: 'Çek Senet Ödeme', effect: 'gider', bankMode: 'single', sahaAllowed: false },

  // 3. GİDER / MASRAF
  { id: 'nakit-gider', category: 'gider', label: '- NAKİT GİDER', name: 'Nakit Gider', effect: 'gider', bankMode: 'none', sahaAllowed: true },
  { id: 'visa-gider', category: 'gider', label: '- VİSA GİDER', name: 'Visa Gider', effect: 'gider', bankMode: 'single', sahaAllowed: true },
  { id: 'banka-gider', category: 'gider', label: '- BANKA GİDER', name: 'Banka Gider', effect: 'gider', bankMode: 'single', sahaAllowed: false },
  { id: 'banka-kesintiler', category: 'gider', label: '- BANKA KESİNTİLER', name: 'Banka Kesintiler', effect: 'gider', bankMode: 'single', sahaAllowed: false },

  // 4. BANKA İŞLEMLERİ
  { id: 'bankaya-yatan', category: 'banka', label: 'BANKAYA YATAN', name: 'Bankaya Yatan', effect: 'transfer', bankMode: 'single', sahaAllowed: false },
  { id: 'bankadan-cekilen', category: 'banka', label: 'BANKADAN ÇEKİLEN', name: 'Bankadan Çekilen', effect: 'transfer', bankMode: 'single', sahaAllowed: false },
  { id: 'banka-transfer', category: 'banka', label: 'BANKA TRANSFER', name: 'Banka Transfer', effect: 'transfer', bankMode: 'dual', sahaAllowed: false },
  { id: 'cek-senet-odemesi', category: 'banka', label: 'ÇEK SENET ÖDEMESİ', name: 'Çek Senet Ödemesi', effect: 'transfer', bankMode: 'single', sahaAllowed: false },

  // 5. BAKİYE İŞLEMLERİ (Kasayı etkilemez, cari bakiye takibi içindir)
  { id: 'satin-alma', category: 'bakiye', label: '+ SATIN ALMA', name: 'Satın Alma', effect: 'bakiye', bankMode: 'none', sahaAllowed: false },
  { id: 'satis', category: 'bakiye', label: '- SATIŞ', name: 'Satış', effect: 'bakiye', bankMode: 'none', sahaAllowed: false },
  { id: 'devir', category: 'bakiye', label: '+ DEVİR', name: 'Devir', effect: 'bakiye', bankMode: 'none', sahaAllowed: false },
  { id: 'borc-ekle', category: 'bakiye', label: '- BORÇ EKLE', name: 'Borç Ekle', effect: 'bakiye', bankMode: 'none', sahaAllowed: false },
  { id: 'alacak-ekle', category: 'bakiye', label: '+ ALACAK EKLE', name: 'Alacak Ekle', effect: 'bakiye', bankMode: 'none', sahaAllowed: false },

  // 6. KASA TRANSFERİ
  { id: 'kasa-transferi', category: 'kasa', label: 'KASA TRANSFERİ', name: 'Kasa Transferi', effect: 'transfer', bankMode: 'kasa', sahaAllowed: false, managerOnly: true },
];

export function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatDateTr(iso: string): string {
  if (!iso || !iso.includes('-')) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export function formatMoney(val: number): string {
  return (
    Number(val || 0).toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' ₺'
  );
}

export function parseAmountInput(raw: string): number {
  if (!raw) return NaN;
  const cleaned = raw.trim().replace(/,/g, '');
  return parseFloat(cleaned);
}

export function formatAmountInputLive(raw: string): string {
  let clean = raw.replace(/,/g, '.').replace(/[^0-9.]/g, '');
  const parts = clean.split('.');
  if (parts.length > 2) {
    clean = parts[0] + '.' + parts.slice(1).join('');
  }
  const [intPart, decPart] = clean.split('.');
  const formattedInt = (intPart || '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (decPart !== undefined) {
    return `${formattedInt || '0'}.${decPart.slice(0, 2)}`;
  }
  return formattedInt;
}

export function numberToInputDisplay(num: number): string {
  if (isNaN(num)) return '';
  const [intPart, decPart] = String(num).split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function getEntryCashImpact(entry: LedgerEntry): number {
  if (entry.effect === 'bakiye') return 0;
  const t = Number(entry.amount) || 0;
  if (
    entry.name === 'Nakit Tahsilat' ||
    entry.name === 'Bankadan Çekilen' ||
    entry.name === 'Kasa Transferi (Gelen)'
  ) {
    return t;
  }
  if (
    entry.name === 'Nakit Ödeme' ||
    entry.name === 'Nakit Gider' ||
    entry.name === 'Bankaya Yatan' ||
    entry.name === 'Kasa Transferi (Giden)'
  ) {
    return -t;
  }
  return 0;
}

export interface RegisterSummary {
  opening: number;
  cashIn: number;
  cashOut: number;
  netCash: number;
  visaIn: number;
  visaOut: number;
  visaNet: number;
  bankIn: number;
  bankOut: number;
  bankNet: number;
  checkNoteTotal: number;
  totalExpenses: number;
  entryCount: number;
}

export function calculateRegisterSummary(
  register: CashRegister | undefined,
  entries: LedgerEntry[]
): RegisterSummary {
  const opening = register ? Number(register.openingBalance) || 0 : 0;
  let cashIn = 0;
  let cashOut = 0;
  let visaIn = 0;
  let visaOut = 0;
  let bankIn = 0;
  let bankOut = 0;
  let checkNoteTotal = 0;
  let totalExpenses = 0;

  const regEntries = register
    ? entries.filter((e) => e.kasaId === register.id)
    : [];

  for (const e of regEntries) {
    const t = Number(e.amount) || 0;
    const impact = getEntryCashImpact(e);
    if (impact > 0) cashIn += impact;
    else if (impact < 0) cashOut += Math.abs(impact);

    if (e.name === 'Visa Tahsilat' || e.name === 'Mail Order Tahsilat') {
      visaIn += t;
    } else if (
      e.name === 'Visa Ödeme' ||
      e.name === 'Mail Order Ödeme' ||
      e.name === 'Visa Gider'
    ) {
      visaOut += t;
    }

    if (
      e.name === 'Bankaya Gelen' ||
      e.name === 'Bankaya Yatan' ||
      e.name === 'Çek Tahsilat'
    ) {
      bankIn += t;
    } else if (
      e.name === 'Havale Ödeme' ||
      e.name === 'Çek Senet Ödeme' ||
      e.name === 'Çek Senet Ödemesi' ||
      e.name === 'Bankadan Çekilen' ||
      e.name === 'Banka Gider' ||
      e.name === 'Banka Kesintiler'
    ) {
      bankOut += t;
    }

    if (e.name === 'Çek Tahsilat' || e.name === 'Senet Tahsilat') {
      checkNoteTotal += t;
    }

    if (e.category === 'gider') {
      totalExpenses += t;
    }
  }

  return {
    opening,
    cashIn,
    cashOut,
    netCash: opening + cashIn - cashOut,
    visaIn,
    visaOut,
    visaNet: visaIn - visaOut,
    bankIn,
    bankOut,
    bankNet: bankIn - bankOut,
    checkNoteTotal,
    totalExpenses,
    entryCount: regEntries.length,
  };
}

// Kasa görünümünde işaret: + gelir, - gider/satış/borç, ⇄ transfer
export function getLedgerDisplaySign(entry: LedgerEntry): '+' | '-' | '⇄' {
  if (entry.effect === 'gelir') return '+';
  if (entry.effect === 'gider') return '-';
  if (entry.effect === 'transfer') return '⇄';
  if (
    entry.name === 'Satın Alma' ||
    entry.name === 'Devir' ||
    entry.name === 'Alacak Ekle'
  ) {
    return '+';
  }
  return '-';
}

// Bakiye (Cari Defter) görünümünde ters işaret:
// Satış / Borç Ekle / Ödeme -> + (Müşteri borcu artar)
// Tahsilat / Alacak Ekle / Satın Alma / Devir -> - (Müşteri ödemesi düşülür)
export function getBalanceInvertedSign(entry: LedgerEntry): '+' | '-' | '⇄' {
  const normal = getLedgerDisplaySign(entry);
  if (normal === '+') return '-';
  if (normal === '-') return '+';
  return '⇄';
}

export function createDefaultState(): AppStateData {
  return {
    settings: {
      businessName: 'Yaşar Manifatura',
      requirePinOnSwitch: false,
      showCheckboxes: false,
      banks: [...DEFAULT_BANKS],
    },
    users: [
      { id: 'u_admin', name: 'Yönetici', role: 'yonetici', pin: '1234' },
      { id: 'u_saha1', name: 'Ahmet (Saha)', role: 'saha', pin: '0000' },
    ],
    activeUserId: 'u_admin',
    registers: [
      {
        id: 'ana',
        name: 'Ana Kasa',
        type: 'ana',
        active: true,
        assignedUserIds: ['u_admin'],
        openingBalance: 0,
      },
      {
        id: 'saha_1',
        name: 'Kasa 1 (Ahmet)',
        type: 'saha',
        active: true,
        assignedUserIds: ['u_admin', 'u_saha1'],
        openingBalance: 0,
      },
    ],
    activeKasaId: 'ana',
    entries: [],
    archives: [],
  };
}

export function loadAppState(): AppStateData {
  const def = createDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<AppStateData>;
    return {
      settings: { ...def.settings, ...(parsed.settings || {}) },
      users: Array.isArray(parsed.users) && parsed.users.length > 0 ? parsed.users : def.users,
      activeUserId: parsed.activeUserId || def.activeUserId,
      registers:
        Array.isArray(parsed.registers) && parsed.registers.length > 0
          ? parsed.registers
          : def.registers,
      activeKasaId: parsed.activeKasaId || def.activeKasaId,
      entries: Array.isArray(parsed.entries) ? parsed.entries : [],
      archives: Array.isArray(parsed.archives) ? parsed.archives : [],
    };
  } catch {
    return def;
  }
}

export function saveAppState(state: AppStateData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function compressImageFile(file: File, maxWidth = 1000, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas oluşturulamadı'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(ev.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function isTransferEntry(entry: LedgerEntry): boolean {
  return (
    entry.name === 'Kasa Transferi (Giden)' ||
    entry.name === 'Kasa Transferi (Gelen)'
  );
}
