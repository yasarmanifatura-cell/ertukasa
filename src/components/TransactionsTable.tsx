import React from 'react';
import { Camera, Check, FileText, Pencil, Trash2 } from 'lucide-react';
import { CashRegister, LedgerEntry } from '../types';
import {
  formatDateTr,
  formatMoney,
  getBalanceInvertedSign,
  getLedgerDisplaySign,
} from '../utils/ledger';

interface TransactionsTableProps {
  entries: LedgerEntry[];
  registers: CashRegister[];
  showCheckboxes: boolean;
  invertedSigns?: boolean;
  showRegisterTag?: boolean;
  canEdit: (entry: LedgerEntry) => boolean;
  canDelete: (entry: LedgerEntry) => boolean;
  canCheck?: boolean;
  onToggleCheck: (entryId: number, color: 'black' | 'blue' | 'red') => void;
  onOpenReceipt: (entry: LedgerEntry) => void;
  onEdit: (entry: LedgerEntry) => void;
  onDelete: (entry: LedgerEntry) => void;
  emptyMessage?: string;
}

export const TransactionsTable: React.FC<TransactionsTableProps> = ({
  entries,
  registers,
  showCheckboxes,
  invertedSigns = false,
  showRegisterTag = false,
  canEdit,
  canDelete,
  canCheck = true,
  onToggleCheck,
  onOpenReceipt,
  onEdit,
  onDelete,
  emptyMessage = 'Henüz kayıt bulunmuyor.',
}) => {
  const getRegisterName = (id?: string | null) => {
    if (!id) return '-';
    return registers.find((r) => r.id === id)?.name || 'Kasa';
  };

  const getEffectStyle = (entry: LedgerEntry, sign: '+' | '-' | '⇄') => {
    if (entry.category === 'bakiye' && !invertedSigns) {
      return {
        badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        amount: 'text-indigo-700',
      };
    }
    if (sign === '+') {
      return {
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        amount: 'text-emerald-700',
      };
    }
    if (sign === '-') {
      return {
        badge: 'bg-rose-50 text-rose-700 border-rose-200',
        amount: 'text-rose-700',
      };
    }
    return {
      badge: 'bg-amber-50 text-amber-800 border-amber-200',
      amount: 'text-amber-700',
    };
  };

  const renderBankOrTransferInfo = (entry: LedgerEntry) => {
    if (entry.name === 'Kasa Transferi (Giden)') {
      return `${getRegisterName(entry.kasaId)} → ${getRegisterName(entry.targetKasaId)}`;
    }
    if (entry.name === 'Kasa Transferi (Gelen)') {
      return `${getRegisterName(entry.sourceKasaId)} → ${getRegisterName(entry.kasaId)}`;
    }
    if (entry.bank && entry.targetBank) {
      return `${entry.bank} → ${entry.targetBank}`;
    }
    if (entry.bank) return entry.bank;
    return null;
  };

  const renderChecks = (entry: LedgerEntry) => {
    const boxes: { key: 'black' | 'blue' | 'red'; label: string; border: string; active: string }[] = [
      { key: 'black', label: '1. Kutu (Siyah)', border: 'border-slate-800 text-slate-800', active: 'bg-slate-800 text-white' },
      { key: 'blue', label: '2. Kutu (Mavi)', border: 'border-blue-600 text-blue-600', active: 'bg-blue-600 text-white' },
      { key: 'red', label: '3. Kutu (Kırmızı)', border: 'border-red-600 text-red-600', active: 'bg-red-600 text-white' },
    ];
    return (
      <div className="inline-flex items-center gap-1.5">
        {boxes.map((b) => {
          const checked = entry.checks?.[b.key];
          return (
            <button
              key={b.key}
              type="button"
              disabled={!canCheck}
              onClick={() => onToggleCheck(entry.id, b.key)}
              title={b.label}
              className={`h-6 w-6 rounded border-2 flex items-center justify-center transition-colors ${
                checked ? b.active : `bg-white ${b.border}`
              } ${!canCheck ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:opacity-85'}`}
            >
              {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </button>
          );
        })}
      </div>
    );
  };

  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="px-4 py-3 w-28">Tarih</th>
              <th className="px-4 py-3 w-48">İşlem Türü</th>
              <th className="px-4 py-3">Açıklama &amp; Detay</th>
              <th className="px-4 py-3 text-right w-40">Tutar</th>
              {showCheckboxes && (
                <th className="px-3 py-3 text-center w-28">İşaretle</th>
              )}
              <th className="px-4 py-3 text-right w-32">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {entries.map((entry) => {
              const sign = invertedSigns
                ? getBalanceInvertedSign(entry)
                : getLedgerDisplaySign(entry);
              const style = getEffectStyle(entry, sign);
              const bankOrTrf = renderBankOrTransferInfo(entry);
              const markedDone = showCheckboxes && entry.checks?.black;
              const photoCount = entry.receiptPhotos?.length || 0;

              return (
                <tr
                  key={entry.id}
                  className={`transition-colors hover:bg-slate-50/80 ${
                    markedDone ? 'bg-slate-50 text-slate-400' : 'text-slate-800'
                  }`}
                >
                  <td className="px-4 py-2.5 font-mono-num text-xs text-slate-600 whitespace-nowrap">
                    {formatDateTr(entry.date)}
                  </td>
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold ${style.badge}`}
                    >
                      {entry.name}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className={`font-medium ${markedDone ? 'line-through' : ''}`}>
                        {entry.description || '-'}
                      </span>
                      {bankOrTrf && (
                        <span className="text-xs text-slate-500">· {bankOrTrf}</span>
                      )}
                      <span className="text-xs text-slate-400">
                        · {showRegisterTag ? `${getRegisterName(entry.kasaId)} / ` : ''}
                        {entry.createdByName}
                      </span>
                      {photoCount > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(entry)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          {photoCount} Belge
                        </button>
                      )}
                    </div>
                  </td>
                  <td
                    className={`px-4 py-2.5 text-right font-mono-num font-semibold whitespace-nowrap ${style.amount}`}
                  >
                    {sign} {formatMoney(entry.amount)}
                  </td>
                  {showCheckboxes && (
                    <td className="px-3 py-2.5 text-center">{renderChecks(entry)}</td>
                  )}
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenReceipt(entry)}
                        title="Makbuz / Belge"
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <FileText className="h-4 w-4" />
                      </button>
                      {canEdit(entry) && (
                        <button
                          type="button"
                          onClick={() => onEdit(entry)}
                          title="Düzenle"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {canDelete(entry) && (
                        <button
                          type="button"
                          onClick={() => onDelete(entry)}
                          title="Sil"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-2">
        {entries.map((entry) => {
          const sign = invertedSigns
            ? getBalanceInvertedSign(entry)
            : getLedgerDisplaySign(entry);
          const style = getEffectStyle(entry, sign);
          const bankOrTrf = renderBankOrTransferInfo(entry);
          const markedDone = showCheckboxes && entry.checks?.black;
          const photoCount = entry.receiptPhotos?.length || 0;

          return (
            <div
              key={entry.id}
              className={`rounded-xl border border-slate-200 bg-white p-3.5 ${
                markedDone ? 'opacity-70 bg-slate-50' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono-num">{formatDateTr(entry.date)}</span>
                    <span>·</span>
                    <span className="font-medium text-slate-700">{entry.name}</span>
                  </div>
                  <div className={`mt-1 text-sm font-semibold text-slate-900 ${markedDone ? 'line-through' : ''}`}>
                    {entry.description || '-'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {bankOrTrf ? `${bankOrTrf} · ` : ''}
                    {showRegisterTag ? `${getRegisterName(entry.kasaId)} · ` : ''}
                    {entry.createdByName}
                  </div>
                </div>
                <div className={`font-mono-num text-sm font-bold whitespace-nowrap ${style.amount}`}>
                  {sign} {formatMoney(entry.amount)}
                </div>
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {showCheckboxes && renderChecks(entry)}
                  {photoCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(entry)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-600"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {photoCount}
                    </button>
                  )}
                </div>
                <div className="inline-flex items-center gap-1 ml-auto">
                  <button
                    type="button"
                    onClick={() => onOpenReceipt(entry)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Makbuz
                  </button>
                  {canEdit(entry) && (
                    <button
                      type="button"
                      onClick={() => onEdit(entry)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    >
                      Düzenle
                    </button>
                  )}
                  {canDelete(entry) && (
                    <button
                      type="button"
                      onClick={() => onDelete(entry)}
                      className="rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700"
                    >
                      Sil
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};
