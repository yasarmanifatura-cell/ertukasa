import React, { useState } from 'react';
import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { AppSettings, AppUser, CashRegister, LedgerEntry } from '../types';
import {
  calculateRegisterSummary,
  formatDateTr,
  formatMoney,
} from '../utils/ledger';

interface SettingsViewProps {
  settings: AppSettings;
  users: AppUser[];
  activeUser: AppUser;
  registers: CashRegister[];
  entries: LedgerEntry[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onAddRegister: (name: string, assignedUserIds: string[]) => void;
  onRenameRegister: (id: string, name: string) => void;
  onToggleRegisterActive: (id: string) => void;
  onToggleRegisterUser: (regId: string, userId: string) => void;
  onAddUser: (name: string, role: 'yonetici' | 'saha', pin: string) => void;
  onUpdateUserPin: (userId: string, pin: string) => void;
  onDeleteUser: (userId: string) => void;
  onExportCsv: () => void;
  onDownloadBackup: () => void;
  onRestoreBackup: (file: File) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  users,
  activeUser,
  registers,
  entries,
  onUpdateSettings,
  onAddRegister,
  onRenameRegister,
  onToggleRegisterActive,
  onToggleRegisterUser,
  onAddUser,
  onUpdateUserPin,
  onDeleteUser,
  onExportCsv,
  onDownloadBackup,
  onRestoreBackup,
}) => {
  const isManager = activeUser.role === 'yonetici';
  const [bizName, setBizName] = useState(settings.businessName);
  const [newKasaName, setNewKasaName] = useState('');
  const [newKasaUsers, setNewKasaUsers] = useState<string[]>([]);
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<'saha' | 'yonetici'>('saha');
  const [newUserPin, setNewUserPin] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  if (!isManager) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Ayarlar ve kasa yönetimi yalnızca Yönetici hesabı tarafından düzenlenebilir.
      </div>
    );
  }

  const handleAddKasa = () => {
    const trimmed = newKasaName.trim();
    if (!trimmed) return;
    onAddRegister(trimmed, newKasaUsers);
    setNewKasaName('');
    setNewKasaUsers([]);
  };

  const handleAddUser = () => {
    const trimmed = newUserName.trim();
    if (!trimmed) return;
    onAddUser(trimmed, newUserRole, newUserPin.trim() || '0000');
    setNewUserName('');
    setNewUserPin('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* İşletme ve Görünüm Ayarları */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Genel Ayarlar</h2>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            İşletme Adı (Makbuz ve Başlıkta Görünür)
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => onUpdateSettings({ businessName: bizName.trim() || 'KasaDefteri' })}
              className="h-9 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Kaydet
            </button>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
            <div>
              <div className="text-sm font-medium text-slate-800">
                3 İşaret Kutusunu Göster
              </div>
              <div className="text-xs text-slate-500">
                Başka muhasebe programına işlenenleri Siyah / Mavi / Kırmızı kutu ile işaretleme
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showCheckboxes}
              onChange={(e) => onUpdateSettings({ showCheckboxes: e.target.checked })}
              className="h-4 w-4 accent-slate-900"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
            <div>
              <div className="text-sm font-medium text-slate-800">
                Kullanıcı Geçişinde Şifre Sor
              </div>
              <div className="text-xs text-slate-500">
                Saha personeli ile yönetici arasında geçiş yaparken PIN ister
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.requirePinOnSwitch}
              onChange={(e) =>
                onUpdateSettings({ requirePinOnSwitch: e.target.checked })
              }
              className="h-4 w-4 accent-slate-900"
            />
          </label>
        </div>

        {/* Excel & Yedekleme */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-xs font-semibold text-slate-600">Dışa Aktarım ve Yedek</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Excel (CSV) İndir
            </button>
            <button
              type="button"
              onClick={onDownloadBackup}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" />
              Tam Yedek İndir (.json)
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5" />
              Yedek Yükle
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onRestoreBackup(f);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      </div>

      {/* Kullanıcı / Personel Yönetimi */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Kullanıcı &amp; Personel</h2>

        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            placeholder="Personel Adı (Örn: Mehmet)"
            className="h-9 flex-1 min-w-[140px] rounded-lg border border-slate-300 px-3 text-sm"
          />
          <select
            value={newUserRole}
            onChange={(e) => setNewUserRole(e.target.value as 'saha' | 'yonetici')}
            className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
          >
            <option value="saha">Saha Personeli</option>
            <option value="yonetici">Yönetici</option>
          </select>
          <input
            type="text"
            value={newUserPin}
            onChange={(e) => setNewUserPin(e.target.value)}
            placeholder="Şifre (0000)"
            className="h-9 w-24 rounded-lg border border-slate-300 px-2.5 text-sm font-mono-num"
          />
          <button
            type="button"
            onClick={handleAddUser}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Ekle
          </button>
        </div>

        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm"
            >
              <div>
                <span className="font-semibold text-slate-900">{u.name}</span>
                <span className="ml-2 text-xs text-slate-500">
                  {u.role === 'yonetici' ? 'Yönetici (Tam Yetki)' : 'Saha Personeli'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">
                  PIN:
                  <input
                    type="text"
                    value={u.pin}
                    onChange={(e) => onUpdateUserPin(u.id, e.target.value)}
                    className="ml-1 w-16 rounded border border-slate-200 px-1.5 py-0.5 font-mono-num text-xs text-slate-800"
                  />
                </label>
                {u.id !== activeUser.id && (
                  <button
                    type="button"
                    onClick={() => onDeleteUser(u.id)}
                    className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                    title="Kullanıcıyı Sil"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Kasa Yönetimi (Tam Genişlik) */}
      <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">Kasalar &amp; Saha Atamaları</h2>

        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <input
            type="text"
            value={newKasaName}
            onChange={(e) => setNewKasaName(e.target.value)}
            placeholder="Yeni Saha Kasası Adı (Örn: Kasa 19 / Araç 2)"
            className="h-9 flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-3 text-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            {users
              .filter((u) => u.role === 'saha')
              .map((u) => (
                <label
                  key={u.id}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700"
                >
                  <input
                    type="checkbox"
                    checked={newKasaUsers.includes(u.id)}
                    onChange={(e) =>
                      setNewKasaUsers((prev) =>
                        e.target.checked
                          ? [...prev, u.id]
                          : prev.filter((id) => id !== u.id)
                      )
                    }
                  />
                  {u.name}
                </label>
              ))}
          </div>
          <button
            type="button"
            onClick={handleAddKasa}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Saha Kasası Aç
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {registers.map((reg) => {
            const sum = calculateRegisterSummary(reg, entries);
            return (
              <div
                key={reg.id}
                className={`rounded-lg border p-3.5 ${
                  reg.active ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    {renamingId === reg.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && renameValue.trim()) {
                              onRenameRegister(reg.id, renameValue.trim());
                              setRenamingId(null);
                            }
                            if (e.key === 'Escape') setRenamingId(null);
                          }}
                          autoFocus
                          className="h-8 rounded border border-slate-300 px-2 text-sm font-semibold text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (renameValue.trim()) {
                              onRenameRegister(reg.id, renameValue.trim());
                              setRenamingId(null);
                            }
                          }}
                          className="rounded bg-slate-900 px-2 py-1 text-xs font-semibold text-white"
                        >
                          Kaydet
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="text-sm font-bold text-slate-900">{reg.name}</div>
                        <div className="text-xs text-slate-500">
                          {reg.type === 'ana' ? 'Merkez Kasa' : 'Saha Kasası'} · Net Nakit:{' '}
                          <span className="font-mono-num font-semibold text-slate-800">
                            {formatMoney(sum.netCash)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {renamingId !== reg.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(reg.id);
                          setRenameValue(reg.name);
                        }}
                        className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Ad Değiştir
                      </button>
                    )}
                    {reg.type !== 'ana' && (
                      <button
                        type="button"
                        onClick={() => onToggleRegisterActive(reg.id)}
                        className="rounded border border-slate-200 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {reg.active ? 'Pasife Al' : 'Aktif Et'}
                      </button>
                    )}
                  </div>
                </div>

                {reg.type === 'saha' && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex flex-wrap gap-3">
                    {users
                      .filter((u) => u.role === 'saha')
                      .map((u) => (
                        <label
                          key={u.id}
                          className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={reg.assignedUserIds.includes(u.id)}
                            onChange={() => onToggleRegisterUser(reg.id, u.id)}
                          />
                          {u.name}
                        </label>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
