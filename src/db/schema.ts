import { relations } from 'drizzle-orm';
import {
  bigint,
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface KisiYetki {
  ayarlarYetki?: boolean;
  tumKasalarYetki?: boolean;
  islemKasaId?: string;
  islemKasaKilit?: boolean;
  cariYetki?: boolean;
  transferGondermeYetki?: boolean;
  kutuYetki?: KutuGorunurluk;
}

export interface CariListItem {
  ad: string;
  bakiye: number;
  not?: string;
  bazTs?: number | null;
  bazTarih?: string | null;
}

export interface KutuGorunurluk {
  s: boolean;
  m: boolean;
  k: boolean;
}

export interface YetkiAyar {
  yoneticiArama: boolean;
  yoneticiBakiye: boolean;
  yoneticiOps: Record<string, boolean>;
  sahaOps: Record<string, boolean>;
  silinenKasalar?: Record<string, string>;
  kisiYetki?: Record<string, KisiYetki>;
  cariListesi?: CariListItem[];
  cariGuncelleme?: string | null;
  cariBazTs?: number | null;
  cariBazTarih?: string | null;
  kutuGorunurluk?: KutuGorunurluk;
  sonKutuGorunurluk?: KutuGorunurluk;
  isCustomerOrg?: boolean;
  supportAccessExpiresAt?: number | null;
  supportAccessGrantedBy?: string | null;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const companies = pgTable('companies', {
  id: serial('id').primaryKey(),
  ownerUserId: integer('owner_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  companyCode: text('company_code'),
  name: text('name').notNull(),
  boxCount: integer('box_count').notNull().default(0),
  lastBoxCount: integer('last_box_count').notNull().default(3),
  requirePin: boolean('require_pin').notNull().default(false),
  activeStaffKey: text('active_staff_key').notNull().default('u_admin'),
  activeRegisterKey: text('active_register_key').notNull().default('ana'),
  permissionsConfig: jsonb('permissions_config').$type<YetkiAyar>().notNull(),
  licenseStatus: text('license_status').notNull().default('active'),
  expiresAt: timestamp('expires_at'),
  licenseNote: text('license_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const companyStaff = pgTable('company_staff', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  clientKey: text('client_key').notNull(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  pin: text('pin').notNull().default('0000'),
  pinHash: text('pin_hash'),
  searchEnabled: boolean('search_enabled').notNull().default(true),
  balanceEnabled: boolean('balance_enabled').notNull().default(true),
  customOps: jsonb('custom_ops').$type<Record<string, boolean>>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const registers = pgTable('registers', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  clientKey: text('client_key').notNull(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  active: boolean('active').notNull().default(true),
  authorizedStaffKeys: jsonb('authorized_staff_keys').$type<string[]>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const transactions = pgTable('transactions', {
  id: serial('id').primaryKey(),
  companyId: integer('company_id')
    .references(() => companies.id, { onDelete: 'cascade' })
    .notNull(),
  clientId: bigint('client_id', { mode: 'number' }).notNull(),
  registerKey: text('register_key').notNull(),
  txDate: text('tx_date').notNull(),
  category: text('category').notNull(),
  operationName: text('operation_name').notNull(),
  bank: text('bank'),
  targetBank: text('target_bank'),
  sourceRegisterKey: text('source_register_key'),
  targetRegisterKey: text('target_register_key'),
  pairClientId: bigint('pair_client_id', { mode: 'number' }),
  handoverId: bigint('handover_id', { mode: 'number' }),
  handedOver: boolean('handed_over').notNull().default(false),
  description: text('description').notNull().default('-'),
  amount: doublePrecision('amount').notNull(),
  photos: jsonb('photos').$type<string[]>().notNull(),
  boxes: jsonb('boxes').$type<{ s: boolean; m: boolean; k: boolean }>().notNull(),
  createdByKey: text('created_by_key').notNull(),
  createdByName: text('created_by_name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  companies: many(companies),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  owner: one(users, {
    fields: [companies.ownerUserId],
    references: [users.id],
  }),
  staff: many(companyStaff),
  registers: many(registers),
  transactions: many(transactions),
}));

export const companyStaffRelations = relations(companyStaff, ({ one }) => ({
  company: one(companies, {
    fields: [companyStaff.companyId],
    references: [companies.id],
  }),
}));

export const registersRelations = relations(registers, ({ one }) => ({
  company: one(companies, {
    fields: [registers.companyId],
    references: [companies.id],
  }),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  company: one(companies, {
    fields: [transactions.companyId],
    references: [companies.id],
  }),
}));
