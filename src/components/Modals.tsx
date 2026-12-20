import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { AppUser, CashRegister, LedgerEntry } from '../types';
import {
  calculateRegisterSummary,
  formatAmountInputLive,
  formatDateTr,
  formatMoney,
  numberToInputDisplay,
  parseAmountInput,
} from '../utils/ledger';

/* ================= SAHA NAKİT TESLİM AL & KASAYI BOŞALT MODAL ================= */
interface DeliveryModalProps {
  sourceRegister: CashRegister;
  registers: CashRegister[];
  entries: LedgerEntry[];
  onClose: () => void;
  onConfirm: (payload: {
    sourceKasaId: string;
    targetKasaId: string;
    amount: number;
    description: string;
    archiveAfter: boolean;
  }) => void;
}

export const DeliveryModal: React.FC<DeliveryModalProps> = ({
  sourceRegister,
  registers,
  entries,
  onClose,
  onConfirm,
}) => {
  const summary = calculateRegisterSummary(sourceRegister, entries);
  const targets = registers.filter((r) => r.active && r.id !== sourceRegister.id);
  const defaultTarget = targets.find((r) => r.type === 'ana') || targets[0];

  const [targetKasaId, setTargetKasaId] = useState(defaultTarget?.id || '');
  const [amountStr, setAmountStr] = useState(
    numberToInputDisplay(Math.max(0, Number(summary.netCash.toFixed(2))))
  );
  const [description, setDescription] = useState(
    `Saha teslimi: ${sourceRegister.name} → ${defaultTarget?.name || 'Ana Kasa'}`
  );
  const [archiveAfter, setArchiveAfter] = useState(true);

  const handleConfirm = () => {
    const val = parseAmountInput(amountStr);
    if (isNaN(val) || val < 0 || !targetKasaId) return;
    onConfirm({
      sourceKasaId: sourceRegister.id,
      targetKasaId,
      amount: val,
      description: description.trim() || `Saha teslimi: ${sourceRegister.name}`,
      archiveAfter,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            Saha Nakit Teslim Al &amp; Kasayı Boşalt
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="my-4 rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5 text-xs">
          <div className="font-bold text-slate-900 text-sm">{sourceRegister.name}</div>
          <div className="flex justify-between">
            <span className="text-slate-600">Aktif İşlem:</span>
            <span className="font-mono-num font-semibold">{summary.entryCount} adet</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">+ Nakit Giriş (Tahsilat):</span>
            <span className="font-mono-num font-semibold text-emerald-700">
              {formatMoney(summary.cashIn)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">- Nakit Gider:</span>
            <span className="font-mono-num font-semibold text-rose-700">
              {formatMoney(summary.cashOut)}
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-slate-200 text-sm font-bold text-emerald-800">
            <span>Teslim Alınacak Net Nakit:</span>
            <span className="font-mono-num">{formatMoney(summary.netCash)}</span>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Paranın Gireceği Kasa
            </label>
            <select
              value={targetKasaId}
              onChange={(e) => setTargetKasaId(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Teslim Alınan Tutar (₺)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => setAmountStr(formatAmountInputLive(e.target.value))}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 font-mono-num text-sm font-bold"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">Açıklama</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-900 cursor-pointer">
            <input
              type="checkbox"
              checked={archiveAfter}
              onChange={(e) => setArchiveAfter(e.target.checked)}
              className="accent-amber-600"
            />
            <span>
              Teslim sonrası personel kasasını boşalt (aktif işlemleri Arşive al, kasa 0,00 ₺ ile başlasın)
            </span>
          </label>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 rounded-lg bg-amber-600 py-2.5 text-sm font-bold text-white hover:bg-amber-700"
          >
            Teslim Al ve Tamamla
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Vazgeç
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= MAKBUZ & BELGE MODAL ================= */
interface ReceiptModalProps {
  entry: LedgerEntry;
  businessName: string;
  registers: CashRegister[];
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  entry,
  businessName,
  registers,
  onClose,
}) => {
  const [zoomPhoto, setZoomPhoto] = useState<string | null>(null);
  const kasaName = registers.find((r) => r.id === entry.kasaId)?.name || 'Kasa';

  const getTitle = () => {
    const lower = entry.name.toLocaleLowerCase('tr');
    if (lower.includes('tahsilat') || entry.effect === 'gelir') return 'TAHSİLAT MAKBUZU';
    if (lower.includes('ödeme') || lower.includes('gider') || entry.effect === 'gider')
      return 'TEDİYE MAKBUZU';
    if (entry.effect === 'transfer') return 'TRANSFER MAKBUZU';
    return 'İŞLEM MAKBUZU';
  };

  const handlePrint = (mode: 'a4' | '80mm') => {
    document.body.classList.add('printing-receipt');
    document.body.classList.toggle('print-80mm', mode === '80mm');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-receipt', 'print-80mm');
    }, 300);
  };

  return (
    <div
      className="receipt-print-portal fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="no-print flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-sm font-bold text-slate-900">Makbuz &amp; Belge</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Printable Paper */}
        <div className="my-4 rounded-lg border-2 border-dashed border-slate-400 bg-white p-4 text-sm">
          <div className="text-center border-b border-slate-300 pb-2 mb-2">
            <div className="text-xs font-semibold text-slate-500">{businessName}</div>
            <div className="text-base font-bold text-slate-900">{getTitle()}</div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Tarih:</span>
              <strong className="font-mono-num">{formatDateTr(entry.date)}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Kasa:</span>
              <strong>{kasaName}</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">İşlem Türü:</span>
              <strong>{entry.name}</strong>
            </div>
            {(entry.bank || entry.targetBank) && (
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Banka:</span>
                <strong>
                  {entry.targetBank ? `${entry.bank} → ${entry.targetBank}` : entry.bank}
                </strong>
              </div>
            )}
            <div className="flex justify-between py-1 border-b border-slate-100">
              <span className="text-slate-500">Personel:</span>
              <strong>{entry.createdByName}</strong>
            </div>
            <div className="flex justify-between gap-4 py-1 border-b border-slate-100">
              <span className="text-slate-500">Açıklama:</span>
              <strong className="text-right">{entry.description || '-'}</strong>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between rounded bg-slate-100 px-3 py-2 font-bold text-slate-900">
            <span>TUTAR</span>
            <span className="font-mono-num text-base">{formatMoney(entry.amount)}</span>
          </div>
        </div>

        {/* Attached Photos */}
        {entry.receiptPhotos && entry.receiptPhotos.length > 0 && (
          <div className="no-print mb-4">
            <div className="mb-1.5 text-xs font-semibold text-slate-600">
              Ekli Belgeler ({entry.receiptPhotos.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {entry.receiptPhotos.map((src, i) => (
                <img
                  key={i}
                  src={src}
                  alt={`Belge ${i + 1}`}
                  onClick={() => setZoomPhoto(src)}
                  className="h-16 w-20 cursor-pointer rounded border border-slate-200 object-cover hover:opacity-85"
                />
              ))}
            </div>
          </div>
        )}

        <div className="no-print flex gap-2">
          <button
            type="button"
            onClick={() => handlePrint('80mm')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            80mm Yazdır
          </button>
          <button
            type="button"
            onClick={() => handlePrint('a4')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            A4 Yazdır / PDF
          </button>
        </div>
      </div>

      {zoomPhoto && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
          onClick={() => setZoomPhoto(null)}
        >
          <img
            src={zoomPhoto}
            alt="Belge Tam Ekran"
            className="max-h-[90vh] max-w-[92vw] rounded-lg border border-white/20"
          />
        </div>
      )}
    </div>
  );
};

/* ================= KULLANICI GEÇİŞ ŞİFRE MODAL ================= */
interface PinModalProps {
  targetUser: AppUser;
  onCancel: () => void;
  onSuccess: () => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  targetUser,
  onCancel,
  onSuccess,
}) => {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === targetUser.pin) {
      onSuccess();
    } else {
      setErr('Hatalı şifre. Tekrar deneyin.');
      setPin('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onCancel()}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {targetUser.name} Girişi
          </h3>
          <button type="button" onClick={onCancel} className="text-slate-400">
            <X className="h-4 w-4" />
          </button>
        </div>
        <input
          type="password"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setErr('');
          }}
          placeholder="Şifreyi girin..."
          autoFocus
          className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-mono-num"
        />
        {err && <div className="text-xs font-semibold text-rose-600">{err}</div>}
        <button
          type="submit"
          className="w-full rounded-lg bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Giriş Yap
        </button>
      </form>
    </div>
  );
};
