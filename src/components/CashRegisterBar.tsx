import React, { useState } from 'react';
import { ArrowRightLeft, Archive, HandCoins, Landmark, Truck } from 'lucide-react';
import { AppUser, CashRegister, LedgerEntry } from '../types';
import { calculateRegisterSummary, formatMoney } from '../utils/ledger';

interface CashRegisterBarProps {
  registers: CashRegister[];
  activeRegister: CashRegister;
  entries: LedgerEntry[];
  activeUser: AppUser;
  onSelectRegister: (kasaId: string) => void;
  onUpdateOpening: (kasaId: string, val: number) => void;
  onOpenDelivery: (kasaId: string) => void;
  onCloseDay: (kasaId: string) => void;
}

export const CashRegisterBar: React.FC<CashRegisterBarProps> = ({
  registers,
  activeRegister,
  entries,
  activeUser,
  onSelectRegister,
  onUpdateOpening,
  onOpenDelivery,
  onCloseDay,
}) => {
  const isManager = activeUser.role === 'yonetici';
  const summary = calculateRegisterSummary(activeRegister, entries);
  const [editingOpening, setEditingOpening] = useState(false);
  const [openingInput, setOpeningInput] = useState(String(activeRegister.openingBalance || 0));

  const visibleRegisters = registers.filter((r) => {
    if (!r.active) return false;
    if (isManager) return true;
    return r.assignedUserIds.includes(activeUser.id);
  });

  const handleOpeningSave = () => {
    const val = parseFloat(openingInput.replace(',', '.')) || 0;
    onUpdateOpening(activeRegister.id, val);
    setEditingOpening(false);
  };

  return (
    <div className="space-y-2.5">
      {/* Kasa Seçimi Satırı (Yönetici tüm kasaları görür, saha personeli sadece kendi kasasını) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {visibleRegisters.map((reg) => {
            const regSum = calculateRegisterSummary(reg, entries);
            const active = reg.id === activeRegister.id;
            return (
              <button
                key={reg.id}
                type="button"
                onClick={() => onSelectRegister(reg.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? reg.type === 'saha'
                      ? 'border-amber-600 bg-amber-600 text-white'
                      : 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {reg.type === 'saha' ? (
                  <Truck className="h-4 w-4 shrink-0" />
                ) : (
                  <Landmark className="h-4 w-4 shrink-0" />
                )}
                <span>{reg.name}</span>
                <span
                  className={`font-mono-num text-xs ${
                    active ? 'text-white/90' : 'text-slate-500'
                  }`}
                >
                  {formatMoney(regSum.netCash)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Yönetici Aksiyonları: Saha Teslim Al veya Günü Devret */}
        {isManager && (
          <div className="flex items-center gap-2 shrink-0">
            {activeRegister.type === 'saha' && (
              <button
                type="button"
                onClick={() => onOpenDelivery(activeRegister.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 transition-colors whitespace-nowrap"
              >
                <HandCoins className="h-4 w-4" />
                Teslim Al &amp; Kasayı Boşalt
              </button>
            )}
            <button
              type="button"
              onClick={() => onCloseDay(activeRegister.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Archive className="h-3.5 w-3.5" />
              Dönemi Arşivle / Devret
            </button>
          </div>
        )}
      </div>

      {/* İŞLEM YAP ÜSTÜNDE YATAY ÖZET SATIRI (Bilgiler sekmesi yerine sade yatay şerit) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200">
        {/* Devir */}
        <div className="bg-white px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-500">Devreden Nakit</div>
          {editingOpening && isManager ? (
            <div className="mt-1 flex items-center gap-1">
              <input
                type="number"
                step="0.01"
                value={openingInput}
                onChange={(e) => setOpeningInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleOpeningSave()}
                onBlur={handleOpeningSave}
                autoFocus
                className="w-24 rounded border border-slate-300 px-1.5 py-0.5 text-sm font-mono-num font-semibold"
              />
            </div>
          ) : (
            <button
              type="button"
              disabled={!isManager}
              onClick={() => {
                if (!isManager) return;
                setOpeningInput(String(activeRegister.openingBalance || 0));
                setEditingOpening(true);
              }}
              title={isManager ? 'Devir tutarını düzenlemek için tıklayın' : undefined}
              className={`mt-0.5 font-mono-num text-sm font-bold text-slate-800 ${
                isManager ? 'hover:underline cursor-pointer' : 'cursor-default'
              }`}
            >
              {formatMoney(summary.opening)}
            </button>
          )}
        </div>

        {/* Nakit Giriş */}
        <div className="bg-white px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-500">Nakit Giriş</div>
          <div className="mt-0.5 font-mono-num text-sm font-bold text-emerald-700">
            + {formatMoney(summary.cashIn)}
          </div>
        </div>

        {/* Nakit Çıkış & Gider */}
        <div className="bg-white px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-500">Nakit Çıkış / Gider</div>
          <div className="mt-0.5 font-mono-num text-sm font-bold text-rose-700">
            - {formatMoney(summary.cashOut)}
          </div>
        </div>

        {/* Gider Düşülmüş Net Nakit */}
        <div className="bg-emerald-50/70 px-3.5 py-2.5">
          <div className="text-xs font-semibold text-emerald-800">Net Nakit Kasa</div>
          <div className="mt-0.5 font-mono-num text-base font-bold text-emerald-800">
            {formatMoney(summary.netCash)}
          </div>
        </div>

        {/* Visa Net */}
        <div className="bg-white px-3.5 py-2.5">
          <div className="text-xs font-medium text-slate-500">Visa (Tahsilat - Gider)</div>
          <div className="mt-0.5 font-mono-num text-sm font-bold text-slate-800">
            {formatMoney(summary.visaNet)}
          </div>
        </div>

        {/* Ana Kasa: Banka Net | Saha Kasası: Çek & Senet / Toplam Masraf */}
        {activeRegister.type === 'saha' ? (
          <div className="bg-white px-3.5 py-2.5">
            <div className="text-xs font-medium text-slate-500">Çek + Senet / Masraf</div>
            <div className="mt-0.5 flex items-center gap-1.5 font-mono-num text-sm font-bold text-slate-800">
              <span>{formatMoney(summary.checkNoteTotal)}</span>
              {summary.totalExpenses > 0 && (
                <span className="text-xs font-medium text-rose-600">
                  (-{formatMoney(summary.totalExpenses)})
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white px-3.5 py-2.5">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
              <ArrowRightLeft className="h-3 w-3" />
              Banka Net Hareket
            </div>
            <div className="mt-0.5 font-mono-num text-sm font-bold text-slate-800">
              {formatMoney(summary.bankNet)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
