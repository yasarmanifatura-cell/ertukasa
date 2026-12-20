import React, { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AppUser, ArchivePeriod, CashRegister, LedgerEntry } from '../types';
import { formatDateTr, formatMoney } from '../utils/ledger';
import { TransactionsTable } from './TransactionsTable';

interface ArchiveViewProps {
  activeUser: AppUser;
  activeRegister: CashRegister;
  registers: CashRegister[];
  archives: ArchivePeriod[];
  showCheckboxes: boolean;
  onRestoreArchive: (archiveId: number) => void;
  onToggleCheck: (entryId: number, color: 'black' | 'blue' | 'red') => void;
  onOpenReceipt: (entry: LedgerEntry) => void;
  onEdit: (entry: LedgerEntry) => void;
  onDelete: (entry: LedgerEntry) => void;
}

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  activeUser,
  activeRegister,
  registers,
  archives,
  showCheckboxes,
  onRestoreArchive,
  onToggleCheck,
  onOpenReceipt,
  onEdit,
  onDelete,
}) => {
  const isManager = activeUser.role === 'yonetici';
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [kasaFilter, setKasaFilter] = useState<string>(
    isManager ? activeRegister.id : activeRegister.id
  );

  const visibleArchives = useMemo(() => {
    return archives.filter((arc) => {
      if (!isManager && arc.kasaId !== activeRegister.id) return false;
      if (isManager && kasaFilter !== 'hepsi' && arc.kasaId !== kasaFilter) return false;
      if (startDate || endDate) {
        return arc.entries.some((e) => {
          if (startDate && e.date < startDate) return false;
          if (endDate && e.date > endDate) return false;
          return true;
        });
      }
      return true;
    });
  }, [archives, isManager, activeRegister.id, kasaFilter, startDate, endDate]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-slate-900">Arşivlenmiş Dönemler</h2>
          <p className="text-xs text-slate-500">
            Teslim alınan saha kasaları ve devredilen günler tarih sırasıyla burada saklanır.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          {isManager && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Kasa</label>
              <select
                value={kasaFilter}
                onChange={(e) => setKasaFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="hepsi">Tüm Kasalar</option>
                {registers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Başlangıç</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Bitiş</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-mono-num"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
              if (isManager) setKasaFilter('hepsi');
            }}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Tümünü Göster
          </button>
        </div>
      </div>

      {visibleArchives.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
          Seçili kriterlerde arşivlenmiş dönem bulunmuyor.
        </div>
      ) : (
        visibleArchives.map((arc) => {
          const periodEntries =
            startDate || endDate
              ? arc.entries.filter((e) => {
                  if (startDate && e.date < startDate) return false;
                  if (endDate && e.date > endDate) return false;
                  return true;
                })
              : arc.entries;

          return (
            <div
              key={arc.archiveId}
              className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-bold text-slate-900">{arc.kasaName}</span>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono-num text-xs text-slate-600">
                    {formatDateTr(arc.date)}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs text-slate-500">
                    {periodEntries.length} işlem
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-slate-600">
                    Devreden:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {formatMoney(arc.openingBalance)}
                    </strong>
                  </span>
                  {arc.deliveredCash !== undefined && (
                    <span className="text-amber-700">
                      Teslim Alınan:{' '}
                      <strong className="font-mono-num">
                        {formatMoney(arc.deliveredCash)}
                      </strong>
                    </span>
                  )}
                  <span className="text-emerald-700">
                    Dönem Sonu:{' '}
                    <strong className="font-mono-num">
                      {formatMoney(arc.closingCash)}
                    </strong>
                  </span>
                  {isManager && (
                    <button
                      type="button"
                      onClick={() => onRestoreArchive(arc.archiveId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Arşivden Çıkar
                    </button>
                  )}
                </div>
              </div>

              <TransactionsTable
                entries={periodEntries}
                registers={registers}
                showCheckboxes={showCheckboxes}
                canEdit={() => isManager}
                canDelete={() => isManager}
                canCheck={isManager}
                onToggleCheck={onToggleCheck}
                onOpenReceipt={onOpenReceipt}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            </div>
          );
        })
      )}
    </div>
  );
};
