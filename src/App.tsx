import { supabase } from './lib/supabase'
import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, UserCheck, X } from 'lucide-react';
import { ArchiveView } from './components/ArchiveView';
import { CashRegisterBar } from './components/CashRegisterBar';
import { DeliveryModal, PinModal, ReceiptModal } from './components/Modals';
import { SearchAndBalanceView } from './components/SearchAndBalanceView';
import { SettingsView } from './components/SettingsView';
import { TransactionForm } from './components/TransactionForm';
import { TransactionsTable } from './components/TransactionsTable';
import {
  AppSettings,
  AppStateData,
  AppUser,
  ArchivePeriod,
  CashRegister,
  LedgerEntry,
  MainTab,
  OperationDef,
} from './types';
import {
  calculateRegisterSummary,
  formatDateTr,
  formatMoney,
  getEntryCashImpact,
  isTransferEntry,
  loadAppState,
  saveAppState,
  todayIso,
} from './utils/ledger';

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export default function App() {
  const [state, setState] = useState<AppStateData>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<MainTab>('islem');
  const [editingEntry, setEditingEntry] = useState<LedgerEntry | null>(null);
  const [onlyUnchecked, setOnlyUnchecked] = useState(false);

  const [deliveryKasaId, setDeliveryKasaId] = useState<string | null>(null);
  const [receiptEntry, setReceiptEntry] = useState<LedgerEntry | null>(null);
  const [pendingSwitchUser, setPendingSwitchUser] = useState<AppUser | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const activeUser = useMemo(() => {
    return (
      state.users.find((u) => u.id === state.activeUserId) || state.users[0]
    );
  }, [state.users, state.activeUserId]);

  const isManager = activeUser.role === 'yonetici';

  const accessibleRegisters = useMemo(() => {
    return state.registers.filter((r) => {
      if (!r.active) return false;
      if (isManager) return true;
      return r.assignedUserIds.includes(activeUser.id);
    });
  }, [state.registers, isManager, activeUser.id]);

  const activeRegister = useMemo(() => {
    return (
      accessibleRegisters.find((r) => r.id === state.activeKasaId) ||
      accessibleRegisters[0] ||
      state.registers[0]
    );
  }, [accessibleRegisters, state.activeKasaId, state.registers]);

  // Unique description/customer suggestions across active + archived entries (for 2-char autocomplete)
  const descriptionSuggestions = useMemo(() => {
    const freq = new Map<string, number>();
    const add = (text?: string) => {
      const clean = (text || '').trim();
      if (!clean || clean === '-') return;
      freq.set(clean, (freq.get(clean) || 0) + 1);
    };
    state.entries.forEach((e) => add(e.description));
    state.archives.forEach((a) => a.entries.forEach((e) => add(e.description)));
    return Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'))
      .map(([text]) => text);
  }, [state.entries, state.archives]);

  // Extended suggestions for Arama & Bakiye (includes bank & user names too)
  const searchSuggestions = useMemo(() => {
    const set = new Set<string>(descriptionSuggestions);
    state.entries.forEach((e) => {
      if (e.bank) set.add(e.bank);
      if (e.createdByName) set.add(e.createdByName);
    });
    state.archives.forEach((a) =>
      a.entries.forEach((e) => {
        if (e.bank) set.add(e.bank);
        if (e.createdByName) set.add(e.createdByName);
      })
    );
    return Array.from(set);
  }, [descriptionSuggestions, state.entries, state.archives]);

  // Entries shown on the main İşlem Yap table for the active register
  const activeRegisterEntries = useMemo(() => {
    if (!activeRegister) return [];
    return state.entries.filter((e) => {
      if (e.kasaId !== activeRegister.id) return false;
      if (!isManager && e.createdById !== activeUser.id) return false;
      if (state.settings.showCheckboxes && onlyUnchecked && e.checks?.black) {
        return false;
      }
      return true;
    });
  }, [
    state.entries,
    activeRegister,
    isManager,
    activeUser.id,
    state.settings.showCheckboxes,
    onlyUnchecked,
  ]);

  const canModifyEntry = (entry: LedgerEntry) => {
    if (isManager) return true;
    const reg = state.registers.find((r) => r.id === entry.kasaId);
    if (!reg || reg.type !== 'saha') return false;
    return entry.createdById === activeUser.id && !isTransferEntry(entry);
  };

  /* ==================== ADD / UPDATE TRANSACTION ==================== */
  const handleSaveTransaction = (payload: {
    date: string;
    op: OperationDef;
    bank: string;
    targetBank: string;
    sourceKasaId: string;
    targetKasaId: string;
    description: string;
    amount: number;
    receiptPhotos: string[];
  }) => {
    const nowStr = new Date().toLocaleString('tr-TR');
    const getRegName = (id: string) =>
      state.registers.find((r) => r.id === id)?.name || 'Kasa';

    const desc =
      payload.description ||
      (payload.op.bankMode === 'kasa'
        ? `Kasa transferi: ${getRegName(payload.sourceKasaId)} → ${getRegName(payload.targetKasaId)}`
        : payload.op.name);

    // Kasa Transferi (Creates or updates paired entries)
    if (payload.op.bankMode === 'kasa') {
      if (editingEntry) {
        setState((prev) => {
          const pairId = editingEntry.transferPairId;
          const updatePair = (list: LedgerEntry[]) =>
            list.map((item) => {
              if (item.id === editingEntry.id || (pairId && item.id === pairId)) {
                const isOut = item.name === 'Kasa Transferi (Giden)';
                return {
                  ...item,
                  date: payload.date,
                  kasaId: isOut ? payload.sourceKasaId : payload.targetKasaId,
                  sourceKasaId: isOut ? null : payload.sourceKasaId,
                  targetKasaId: isOut ? payload.targetKasaId : null,
                  description: desc,
                  amount: payload.amount,
                  receiptPhotos: payload.receiptPhotos,
                  updatedAt: nowStr,
                };
              }
              return item;
            });

          return {
            ...prev,
            entries: updatePair(prev.entries),
            archives: prev.archives.map((arc) => ({
              ...arc,
              entries: updatePair(arc.entries),
            })),
          };
        });
        setEditingEntry(null);
        showToast('Kasa transferi güncellendi.');
        return;
      }

      const outId = Date.now();
      const inId = outId + 1;
      const base: Omit<LedgerEntry, 'id' | 'kasaId' | 'name'> = {
        date: payload.date,
        category: 'kasa',
        effect: 'transfer',
        description: desc,
        amount: payload.amount,
        receiptPhotos: payload.receiptPhotos,
        checks: { black: false, blue: false, red: false },
        createdById: activeUser.id,
        createdByName: activeUser.name,
        createdAt: nowStr,
      };

      const outEntry: LedgerEntry = {
        ...base,
        id: outId,
        kasaId: payload.sourceKasaId,
        name: 'Kasa Transferi (Giden)',
        targetKasaId: payload.targetKasaId,
        transferPairId: inId,
      };

      const inEntry: LedgerEntry = {
        ...base,
        id: inId,
        kasaId: payload.targetKasaId,
        name: 'Kasa Transferi (Gelen)',
        sourceKasaId: payload.sourceKasaId,
        transferPairId: outId,
      };

      setState((prev) => ({
        ...prev,
        entries: [outEntry, inEntry, ...prev.entries],
      }));
      showToast(
        `Transfer kaydedildi: ${getRegName(payload.sourceKasaId)} → ${getRegName(payload.targetKasaId)}`
      );
      return;
    }

    // Normal transaction edit
    if (editingEntry) {
      setState((prev) => {
        const updateInList = (list: LedgerEntry[]) =>
          list.map((item) =>
            item.id === editingEntry.id
              ? {
                  ...item,
                  date: payload.date,
                  category: payload.op.category,
                  effect: payload.op.effect,
                  name: payload.op.name,
                  bank: payload.bank || null,
                  targetBank: payload.targetBank || null,
                  description: desc,
                  amount: payload.amount,
                  receiptPhotos: payload.receiptPhotos,
                  updatedAt: nowStr,
                }
              : item
          );

        return {
          ...prev,
          entries: updateInList(prev.entries),
          archives: prev.archives.map((arc) => ({
            ...arc,
            entries: updateInList(arc.entries),
          })),
        };
      });
      setEditingEntry(null);
      showToast('Kayıt güncellendi.');
      return;
    }

    // New transaction
    const newEntry: LedgerEntry = {
      id: Date.now(),
      kasaId: activeRegister.id,
      date: payload.date,
      category: payload.op.category,
      effect: payload.op.effect,
      name: payload.op.name,
      bank: payload.bank || null,
      targetBank: payload.targetBank || null,
      description: desc,
      amount: payload.amount,
      receiptPhotos: payload.receiptPhotos,
      checks: { black: false, blue: false, red: false },
      createdById: activeUser.id,
      createdByName: activeUser.name,
      createdAt: nowStr,
    };

    setState((prev) => ({
      ...prev,
      entries: [newEntry, ...prev.entries],
    }));
    showToast(`${payload.op.name} kaydedildi.`);
  };

  /* ==================== DELETE TRANSACTION ==================== */
  const handleDeleteEntry = (entry: LedgerEntry) => {
    if (!canModifyEntry(entry)) return;
    const transfer = isTransferEntry(entry);

    setConfirmDialog({
      title: transfer ? 'Kasa Transferini Sil' : 'Kaydı Sil',
      message: transfer
        ? 'Bu kasa transferi silindiğinde karşı kasadaki eş kayıt da silinir ve bakiyeler güncellenir. Onaylıyor musunuz?'
        : `"${entry.description}" (${formatMoney(entry.amount)}) kaydı silinsin mi?`,
      confirmLabel: 'Sil',
      onConfirm: () => {
        const idsToRemove = new Set<number>([entry.id]);
        if (entry.transferPairId) idsToRemove.add(entry.transferPairId);

        setState((prev) => {
          // Also check if an archive had this entry and adjust opening balances if needed
          const nextEntries = prev.entries.filter((e) => !idsToRemove.has(e.id));
          const nextArchives = prev.archives.map((arc) => ({
            ...arc,
            entries: arc.entries.filter((e) => !idsToRemove.has(e.id)),
          }));
          return {
            ...prev,
            entries: nextEntries,
            archives: nextArchives,
          };
        });
        setConfirmDialog(null);
        showToast('Kayıt silindi.');
      },
    });
  };

  /* ==================== TOGGLE 3 CHECKBOXES ==================== */
  const handleToggleCheck = (entryId: number, color: 'black' | 'blue' | 'red') => {
    if (!isManager) return;
    const toggleList = (list: LedgerEntry[]) =>
      list.map((e) =>
        e.id === entryId
          ? {
              ...e,
              checks: {
                ...e.checks,
                [color]: !e.checks?.[color],
              },
            }
          : e
      );

    setState((prev) => ({
      ...prev,
      entries: toggleList(prev.entries),
      archives: prev.archives.map((arc) => ({
        ...arc,
        entries: toggleList(arc.entries),
      })),
    }));
  };

  /* ==================== SAHA NAKİT TESLİM AL & KASAYI BOŞALT ==================== */
  const handleConfirmDelivery = (payload: {
    sourceKasaId: string;
    targetKasaId: string;
    amount: number;
    description: string;
    archiveAfter: boolean;
  }) => {
    const sourceReg = state.registers.find((r) => r.id === payload.sourceKasaId);
    const targetReg = state.registers.find((r) => r.id === payload.targetKasaId);
    if (!sourceReg || !targetReg) return;

    const today = todayIso();
    const nowStr = new Date().toLocaleString('tr-TR');
    const archiveId = Date.now() + 10;

    setState((prev) => {
      let nextEntries = [...prev.entries];
      let nextArchives = [...prev.archives];
      let nextRegisters = [...prev.registers];

      if (payload.amount > 0) {
        const outId = Date.now();
        const inId = outId + 1;
        const common = {
          date: today,
          category: 'kasa' as const,
          effect: 'transfer' as const,
          description: payload.description,
          amount: payload.amount,
          deliveryArchiveId: payload.archiveAfter ? archiveId : null,
          checks: { black: false, blue: false, red: false },
          createdById: activeUser.id,
          createdByName: activeUser.name,
          createdAt: nowStr,
        };
        nextEntries = [
          {
            ...common,
            id: outId,
            kasaId: sourceReg.id,
            name: 'Kasa Transferi (Giden)',
            targetKasaId: targetReg.id,
            transferPairId: inId,
          },
          {
            ...common,
            id: inId,
            kasaId: targetReg.id,
            name: 'Kasa Transferi (Gelen)',
            sourceKasaId: sourceReg.id,
            transferPairId: outId,
          },
          ...nextEntries,
        ];
      }

      if (payload.archiveAfter) {
        const sahaEntries = nextEntries.filter((e) => e.kasaId === sourceReg.id);
        const sahaSummary = calculateRegisterSummary(sourceReg, nextEntries);
        const remainingCash = Math.round(sahaSummary.netCash * 100) / 100;

        const newArchive: ArchivePeriod = {
          archiveId,
          kasaId: sourceReg.id,
          kasaName: sourceReg.name,
          date: today,
          closedAt: nowStr,
          openingBalance: sourceReg.openingBalance,
          closingCash: remainingCash,
          deliveredCash: payload.amount,
          deliveredByName: activeUser.name,
          entries: sahaEntries,
        };

        nextArchives = [newArchive, ...nextArchives];
        nextEntries = nextEntries.filter((e) => e.kasaId !== sourceReg.id);
        nextRegisters = nextRegisters.map((r) =>
          r.id === sourceReg.id ? { ...r, openingBalance: remainingCash } : r
        );
      }

      return {
        ...prev,
        entries: nextEntries,
        archives: nextArchives,
        registers: nextRegisters,
      };
    });

    setDeliveryKasaId(null);
    showToast(
      `${sourceReg.name} teslim alındı (${formatMoney(payload.amount)} → ${targetReg.name}).`
    );
  };

  /* ==================== GÜNÜ DEVRET / ARŞİVLE ==================== */
  const handleCloseDay = (kasaId: string) => {
    const reg = state.registers.find((r) => r.id === kasaId);
    if (!reg) return;
    const regEntries = state.entries.filter((e) => e.kasaId === kasaId);
    const summary = calculateRegisterSummary(reg, state.entries);

    if (regEntries.length === 0 && reg.openingBalance === 0) {
      showToast('Arşivlenecek işlem veya devir bakiyesi yok.');
      return;
    }

    setConfirmDialog({
      title: 'Dönemi Arşivle ve Devret',
      message: `${reg.name} için ${regEntries.length} işlem arşive alınacak ve ${formatMoney(
        summary.netCash
      )} yeni devir olarak aktarılacak. Onaylıyor musunuz?`,
      confirmLabel: 'Arşivle ve Devret',
      onConfirm: () => {
        const today = todayIso();
        const newArchive: ArchivePeriod = {
          archiveId: Date.now(),
          kasaId: reg.id,
          kasaName: reg.name,
          date: today,
          closedAt: new Date().toLocaleString('tr-TR'),
          openingBalance: reg.openingBalance,
          closingCash: summary.netCash,
          entries: regEntries,
        };

        setState((prev) => ({
          ...prev,
          archives: [newArchive, ...prev.archives],
          entries: prev.entries.filter((e) => e.kasaId !== kasaId),
          registers: prev.registers.map((r) =>
            r.id === kasaId ? { ...r, openingBalance: summary.netCash } : r
          ),
        }));
        setConfirmDialog(null);
        showToast(`${reg.name} dönemi arşive alındı.`);
      },
    });
  };

  /* ==================== ARŞİVDEN GERİ ÇIKAR ==================== */
  const handleRestoreArchive = (archiveId: number) => {
    const arc = state.archives.find((a) => a.archiveId === archiveId);
    if (!arc) return;

    setConfirmDialog({
      title: 'Arşiv Dönemini Geri Al',
      message: `${arc.kasaName} (${formatDateTr(arc.date)}) dönemindeki ${arc.entries.length} işlem aktif listeye geri alınsın mı?`,
      confirmLabel: 'Geri Al',
      onConfirm: () => {
        setState((prev) => {
          const restoredNet = arc.entries.reduce(
            (sum, item) => sum + getEntryCashImpact(item),
            0
          );
          const reg = prev.registers.find((r) => r.id === arc.kasaId);
          const nextOpening = reg
            ? Math.round((reg.openingBalance - restoredNet) * 100) / 100
            : 0;

          const existingIds = new Set(prev.entries.map((e) => e.id));
          const toRestore = arc.entries.filter((e) => !existingIds.has(e.id));

          return {
            ...prev,
            entries: [...toRestore, ...prev.entries],
            archives: prev.archives.filter((a) => a.archiveId !== archiveId),
            registers: prev.registers.map((r) =>
              r.id === arc.kasaId ? { ...r, openingBalance: nextOpening } : r
            ),
          };
        });
        setConfirmDialog(null);
        showToast('Arşiv dönemi aktif listeye geri alındı.');
      },
    });
  };

  /* ==================== CSV & YEDEKLEME ==================== */
  const handleExportCsv = () => {
    const all = [
      ...state.entries.map((e) => ({ ...e, durum: 'Aktif' })),
      ...state.archives.flatMap((a) =>
        a.entries.map((e) => ({ ...e, durum: `Arşiv (${formatDateTr(a.date)})` }))
      ),
    ];
    if (all.length === 0) {
      showToast('Dışa aktarılacak kayıt yok.');
      return;
    }

    const header = [
      'Durum',
      'Kasa',
      'Tarih',
      'İşlem Türü',
      'Banka',
      'Açıklama',
      'Tutar',
      'Personel',
    ];
    const rows = all.map((e) => {
      const regName = state.registers.find((r) => r.id === e.kasaId)?.name || 'Kasa';
      return [
        e.durum,
        regName,
        formatDateTr(e.date),
        e.name,
        e.targetBank ? `${e.bank} -> ${e.targetBank}` : e.bank || '-',
        e.description,
        Number(e.amount).toFixed(2).replace('.', ','),
        e.createdByName,
      ];
    });

    const csv =
      '\uFEFF' +
      [header, ...rows]
        .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
        .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KasaDefteri_${todayIso()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Excel (CSV) indirildi.');
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `KasaDefteri_Yedek_${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Tam yedek indirildi.');
  };

  const handleRestoreBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (!parsed || !Array.isArray(parsed.entries) || !Array.isArray(parsed.registers)) {
          showToast('Geçersiz yedek dosyası.');
          return;
        }
        setState(parsed);
        showToast('Yedek başarıyla geri yüklendi.');
      } catch {
        showToast('Yedek dosyası okunamadı.');
      }
    };
    reader.readAsText(file);
  };

  const handleImportBakiyeCsv = (
    rows: { date: string; description: string; amount: number; name: string }[]
  ) => {
    const nowStr = new Date().toLocaleString('tr-TR');
    const created: LedgerEntry[] = rows.map((r, i) => ({
      id: Date.now() + i,
      kasaId: activeRegister.id,
      date: r.date || todayIso(),
      category: 'bakiye',
      effect: 'bakiye',
      name: r.name,
      description: r.description,
      amount: r.amount,
      checks: { black: false, blue: false, red: false },
      createdById: activeUser.id,
      createdByName: activeUser.name,
      createdAt: nowStr,
    }));

    setState((prev) => ({
      ...prev,
      entries: [...created, ...prev.entries],
    }));
    showToast(`${created.length} adet bakiye kaydı eklendi.`);
  };

  const handleSwitchUser = (userId: string) => {
    const target = state.users.find((u) => u.id === userId);
    if (!target || target.id === activeUser.id) return;

    if (state.settings.requirePinOnSwitch) {
      setPendingSwitchUser(target);
      return;
    }

    applyUserSwitch(target);
  };

  const applyUserSwitch = (target: AppUser) => {
    setEditingEntry(null);
    setState((prev) => {
      const nextRegs = prev.registers.filter(
        (r) => r.active && (target.role === 'yonetici' || r.assignedUserIds.includes(target.id))
      );
      return {
        ...prev,
        activeUserId: target.id,
        activeKasaId: nextRegs[0]?.id || prev.activeKasaId,
      };
    });
    if (target.role === 'saha' && activeTab === 'ayarlar') {
      setActiveTab('islem');
    }
    showToast(`Aktif kullanıcı: ${target.name}`);
  };

  const navTabs: { key: MainTab; label: string; managerOnly?: boolean }[] = [
    { key: 'islem', label: 'İşlem Yap' },
    { key: 'arama', label: 'Arama' },
    { key: 'bakiye', label: 'Bakiye' },
    { key: 'arsiv', label: 'Arşiv' },
    { key: 'ayarlar', label: 'Ayarlar', managerOnly: true },
  ];

  const deliveryRegister = deliveryKasaId
    ? state.registers.find((r) => r.id === deliveryKasaId) || null
    : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Tek Satır Üst Menü (Top Bar Contract: Marka — Sekmeler — Aktif Kullanıcı) */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 h-14">
          <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            {state.settings.businessName}
          </span>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {navTabs
              .filter((t) => !t.managerOnly || isManager)
              .map((t) => {
                const active = activeTab === t.key;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setActiveTab(t.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <UserCheck className="hidden sm:block h-4 w-4 text-slate-400" />
            <select
              value={activeUser.id}
              onChange={(e) => handleSwitchUser(e.target.value)}
              aria-label="Aktif Kullanıcı"
              className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              {state.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role === 'yonetici' ? 'Yönetici' : 'Saha'})
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Ana İçerik */}
      <main className="no-print mx-auto max-w-7xl px-4 sm:px-6 py-5 space-y-4">
        {activeTab === 'islem' && activeRegister && (
          <>
            {/* Kasa Seçimi + Üst Yatay Nakit/Gider Özet Satırı */}
            <CashRegisterBar
              registers={state.registers}
              activeRegister={activeRegister}
              entries={state.entries}
              activeUser={activeUser}
              onSelectRegister={(kasaId) => {
                setEditingEntry(null);
                setState((prev) => ({ ...prev, activeKasaId: kasaId }));
              }}
              onUpdateOpening={(kasaId, val) => {
                setState((prev) => ({
                  ...prev,
                  registers: prev.registers.map((r) =>
                    r.id === kasaId ? { ...r, openingBalance: val } : r
                  ),
                }));
                showToast('Devir tutarı güncellendi.');
              }}
              onOpenDelivery={(kasaId) => setDeliveryKasaId(kasaId)}
              onCloseDay={handleCloseDay}
            />

            {/* İşlem Giriş Formu */}
            <TransactionForm
              activeUser={activeUser}
              activeRegister={activeRegister}
              registers={state.registers}
              entries={state.entries}
              banks={state.settings.banks}
              descriptionSuggestions={descriptionSuggestions}
              editingEntry={editingEntry}
              onCancelEdit={() => setEditingEntry(null)}
              onSubmitEntry={handleSaveTransaction}
            />

            {/* Liste Üst Çubuğu: Açılır/Kapanır 3 İşaret Kutusu */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="text-sm font-semibold text-slate-700">
                {activeRegister.name} İşlemleri ({activeRegisterEntries.length})
              </div>

              <div className="flex items-center gap-2">
                {state.settings.showCheckboxes && (
                  <button
                    type="button"
                    onClick={() => setOnlyUnchecked((v) => !v)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      onlyUnchecked
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {onlyUnchecked ? 'Tüm Kayıtları Göster' : 'Sadece İşlenmeyenler'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      settings: {
                        ...prev.settings,
                        showCheckboxes: !prev.settings.showCheckboxes,
                      },
                    }))
                  }
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    state.settings.showCheckboxes
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {state.settings.showCheckboxes
                    ? 'İşaret Kutuları: Açık'
                    : 'İşaret Kutuları: Kapalı'}
                </button>
              </div>
            </div>

            <TransactionsTable
              entries={activeRegisterEntries}
              registers={state.registers}
              showCheckboxes={state.settings.showCheckboxes}
              canEdit={canModifyEntry}
              canDelete={canModifyEntry}
              canCheck={isManager}
              onToggleCheck={handleToggleCheck}
              onOpenReceipt={(entry) => setReceiptEntry(entry)}
              onEdit={(entry) => {
                setEditingEntry(entry);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onDelete={handleDeleteEntry}
              emptyMessage={`${activeRegister.name} için henüz işlem girilmedi.`}
            />
          </>
        )}

        {(activeTab === 'arama' || activeTab === 'bakiye') && (
          <SearchAndBalanceView
            mode={activeTab}
            activeUser={activeUser}
            registers={state.registers}
            entries={state.entries}
            archives={state.archives}
            suggestions={searchSuggestions}
            showCheckboxes={state.settings.showCheckboxes}
            onToggleShowCheckboxes={() =>
              setState((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  showCheckboxes: !prev.settings.showCheckboxes,
                },
              }))
            }
            onToggleCheck={handleToggleCheck}
            onOpenReceipt={(entry) => setReceiptEntry(entry)}
            onEdit={(entry) => {
              setEditingEntry(entry);
              setState((prev) => ({ ...prev, activeKasaId: entry.kasaId }));
              setActiveTab('islem');
            }}
            onDelete={handleDeleteEntry}
            onImportBakiyeCsv={handleImportBakiyeCsv}
          />
        )}

        {activeTab === 'arsiv' && activeRegister && (
          <ArchiveView
            activeUser={activeUser}
            activeRegister={activeRegister}
            registers={state.registers}
            archives={state.archives}
            showCheckboxes={state.settings.showCheckboxes}
            onRestoreArchive={handleRestoreArchive}
            onToggleCheck={handleToggleCheck}
            onOpenReceipt={(entry) => setReceiptEntry(entry)}
            onEdit={(entry) => {
              setEditingEntry(entry);
              setActiveTab('islem');
            }}
            onDelete={handleDeleteEntry}
          />
        )}

        {activeTab === 'ayarlar' && (
          <SettingsView
            settings={state.settings}
            users={state.users}
            activeUser={activeUser}
            registers={state.registers}
            entries={state.entries}
            onUpdateSettings={(patch: Partial<AppSettings>) => {
              setState((prev) => ({
                ...prev,
                settings: { ...prev.settings, ...patch },
              }));
              showToast('Ayarlar kaydedildi.');
            }}
            onAddRegister={(name, assignedUserIds) => {
              const newReg: CashRegister = {
                id: `saha_${Date.now()}`,
                name,
                type: 'saha',
                active: true,
                assignedUserIds: Array.from(new Set(['u_admin', ...assignedUserIds])),
                openingBalance: 0,
              };
              setState((prev) => ({
                ...prev,
                registers: [...prev.registers, newReg],
              }));
              showToast(`${name} kasası açıldı.`);
            }}
            onRenameRegister={(id, name) => {
              setState((prev) => ({
                ...prev,
                registers: prev.registers.map((r) =>
                  r.id === id ? { ...r, name } : r
                ),
              }));
              showToast('Kasa adı güncellendi.');
            }}
            onToggleRegisterActive={(id) => {
              setState((prev) => ({
                ...prev,
                registers: prev.registers.map((r) =>
                  r.id === id ? { ...r, active: !r.active } : r
                ),
              }));
            }}
            onToggleRegisterUser={(regId, userId) => {
              setState((prev) => ({
                ...prev,
                registers: prev.registers.map((r) => {
                  if (r.id !== regId) return r;
                  const exists = r.assignedUserIds.includes(userId);
                  return {
                    ...r,
                    assignedUserIds: exists
                      ? r.assignedUserIds.filter((id) => id !== userId)
                      : [...r.assignedUserIds, userId],
                  };
                }),
              }));
            }}
            onAddUser={(name, role, pin) => {
              const newUser: AppUser = {
                id: `u_${Date.now()}`,
                name,
                role,
                pin,
              };
              setState((prev) => ({
                ...prev,
                users: [...prev.users, newUser],
              }));
              showToast(`${name} eklendi.`);
            }}
            onUpdateUserPin={(userId, pin) => {
              setState((prev) => ({
                ...prev,
                users: prev.users.map((u) =>
                  u.id === userId ? { ...u, pin } : u
                ),
              }));
            }}
            onDeleteUser={(userId) => {
              setState((prev) => ({
                ...prev,
                users: prev.users.filter((u) => u.id !== userId),
                registers: prev.registers.map((r) => ({
                  ...r,
                  assignedUserIds: r.assignedUserIds.filter((id) => id !== userId),
                })),
              }));
              showToast('Kullanıcı silindi.');
            }}
            onExportCsv={handleExportCsv}
            onDownloadBackup={handleDownloadBackup}
            onRestoreBackup={handleRestoreBackup}
          />
        )}
      </main>

      {/* Modals */}
      {deliveryRegister && (
        <DeliveryModal
          sourceRegister={deliveryRegister}
          registers={state.registers}
          entries={state.entries}
          onClose={() => setDeliveryKasaId(null)}
          onConfirm={handleConfirmDelivery}
        />
      )}

      {receiptEntry && (
        <ReceiptModal
          entry={receiptEntry}
          businessName={state.settings.businessName}
          registers={state.registers}
          onClose={() => setReceiptEntry(null)}
        />
      )}

      {pendingSwitchUser && (
        <PinModal
          targetUser={pendingSwitchUser}
          onCancel={() => setPendingSwitchUser(null)}
          onSuccess={() => {
            const target = pendingSwitchUser;
            setPendingSwitchUser(null);
            applyUserSwitch(target);
          }}
        />
      )}

      {confirmDialog && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onClick={(e) => e.target === e.currentTarget && setConfirmDialog(null)}
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                {confirmDialog.title}
              </h3>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600">{confirmDialog.message}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={confirmDialog.onConfirm}
                className="flex-1 rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                {confirmDialog.confirmLabel}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Vazgeç
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
