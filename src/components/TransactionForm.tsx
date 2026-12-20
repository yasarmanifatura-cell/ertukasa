import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Paperclip, X } from 'lucide-react';
import {
  AppUser,
  CashRegister,
  CategoryKey,
  LedgerEntry,
  OperationDef,
} from '../types';
import {
  CATEGORIES,
  OPERATIONS,
  compressImageFile,
  formatAmountInputLive,
  formatMoney,
  numberToInputDisplay,
  parseAmountInput,
  todayIso,
  calculateRegisterSummary,
} from '../utils/ledger';
import { AutocompleteInput } from './AutocompleteInput';

interface TransactionFormProps {
  activeUser: AppUser;
  activeRegister: CashRegister;
  registers: CashRegister[];
  entries: LedgerEntry[];
  banks: string[];
  descriptionSuggestions: string[];
  editingEntry: LedgerEntry | null;
  onCancelEdit: () => void;
  onSubmitEntry: (payload: {
    date: string;
    op: OperationDef;
    bank: string;
    targetBank: string;
    sourceKasaId: string;
    targetKasaId: string;
    description: string;
    amount: number;
    receiptPhotos: string[];
  }) => void;
}

const CATEGORY_STYLES: Record<
  CategoryKey,
  { active: string; idle: string; panel: string; itemActive: string; itemIdle: string; submit: string }
