import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Upload } from 'lucide-react';
import { AppUser, ArchivePeriod, CashRegister, LedgerEntry } from '../types';
import {
  OPERATIONS,
  formatMoney,
  getBalanceInvertedSign,
  getLedgerDisplaySign,
  isTransferEntry,
} from '../utils/ledger';
import { AutocompleteInput } from './AutocompleteInput';
import { TransactionsTable } from './TransactionsTable';

interface SearchAndBalanceViewProps {
  mode: 'arama' | 'bakiye';
  activeUser: AppUser;
  registers: CashRegister[];
  entries: LedgerEntry[];
  archives: ArchivePeriod[];
  suggestions: string[];
  showCheckboxes: boolean;
  onToggleShowCheckboxes: () => void;
  onToggleCheck: (entryId: number, color: 'black' | 'blue' | 'red') => void;
  onOpenReceipt: (entry: LedgerEntry) => void;
  onEdit: (entry: LedgerEntry) => void;
  onDelete: (entry: LedgerEntry) => void;
  onImportBakiyeCsv?: (rows: { date: string; description: string; amount: number; name: string }[]) => void;
}

export const SearchAndBalanceView: React.FC<SearchAndBalanceViewProps> = ({
  mode,
  activeUser,
  registers,
  entries,
  archives,
  suggestions,
  showCheckboxes,
  onToggleShowCheckboxes,
  onToggleCheck,
  onOpenReceipt,
  onEdit,
  onDelete,
  onImportBakiyeCsv,
}) => {
  const isManager = activeUser.role === 'yonetici';
  const isBalanceMode = mode === 'bakiye';

  const [query, setQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [registerFilter, setRegisterFilter] = useState('hepsi');
  const [checkFilter, setCheckFilter] = useState('hepsi');
  const [showBreakdown, setShowBreakdown] = useState(false);

  // Arama sekmesinde: Kim tahsilat yaparsa yapsın (tüm kasalar + arşiv) görünsün.
  // Bakiye sekmesinde: Kartsız cari defter gibi tüm kasalar + arşiv taranır.
  const allSearchableEntries = useMemo(() => {
    const combined: LedgerEntry[] = [...entries];
    for (const arc of archives) {
      for (const e of arc.entries) {
        combined.push(e);
      }
    }
    return combined.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : b.id - a.id));
  }, [entries, archives]);

  const filtered = useMemo(() => {
    const tokens = query
      .trim()
      .toLocaleLowerCase('tr')
      .split(/\s+/)
      .filter(Boolean);

    return allSearchableEntries.filter((e) => {
      // Bakiye (Cari Defter) modunda iç transferler (Kasa Transferi, Banka Transferi vb.) cari hesabı etkilemediği için
      // özel olarak "transfer" filtrelenmediyse gizli tutularak müşteri bakiyesi temiz tutulur.
      if (isBalanceMode && !typeFilter && e.effect === 'transfer') {
        return false;
      }

      if (registerFilter !== 'hepsi' && e.kasaId !== registerFilter) return false;
      if (typeFilter && e.name !== typeFilter) return false;
      if (startDate && e.date < startDate) return false;
      if (endDate && e.date > endDate) return false;

      if (showCheckboxes && checkFilter !== 'hepsi') {
        const { black, blue, red } = e.checks || { black: false, blue: false, red: false };
        if (checkFilter === 'siyah_bos' && black) return false;
        if (checkFilter === 'siyah_isaretli' && !black) return false;
        if (checkFilter === 'mavi_bos' && blue) return false;
        if (checkFilter === 'mavi_isaretli' && !blue) return false;
        if (checkFilter === 'kirmizi_bos' && red) return false;
        if (checkFilter === 'kirmizi_isaretli' && !red) return false;
        if (checkFilter === 'hicbiri' && (black || blue || red)) return false;
      }

      if (tokens.length > 0) {
        const regName = registers.find((r) => r.id === e.kasaId)?.name || '';
        const haystack = [
          String(e.id),
          e.date,
          e.name,
          regName,
          e.bank || '',
          e.targetBank || '',
          e.description || '',
          e.createdByName || '',
          String(e.amount),
        ]
          .join(' ')
          .toLocaleLowerCase('tr');
        return tokens.every((t) => haystack.includes(t));
      }
      return true;
    });
  }, [
    allSearchableEntries,
    query,
    registerFilter,
    typeFilter,
    startDate,
    endDate,
    showCheckboxes,
    checkFilter,
    isBalanceMode,
    registers,
  ]);

  const totals = useMemo(() => {
    let plus = 0;
    let minus = 0;
    const byName: Record<string, { amount: number; sign: '+' | '-' | '⇄' }> = {};

    for (const e of filtered) {
      const sign = isBalanceMode ? getBalanceInvertedSign(e) : getLedgerDisplaySign(e);
      const t = Number(e.amount) || 0;
      if (sign === '+') plus += t;
      else if (sign === '-') minus += t;

      if (!byName[e.name]) {
        byName[e.name] = { amount: 0, sign };
      }
      byName[e.name].amount += t;
    }

    return {
      plus,
      minus,
      net: plus - minus,
      byName,
    };
  }, [filtered, isBalanceMode]);

  const clearFilters = () => {
    setQuery('');
    setStartDate('');
    setEndDate('');
    setTypeFilter('');
    setRegisterFilter('hepsi');
    setCheckFilter('hepsi');
  };

  const handleCsvUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file || !onImportBakiyeCsv) return;
    const reader = new FileReader();
    reader.onload = (r) => {
      const text = String(r.target?.result || '').replace(/^\uFEFF/, '');
      const lines = text.split(/\r?\n/).filter((l) => l.trim());
      const parsed: { date: string; description: string; amount: number; name: string }[] = [];

      lines.forEach((line, idx) => {
        if (idx === 0 && /tarih|açıklama|tutar/i.test(line)) return;
        const sep = line.includes(';') ? ';' : ',';
        const cols = line.split(sep).map((c) => c.replace(/^"|"$/g, '').trim());
        if (cols.length < 3) return;
        const date = cols[0];
        const description = cols[1] || '-';
        const rawAmt = cols[2].replace(/\s|₺|TL/gi, '');
        const isNeg = rawAmt.startsWith('-');
        const cleanedAmt = parseFloat(rawAmt.replace(/^-/, '').replace(/\./g, '').replace(',', '.')) || 0;
        const typeStr = (cols[3] || '').toLocaleLowerCase('tr');
        const name =
          typeStr.includes('borç') || typeStr.includes('borc') || isNeg
            ? 'Borç Ekle'
            : 'Alacak Ekle';
        if (cleanedAmt > 0) {
          parsed.push({ date, description, amount: cleanedAmt, name });
        }
      });

      if (parsed.length > 0) {
        onImportBakiyeCsv(parsed);
      }
    };
    reader.readAsText(file, 'UTF-8');
    ev.target.value = '';
  };

  const canModify = (entry: LedgerEntry) => {
    if (isManager) return true;
    const reg = registers.find((r) => r.id === entry.kasaId);
    if (!reg || reg.type !== 'saha') return false;
    return entry.createdById === activeUser.id && !isTransferEntry(entry);
  };

  const netSign = totals.net > 0 ? '+' : totals.net < 0 ? '-' : '';

  return (
    <div className="space-y-3">
      {/* Filtre Paneli */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              {isBalanceMode
                ? 'Cari Bakiye Takibi (Kartsız Müşteri Defteri)'
                : 'Genel Arama (Tüm Tahsilat ve İşlemler)'}
            </h2>
            <p className="text-xs text-slate-500">
              {isBalanceMode
                ? 'Müşteri adını 2+ harf yazarak seçin. Tahsilatlar eksi (-), satış/borç kayıtları artı (+) olarak hesaplanır.'
                : 'Saha ve merkez kasalarındaki tüm tahsilat, ödeme, gider ve banka kayıtlarını arayın.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isBalanceMode && isManager && onImportBakiyeCsv && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                <Upload className="h-3.5 w-3.5" />
                CSV Yükle
                <input
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={handleCsvUpload}
                />
              </label>
            )}
            <button
              type="button"
              onClick={onToggleShowCheckboxes}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                showCheckboxes
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {showCheckboxes ? 'İşaret Kutuları: Açık' : 'İşaret Kutuları: Kapalı'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-[220px]">
            <label className="mb-1 block text-xs font-medium text-slate-600">
              {isBalanceMode ? 'Müşteri / Açıklama (2+ karakter öneri)' : 'Kelime, İsim, Banka veya Tutar'}
            </label>
            <AutocompleteInput
              value={query}
              onChange={setQuery}
              suggestions={suggestions}
              placeholder={
                isBalanceMode
                  ? 'Örn: Efe Yılmaz...'
                  : 'Örn: garanti, ahmet, 500...'
              }
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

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

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">İşlem Türü</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
            >
              <option value="">Tümü</option>
              {OPERATIONS.filter((o) => o.id !== 'kasa-transferi').map((o) => (
                <option key={o.id} value={o.name}>
                  {o.name}
                </option>
              ))}
              {!isBalanceMode && (
                <>
                  <option value="Kasa Transferi (Gelen)">Kasa Transferi (Gelen)</option>
                  <option value="Kasa Transferi (Giden)">Kasa Transferi (Giden)</option>
                </>
              )}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Kasa</label>
            <select
              value={registerFilter}
              onChange={(e) => setRegisterFilter(e.target.value)}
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

          {showCheckboxes && (
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">İşaret Kutusu</label>
              <select
                value={checkFilter}
                onChange={(e) => setCheckFilter(e.target.value)}
                className="h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              >
                <option value="hepsi">Hepsi</option>
                <option value="siyah_bos">Siyah Boş</option>
                <option value="siyah_isaretli">Siyah İşaretli</option>
                <option value="mavi_bos">Mavi Boş</option>
                <option value="mavi_isaretli">Mavi İşaretli</option>
                <option value="kirmizi_bos">Kırmızı Boş</option>
                <option value="kirmizi_isaretli">Kırmızı İşaretli</option>
                <option value="hicbiri">Hiçbiri İşaretsiz</option>
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={clearFilters}
            className="h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Temizle
          </button>
        </div>
      </div>

      {/* Özet & Cari Bakiye Toplamı Şeridi */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span className="font-semibold text-slate-700">
              {filtered.length} kayıt bulundu
            </span>
            <span className="text-slate-300">|</span>
            <span className="font-mono-num text-xs font-semibold text-emerald-700">
              + {formatMoney(totals.plus)}
            </span>
            <span className="font-mono-num text-xs font-semibold text-rose-700">
              - {formatMoney(totals.minus)}
            </span>
            <span
              className={`font-mono-num text-sm font-bold ${
                totals.net > 0
                  ? isBalanceMode
                    ? 'text-indigo-700'
                    : 'text-emerald-700'
                  : totals.net < 0
                  ? 'text-rose-700'
                  : 'text-slate-900'
              }`}
            >
              {isBalanceMode ? 'Net Cari Bakiye:' : 'Net Toplam:'}{' '}
              {netSign} {formatMoney(Math.abs(totals.net))}
            </span>
          </div>

          {Object.keys(totals.byName).length > 0 && (
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {showBreakdown ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              Kalem Özeti
            </button>
          )}
        </div>

        {showBreakdown && Object.keys(totals.byName).length > 0 && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap gap-2">
            {Object.entries(totals.byName).map(([name, info]) => (
              <div
                key={name}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
              >
                <span className="text-slate-600">{name}: </span>
                <span className="font-mono-num font-bold text-slate-900">
                  {info.sign} {formatMoney(info.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Sonuç Tablosu */}
      <TransactionsTable
        entries={filtered}
        registers={registers}
        showCheckboxes={showCheckboxes}
        invertedSigns={isBalanceMode}
        showRegisterTag
        canEdit={canModify}
        canDelete={canModify}
        canCheck={isManager}
        onToggleCheck={onToggleCheck}
        onOpenReceipt={onOpenReceipt}
        onEdit={onEdit}
        onDelete={onDelete}
        emptyMessage="Arama kriterine uyan kayıt bulunamadı."
      />
    </div>
  );
};
