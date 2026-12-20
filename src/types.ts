export type CategoryKey =
  | 'tahsilat'
  | 'odeme'
  | 'gider'
  | 'banka'
  | 'bakiye'
  | 'kasa';

export type EffectType = 'gelir' | 'gider' | 'transfer' | 'bakiye';

export type BankMode = 'none' | 'single' | 'optional' | 'dual' | 'kasa';

export interface OperationDef {
  id: string;
  category: CategoryKey;
  label: string;
  name: string;
  effect: EffectType;
  bankMode: BankMode;
  sahaAllowed: boolean;
  managerOnly?: boolean;
}

export interface CashRegister {
  id: string;
  name: string;
  type: 'ana' | 'saha';
  active: boolean;
  assignedUserIds: string[];
  openingBalance: number;
}

export interface AppUser {
  id: string;
  name: string;
  role: 'yonetici' | 'saha';
  pin: string;
}

export interface LedgerEntry {
  id: number;
  kasaId: string;
  date: string; // YYYY-MM-DD
  category: CategoryKey;
  effect: EffectType;
  name: string; // e.g. 'Nakit Tahsilat', 'Satış'
  bank?: string | null;
  targetBank?: string | null;
  sourceKasaId?: string | null;
  targetKasaId?: string | null;
  transferPairId?: number | null;
  deliveryArchiveId?: number | null;
  description: string;
  amount: number;
  receiptPhotos?: string[];
  checks: {
    black: boolean;
    blue: boolean;
    red: boolean;
  };
  createdById: string;
  createdByName: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ArchivePeriod {
  archiveId: number;
  kasaId: string;
  kasaName: string;
  date: string;
  closedAt: string;
  openingBalance: number;
  closingCash: number;
  deliveredCash?: number;
  deliveredByName?: string;
  entries: LedgerEntry[];
}

export interface AppSettings {
  businessName: string;
  requirePinOnSwitch: boolean;
  showCheckboxes: boolean;
  banks: string[];
}

export type MainTab = 'islem' | 'arama' | 'bakiye' | 'arsiv' | 'ayarlar';

export interface AppStateData {
  settings: AppSettings;
  users: AppUser[];
  activeUserId: string;
  registers: CashRegister[];
  activeKasaId: string;
  entries: LedgerEntry[];
  archives: ArchivePeriod[];
}