> = {
  tahsilat: {
    active: 'bg-emerald-700 text-white border-emerald-800',
    idle: 'bg-emerald-50/70 text-emerald-800 border-emerald-200 hover:bg-emerald-100/70',
    panel: 'border-emerald-200 bg-emerald-50/40',
    itemActive: 'bg-emerald-700 text-white border-emerald-800',
    itemIdle: 'bg-white text-emerald-800 border-emerald-200 hover:bg-emerald-50',
    submit: 'bg-emerald-700 hover:bg-emerald-800 text-white',
  },
  odeme: {
    active: 'bg-rose-700 text-white border-rose-800',
    idle: 'bg-rose-50/70 text-rose-800 border-rose-200 hover:bg-rose-100/70',
    panel: 'border-rose-200 bg-rose-50/40',
    itemActive: 'bg-rose-700 text-white border-rose-800',
    itemIdle: 'bg-white text-rose-800 border-rose-200 hover:bg-rose-50',
    submit: 'bg-rose-700 hover:bg-rose-800 text-white',
  },
  gider: {
    active: 'bg-red-700 text-white border-red-800',
    idle: 'bg-red-50/70 text-red-800 border-red-200 hover:bg-red-100/70',
    panel: 'border-red-200 bg-red-50/40',
    itemActive: 'bg-red-700 text-white border-red-800',
    itemIdle: 'bg-white text-red-800 border-red-200 hover:bg-red-50',
    submit: 'bg-red-700 hover:bg-red-800 text-white',
  },
  banka: {
    active: 'bg-amber-600 text-white border-amber-700',
    idle: 'bg-amber-50/70 text-amber-800 border-amber-200 hover:bg-amber-100/70',
    panel: 'border-amber-200 bg-amber-50/40',
    itemActive: 'bg-amber-600 text-white border-amber-700',
    itemIdle: 'bg-white text-amber-800 border-amber-200 hover:bg-amber-50',
    submit: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
  bakiye: {
    active: 'bg-indigo-700 text-white border-indigo-800',
    idle: 'bg-indigo-50/70 text-indigo-800 border-indigo-200 hover:bg-indigo-100/70',
    panel: 'border-indigo-200 bg-indigo-50/40',
    itemActive: 'bg-indigo-700 text-white border-indigo-800',
    itemIdle: 'bg-white text-indigo-800 border-indigo-200 hover:bg-indigo-50',
    submit: 'bg-indigo-700 hover:bg-indigo-800 text-white',
  },
  kasa: {
    active: 'bg-teal-700 text-white border-teal-800',
    idle: 'bg-teal-50/70 text-teal-800 border-teal-200 hover:bg-teal-100/70',
    panel: 'border-teal-200 bg-teal-50/40',
    itemActive: 'bg-teal-700 text-white border-teal-800',
    itemIdle: 'bg-white text-teal-800 border-teal-200 hover:bg-teal-50',
    submit: 'bg-teal-700 hover:bg-teal-800 text-white',
  },
};

export const TransactionForm: React.FC<TransactionFormProps> = ({
  activeUser,
  activeRegister,
  registers,
  entries,
  banks,
  descriptionSuggestions,
  editingEntry,
  onCancelEdit,
  onSubmitEntry,
}) => {
  const isManager = activeUser.role === 'yonetici';
  const activeRegisters = useMemo(
    () => registers.filter((r) => r.active),
    [registers]
  );

  const availableOps = useMemo(() => {
    return OPERATIONS.filter((op) => {
      if (op.managerOnly && (!isManager || activeRegisters.length < 2)) {
        return false;
      }
      if (!isManager && !op.sahaAllowed) {
        return false;
      }
      return true;
    });
  }, [isManager, activeRegisters.length]);

  const availableCategories = useMemo(() => {
    return CATEGORIES.filter((cat) =>
      availableOps.some((op) => op.category === cat.key)
    );
  }, [availableOps]);

  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('tahsilat');
  const [selectedOpId, setSelectedOpId] = useState<string>('nakit-tahsilat');

  const [date, setDate] = useState<string>(todayIso());
  const [bank, setBank] = useState<string>('');
  const [targetBank, setTargetBank] = useState<string>('');
  const [sourceKasaId, setSourceKasaId] = useState<string>(activeRegister.id);
  const [targetKasaId, setTargetKasaId] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [amountStr, setAmountStr] = useState<string>('');
  const [receiptPhotos, setReceiptPhotos] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const amountInputRef = useRef<HTMLInputElement>(null);

  const selectedOp = useMemo(() => {
    return (
      availableOps.find((op) => op.id === selectedOpId) ||
      availableOps.find((op) => op.category === selectedCategory) ||
      availableOps[0]
    );
  }, [availableOps, selectedOpId, selectedCategory]);

  const categoryOps = useMemo(() => {
    return availableOps.filter((op) => op.category === selectedCategory);
  }, [availableOps, selectedCategory]);

  // Populate when editing an entry
  useEffect(() => {
    if (!editingEntry) return;
    if (
      editingEntry.name === 'Kasa Transferi (Giden)' ||
      editingEntry.name === 'Kasa Transferi (Gelen)'
    ) {
      setSelectedCategory('kasa');
      setSelectedOpId('kasa-transferi');
      if (editingEntry.name === 'Kasa Transferi (Giden)') {
        setSourceKasaId(editingEntry.kasaId);
        setTargetKasaId(editingEntry.targetKasaId || '');
      } else {
        setSourceKasaId(editingEntry.sourceKasaId || '');
        setTargetKasaId(editingEntry.kasaId);
      }
    } else {
      const foundOp = OPERATIONS.find((o) => o.name === editingEntry.name);
      if (foundOp) {
        setSelectedCategory(foundOp.category);
        setSelectedOpId(foundOp.id);
      }
    }
    setDate(editingEntry.date);
    setBank(editingEntry.bank || '');
    setTargetBank(editingEntry.targetBank || '');
    setDescription(editingEntry.description === '-' ? '' : editingEntry.description);
    setAmountStr(numberToInputDisplay(editingEntry.amount));
    setReceiptPhotos(editingEntry.receiptPhotos ? [...editingEntry.receiptPhotos] : []);
    setErrorMsg('');
  }, [editingEntry]);

  // Keep sourceKasaId synced when switching active register (unless editing)
  useEffect(() => {
    if (!editingEntry) {
      setSourceKasaId(activeRegister.id);
      const other = activeRegisters.find((r) => r.id !== activeRegister.id);
      setTargetKasaId(other ? other.id : '');
    }
  }, [activeRegister.id, activeRegisters, editingEntry]);

  const handleCategoryClick = (catKey: CategoryKey) => {
    setSelectedCategory(catKey);
    const firstOp = availableOps.find((o) => o.category === catKey);
    if (firstOp) {
      setSelectedOpId(firstOp.id);
    }
    setErrorMsg('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const compressed: string[] = [];
    for (const f of files) {
      try {
        compressed.push(await compressImageFile(f));
      } catch {
        // ignore invalid image
      }
    }
    setReceiptPhotos((prev) => [...prev, ...compressed].slice(0, 4));
    e.target.value = '';
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg('');
    if (!selectedOp) return;

    if (!date) {
      setErrorMsg('Lütfen tarih seçin.');
      return;
    }

    if ((selectedOp.bankMode === 'single' || selectedOp.bankMode === 'dual') && !bank) {
      setErrorMsg('Lütfen banka seçin.');
      return;
    }
    if (selectedOp.bankMode === 'dual' && !targetBank) {
      setErrorMsg('Lütfen hedef bankayı seçin.');
      return;
    }
    if (selectedOp.bankMode === 'dual' && bank === targetBank) {
      setErrorMsg('Çıkan ve hedef banka aynı olamaz.');
      return;
    }
    if (selectedOp.bankMode === 'kasa') {
      if (!sourceKasaId || !targetKasaId) {
        setErrorMsg('Lütfen çıkan ve giren kasayı seçin.');
        return;
      }
      if (sourceKasaId === targetKasaId) {
        setErrorMsg('Çıkan kasa ile giren kasa aynı olamaz.');
        return;
      }
    }

    const amount = parseAmountInput(amountStr);
    if (isNaN(amount) || amount <= 0) {
      setErrorMsg('Lütfen geçerli bir tutar girin.');
      amountInputRef.current?.focus();
      return;
    }

    onSubmitEntry({
      date,
      op: selectedOp,
      bank:
        selectedOp.bankMode === 'single' ||
        selectedOp.bankMode === 'dual' ||
        selectedOp.bankMode === 'optional'
          ? bank
          : '',
      targetBank: selectedOp.bankMode === 'dual' ? targetBank : '',
      sourceKasaId,
      targetKasaId,
      description: description.trim(),
      amount,
      receiptPhotos,
    });

    if (!editingEntry) {
      setDescription('');
      setAmountStr('');
      setReceiptPhotos([]);
    }
  };

  const theme = CATEGORY_STYLES[selectedOp?.category || 'tahsilat'];

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl border p-4 transition-colors ${
        editingEntry
          ? 'border-amber-400 bg-amber-50/40'
          : 'border-slate-200 bg-white'
      }`}
    >
      {editingEntry && (
        <div className="mb-3 flex items-center justify-between rounded-lg bg-amber-100/80 px-3 py-2 text-xs font-semibold text-amber-900">
          <span>Düzenleme Modu: #{editingEntry.id} ({editingEntry.name})</span>
          <button
            type="button"
            onClick={() => {
              onCancelEdit();
              setDescription('');
              setAmountStr('');
              setReceiptPhotos([]);
            }}
            className="rounded border border-amber-400 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-amber-50"
          >
            İptal
          </button>
        </div>
      )}

      {/* 1. İşlem Türünü Seçin: Üst Yatay Kategori Sekmeleri */}
      <div className="text-xs font-semibold text-slate-500 mb-2">
        1. İşlem Türünü Seçin
      </div>
      <div className="flex flex-wrap gap-1.5 mb-2.5">
        {availableCategories.map((cat) => {
          const catStyle = CATEGORY_STYLES[cat.key];
          const isActive = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => handleCategoryClick(cat.key)}
              className={`rounded-lg border px-3.5 py-2 text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                isActive ? catStyle.active : catStyle.idle
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Alt Satırda Yatay Olarak Açılan Kalem Butonları (Resim 1-5) */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2 mb-3">
        {categoryOps.map((op) => {
          const isOpActive = selectedOp?.id === op.id;
          return (
            <button
              key={op.id}
              type="button"
              onClick={() => {
                setSelectedOpId(op.id);
                setErrorMsg('');
              }}
              className={`flex-1 min-w-[115px] sm:flex-none sm:min-w-[135px] rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                isOpActive ? theme.itemActive : theme.itemIdle
              }`}
            >
              {op.label}
            </button>
          );
        })}
      </div>

      {/* 2. Tarih, Banka/Kasa, Açıklama ve Tutar Satırı */}
      <div className={`rounded-lg border p-3 ${theme.panel}`}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-600">
            2. Tarih, Hesap, Açıklama ve Tutar
          </span>
          <span className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${theme.active}`}>
            {selectedOp?.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-10 w-36 rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-mono-num text-slate-800 focus:border-slate-900 focus:outline-none"
          />

          {/* Tek/Opsiyonel/Çift Banka */}
          {selectedOp?.bankMode !== 'kasa' && (
            <select
              value={bank}
              disabled={selectedOp?.bankMode === 'none'}
              onChange={(e) => setBank(e.target.value)}
              className={`h-10 w-44 rounded-lg border px-2.5 text-sm focus:border-slate-900 focus:outline-none ${
                selectedOp?.bankMode === 'none'
                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'border-slate-300 bg-white text-slate-800 font-medium'
              }`}
            >
              <option value="">
                {selectedOp?.bankMode === 'none'
                  ? '-- Kasa (Nakit) --'
                  : selectedOp?.bankMode === 'optional'
                  ? '-- Portföy / Elden --'
                  : selectedOp?.bankMode === 'dual'
                  ? '-- Çıkan Banka --'
                  : '-- Banka Seçiniz --'}
              </option>
              {banks.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          )}

          {selectedOp?.bankMode === 'dual' && (
            <select
              value={targetBank}
              onChange={(e) => setTargetBank(e.target.value)}
              className="h-10 w-44 rounded-lg border border-amber-400 bg-white px-2.5 text-sm font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="">-- Hedef Banka --</option>
              {banks.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          )}

          {/* Kasa Transferi Seçimi */}
          {selectedOp?.bankMode === 'kasa' && (
            <>
              <select
                value={sourceKasaId}
                onChange={(e) => {
                  const next = e.target.value;
                  setSourceKasaId(next);
                  if (targetKasaId === next) {
                    const alt = activeRegisters.find((r) => r.id !== next);
                    setTargetKasaId(alt ? alt.id : '');
                  }
                }}
                className="h-10 w-48 rounded-lg border border-teal-500 bg-white px-2.5 text-sm font-medium text-slate-800"
              >
                <option value="">-- Çıkan Kasa --</option>
                {activeRegisters.map((r) => {
                  const sum = calculateRegisterSummary(r, entries);
                  return (
                    <option key={r.id} value={r.id}>
                      Çıkan: {r.name} ({formatMoney(sum.netCash)})
                    </option>
                  );
                })}
              </select>
              <select
                value={targetKasaId}
                onChange={(e) => setTargetKasaId(e.target.value)}
                className="h-10 w-48 rounded-lg border border-teal-500 bg-white px-2.5 text-sm font-medium text-slate-800"
              >
                <option value="">-- Giren Kasa --</option>
                {activeRegisters
                  .filter((r) => r.id !== sourceKasaId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      Giren: {r.name}
                    </option>
                  ))}
              </select>
            </>
          )}

          <AutocompleteInput
            value={description}
            onChange={setDescription}
            suggestions={descriptionSuggestions}
            placeholder="Açıklama (Müşteri adı, masraf detayı, fatura no...)"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                amountInputRef.current?.focus();
              }
            }}
          />

          <input
            ref={amountInputRef}
            type="text"
            inputMode="decimal"
            value={amountStr}
            onChange={(e) => setAmountStr(formatAmountInputLive(e.target.value))}
            placeholder="Tutar (₺)"
            className="h-10 w-36 rounded-lg border border-slate-300 bg-white px-3 text-right font-mono-num text-sm font-bold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />

          {/* Kompakt Dekont Fotoğrafı */}
          <div className="inline-flex h-10 items-center gap-1 rounded-lg border border-slate-300 bg-white px-2">
            <label
              className="cursor-pointer p-1 text-slate-600 hover:text-slate-900"
              title="Kamera ile Dekont Çek"
            >
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </label>
            <label
              className="cursor-pointer inline-flex items-center gap-1 px-1 text-xs font-medium text-slate-700 hover:text-slate-900"
              title="Dosyadan Dekont Ekle"
            >
              <Paperclip className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dekont</span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoUpload}
              />
            </label>
            {receiptPhotos.length > 0 && (
              <div className="flex items-center gap-1 pl-1 border-l border-slate-200">
                {receiptPhotos.map((src, i) => (
                  <div key={i} className="relative">
                    <img
                      src={src}
                      alt={`Dekont ${i + 1}`}
                      className="h-6 w-6 rounded object-cover border border-slate-300"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setReceiptPhotos((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute -right-1 -top-1 rounded-full bg-rose-600 p-0.5 text-white"
                      title="Kaldır"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className={`h-10 rounded-lg px-5 text-sm font-bold transition-colors whitespace-nowrap ${theme.submit}`}
          >
            {editingEntry ? 'GÜNCELLE' : 'KAYDET'}
          </button>
        </div>

        {errorMsg && (
          <div className="mt-2 text-xs font-semibold text-rose-700">{errorMsg}</div>
        )}
      </div>
    </form>
  );
};
