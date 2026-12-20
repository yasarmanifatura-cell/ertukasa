/* ================= TARİH & GÜVENLİK YARDIMCILARI ================= */
function bugunYerelIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const g = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${g}`;
}
const bugunIso = bugunYerelIso();

function htmlKacis(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

/* ================= ÇOKLU FİRMA & VERİ DEPOSU (SAAS HAZIR MODEL) ================= */
const DEPO_ANAHTARLARI = {
  firmalar: 'patronKasaTaslakFirmalar_v1',
  aktifFirma: 'patronKasaTaslakAktifFirma_v1',
  kullanicilar: 'patronKasaTaslakKullanicilar_v1',
  aktifKul: 'patronKasaTaslakAktifKul_v1',
  kasalar: 'patronKasaTaslakKasalar_v1',
  aktifKasa: 'patronKasaTaslakAktifKasa_v1',
  devirler: 'patronKasaTaslakDevirler_v1',
  eskiDevir: 'patronKasaTaslakDevir_v1',
  kayitlar: 'patronKasaTaslak_v1',
  arsiv: 'patronKasaTaslakArsiv_v1',
  log: 'patronKasaTaslakLog_v1'
};

const VARSAYILAN_FIRMA_ID = 'firma_1';
const VARSAYILAN_FIRMALAR = [
  { id: VARSAYILAN_FIRMA_ID, ad: 'Yaşar Manifatura', aktif: true, olusturmaTarihi: bugunIso }
];

function varsayilanYoneticiOlustur(firmaId, kullaniciId = 1) {
  return {
    id: kullaniciId,
    firmaId: firmaId,
    adSoyad: 'Yönetici (Tüm Alanlar)',
    kullaniciAdi: 'yonetici',
    sifre: '1234',
    rol: 'Yönetici',
    yetkiler: {
      tumKasaGor: true,
      islemYap: true,
      kendiDuzelt: true,
      kendiSil: true,
      baskasiDuzelt: true,
      baskasiSil: true,
      kutuIsaretle: true,
      arsivGor: true,
      gunuDevret: true,
      logGor: true,
      excelYedek: true,
      kullaniciYonet: true
    }
  };
}

function guvenliJsonOku(anahtar, varsayilan) {
  try {
    const ham = localStorage.getItem(anahtar);
    if (!ham) return varsayilan;
    const parsed = JSON.parse(ham);
    return parsed == null ? varsayilan : parsed;
  } catch (e) {
    return varsayilan;
  }
}

let firmalar = guvenliJsonOku(DEPO_ANAHTARLARI.firmalar, null);
let aktifFirmaId = localStorage.getItem(DEPO_ANAHTARLARI.aktifFirma) || VARSAYILAN_FIRMA_ID;
let kullanicilar = guvenliJsonOku(DEPO_ANAHTARLARI.kullanicilar, null);
let aktifKullaniciId = guvenliJsonOku(DEPO_ANAHTARLARI.aktifKul, null);
let kasalar = guvenliJsonOku(DEPO_ANAHTARLARI.kasalar, null);
let devirler = guvenliJsonOku(DEPO_ANAHTARLARI.devirler, null);
let kayitlar = guvenliJsonOku(DEPO_ANAHTARLARI.kayitlar, []);
let arsivGunleri = guvenliJsonOku(DEPO_ANAHTARLARI.arsiv, []);
let hareketKayitlari = guvenliJsonOku(DEPO_ANAHTARLARI.log, []);
let aktifKasaId = null;

function anaKasaIdFor(firmaId) {
  return firmaId === VARSAYILAN_FIRMA_ID ? 'ana' : ('ana_' + firmaId);
}

function verileriDogrula() {
  if (!Array.isArray(firmalar) || firmalar.length === 0) {
    firmalar = JSON.parse(JSON.stringify(VARSAYILAN_FIRMALAR));
  }
  firmalar.forEach(f => { if (f.aktif === undefined) f.aktif = true; });
  if (!firmalar.some(f => f.id === aktifFirmaId && f.aktif !== false)) {
    const ilkAktif = firmalar.find(f => f.aktif !== false) || firmalar[0];
    aktifFirmaId = ilkAktif.id;
  }

  if (!Array.isArray(kullanicilar) || kullanicilar.length === 0) {
    kullanicilar = [varsayilanYoneticiOlustur(VARSAYILAN_FIRMA_ID, 1)];
  }
  kullanicilar.forEach(u => {
    if (!u.firmaId) u.firmaId = VARSAYILAN_FIRMA_ID;
  });

  if (!devirler || typeof devirler !== 'object') {
    devirler = {};
    devirler['ana'] = parseFloat(localStorage.getItem(DEPO_ANAHTARLARI.eskiDevir)) || 0;
  }

  if (!Array.isArray(kasalar)) kasalar = [];
  kasalar.forEach(k => {
    if (!k.firmaId) k.firmaId = VARSAYILAN_FIRMA_ID;
    if (!Array.isArray(k.yetkiliIds)) k.yetkiliIds = [];
    if (k.aktif === undefined) k.aktif = true;
    if (!k.tur) k.tur = (k.id === anaKasaIdFor(k.firmaId) || k.id === 'ana') ? 'ana' : 'saha';
  });

  firmalar.forEach(f => {
    const firmaKul = kullanicilar.filter(u => u.firmaId === f.id);
    if (firmaKul.length === 0) {
      kullanicilar.push(varsayilanYoneticiOlustur(f.id, Date.now() + Math.floor(Math.random() * 1000)));
    }
    const anaId = anaKasaIdFor(f.id);
    if (!kasalar.some(k => k.firmaId === f.id && k.tur === 'ana')) {
      const yIds = kullanicilar.filter(u => u.firmaId === f.id && u.yetkiler?.tumKasaGor).map(u => u.id);
      kasalar.unshift({ id: anaId, firmaId: f.id, ad: 'Ana Kasa', tur: 'ana', aktif: true, yetkiliIds: yIds });
    }
  });

  kayitlar.forEach(k => {
    if (!k.firmaId) {
      const ks = kasalar.find(x => x.id === k.kasaId);
      k.firmaId = ks ? ks.firmaId : VARSAYILAN_FIRMA_ID;
    }
    if (!k.kasaId) k.kasaId = anaKasaIdFor(k.firmaId);
  });

  arsivGunleri.forEach(g => {
    if (!g.firmaId) {
      const ks = kasalar.find(x => x.id === g.kasaId);
      g.firmaId = ks ? ks.firmaId : VARSAYILAN_FIRMA_ID;
    }
    if (!g.kasaId) g.kasaId = anaKasaIdFor(g.firmaId);
    (g.kayitlar || []).forEach(k => {
      if (!k.firmaId) k.firmaId = g.firmaId;
      if (!k.kasaId) k.kasaId = g.kasaId;
    });
  });

  hareketKayitlari.forEach(h => {
    if (!h.firmaId) h.firmaId = VARSAYILAN_FIRMA_ID;
  });
}
verileriDogrula();

function aktifFirmaGetir() {
  return firmalar.find(f => f.id === aktifFirmaId) || firmalar[0];
}
function firmaKullanicilari() {
  return kullanicilar.filter(u => u.firmaId === aktifFirmaId);
}
function firmaKasalari() {
  return kasalar.filter(k => k.firmaId === aktifFirmaId);
}
function firmaKayitlari() {
  return kayitlar.filter(k => k.firmaId === aktifFirmaId);
}
function firmaArsivleri() {
  return arsivGunleri.filter(g => g.firmaId === aktifFirmaId);
}
function firmaHareketleri() {
  return hareketKayitlari.filter(h => h.firmaId === aktifFirmaId);
}

let seciliTur = 'gelir';
let seciliAd = 'Nakit Tahsilat';
let bankaModu = 'hayir';
let duzenlenenId = null;
let duzenlenenKulId = null;
let teslimKaynakKasaId = null;
let sadeceIslenmeyenler = false;
let kalemKapsami = 'aktif';
let geciciMakbuzFotolar = [];

const bankaSelect = document.getElementById('bankaSecim');
const hedefBankaSelect = document.getElementById('hedefBankaSecim');

document.getElementById('tarih').value = bugunIso;
document.getElementById('kalemBasTarih').value = bugunIso;
document.getElementById('kalemBitTarih').value = bugunIso;

/* ================= FOTOĞRAF SIKIŞTIRMA & TAM EKRAN ZOOM ================= */
function resmiKucultVeOku(dosya, maxGenislik = 1000, kalite = 0.72) {
  return new Promise((resolve, reject) => {
    const okuyucu = new FileReader();
    okuyucu.onload = function(ev) {
      const img = new Image();
      img.onload = function() {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxGenislik) {
          h = Math.round((h * maxGenislik) / w);
          w = maxGenislik;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', kalite));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    okuyucu.onerror = reject;
    okuyucu.readAsDataURL(dosya);
  });
}

async function makbuzFotoSecildi(event) {
  const dosyalar = Array.from(event.target.files || []);
  if (!dosyalar.length) return;
  for (const dosya of dosyalar) {
    try {
      const sikistirilmis = await resmiKucultVeOku(dosya, 1000, 0.72);
      geciciMakbuzFotolar.push(sikistirilmis);
    } catch (err) {
      console.warn('Fotoğraf okunamadı', err);
    }
  }
  makbuzOnizlemeGuncelle();
  event.target.value = '';
}

function makbuzOnizlemeGuncelle() {
  const kutu = document.getElementById('fotoOnizlemeKutu');
  if (!kutu) return;
  if (geciciMakbuzFotolar.length === 0) {
    kutu.style.display = 'none';
    kutu.innerHTML = '';
    return;
  }
  kutu.style.display = 'inline-flex';
  kutu.innerHTML = geciciMakbuzFotolar.map((src, i) => `
    <div style="position:relative; display:inline-block; margin-right:4px;">
      <img src="${src}" style="width:30px; height:30px; object-fit:cover; border-radius:4px; cursor:pointer;" onclick="tamEkranFotoAc(this.src)" title="Büyüt">
      <button type="button" onclick="makbuzFotoKaldir(${i})" style="position:absolute; top:-6px; right:-6px; background:#c62828; color:#fff; border:none; border-radius:50%; width:16px; height:16px; font-size:10px; cursor:pointer;">✖</button>
    </div>
  `).join('') + `<span style="font-size:11.5px; font-weight:bold; color:#1b5e20; align-self:center;">${geciciMakbuzFotolar.length} adet</span>`;
}

function makbuzFotoKaldir(index) {
  geciciMakbuzFotolar.splice(index, 1);
  makbuzOnizlemeGuncelle();
}

function makbuzFotoTemizle() {
  geciciMakbuzFotolar = [];
  makbuzOnizlemeGuncelle();
  const cam = document.getElementById('makbuzKameraInput');
  const gal = document.getElementById('makbuzGaleriInput');
  if (cam) cam.value = '';
  if (gal) gal.value = '';
}

let fotoZoomOlcek = 1, fotoPanX = 0, fotoPanY = 0;
let fotoSurukleniyor = false, surukleBasX = 0, surukleBasY = 0;

function fotoTransformUygula() {
  const img = document.getElementById('tamEkranFotoImg');
  if (!img) return;
  img.style.transform = `translate(${fotoPanX}px, ${fotoPanY}px) scale(${fotoZoomOlcek})`;
  const oranEl = document.getElementById('fotoZoomOran');
  if (oranEl) oranEl.innerText = Math.round(fotoZoomOlcek * 100) + '%';
  const alan = document.getElementById('tamEkranFotoAlan');
  if (alan) alan.style.cursor = fotoZoomOlcek > 1 ? (fotoSurukleniyor ? 'grabbing' : 'grab') : 'default';
}

function fotoZoomSifirla() {
  fotoZoomOlcek = 1;
  fotoPanX = 0;
  fotoPanY = 0;
  fotoTransformUygula();
}

function fotoZoomDegistir(fark, merkezX = null, merkezY = null) {
  const eskiOlcek = fotoZoomOlcek;
  const yeniOlcek = Math.min(6, Math.max(0.5, Number((eskiOlcek + fark).toFixed(2))));
  if (yeniOlcek === eskiOlcek) return;
  if (merkezX !== null && merkezY !== null) {
    const oran = yeniOlcek / eskiOlcek;
    fotoPanX = merkezX - (merkezX - fotoPanX) * oran;
    fotoPanY = merkezY - (merkezY - fotoPanY) * oran;
  }
  fotoZoomOlcek = yeniOlcek;
  if (fotoZoomOlcek <= 1) { fotoPanX = 0; fotoPanY = 0; }
  fotoTransformUygula();
}

(function fotoZoomDinleyicileriKur() {
  const modal = document.getElementById('tamEkranFotoModal');
  const alan = document.getElementById('tamEkranFotoAlan');
  const img = document.getElementById('tamEkranFotoImg');
  if (!modal || !alan || !img) return;

  modal.addEventListener('wheel', function(e) {
    if (modal.style.display !== 'flex') return;
    e.preventDefault();
    const rect = img.getBoundingClientRect();
    const fareOfsetX = e.clientX - (rect.left + rect.width / 2);
    const fareOfsetY = e.clientY - (rect.top + rect.height / 2);
    fotoZoomDegistir(e.deltaY < 0 ? 0.25 : -0.25, fareOfsetX, fareOfsetY);
  }, { passive: false });

  img.addEventListener('mousedown', function(e) {
    if (fotoZoomOlcek <= 1) return;
    e.preventDefault();
    fotoSurukleniyor = true;
    surukleBasX = e.clientX - fotoPanX;
    surukleBasY = e.clientY - fotoPanY;
    fotoTransformUygula();
  });
  window.addEventListener('mousemove', function(e) {
    if (!fotoSurukleniyor) return;
    fotoPanX = e.clientX - surukleBasX;
    fotoPanY = e.clientY - surukleBasY;
    fotoTransformUygula();
  });
  window.addEventListener('mouseup', function() {
    if (!fotoSurukleniyor) return;
    fotoSurukleniyor = false;
    fotoTransformUygula();
  });
  img.addEventListener('dblclick', function(e) {
    e.stopPropagation();
    if (fotoZoomOlcek > 1) fotoZoomSifirla();
    else fotoZoomDegistir(1);
  });
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && modal.style.display === 'flex') tamEkranFotoKapat();
  });
})();

function tamEkranFotoAc(src, dosyaAdi = 'Makbuz.jpg') {
  if (!src) return;
  document.getElementById('tamEkranFotoImg').src = src;
  const link = document.getElementById('tamEkranIndirLink');
  link.href = src;
  link.download = dosyaAdi;
  fotoZoomSifirla();
  document.getElementById('tamEkranFotoModal').style.display = 'flex';
}
function tamEkranFotoKapat() {
  document.getElementById('tamEkranFotoModal').style.display = 'none';
}

/* ================= KULLANICI, YETKİ & OTURUM ================= */
function aktifKullaniciGetir() {
  return firmaKullanicilari().find(u => u.id === aktifKullaniciId) || null;
}

function yetkiVarMi(yetkiAnahtari) {
  const kul = aktifKullaniciGetir();
  if (!kul || !kul.yetkiler) return false;
  return Boolean(kul.yetkiler[yetkiAnahtari]);
}

function hareketEkle(eylem, detay, kasaId) {
  const kul = aktifKullaniciGetir();
  let kid = kasaId;
  if (!kid && detay) {
    const eslesme = /#(\d{10,})/.exec(String(detay || ''));
    if (eslesme) {
      const bul = kayitBulIdIle(Number(eslesme[1]));
      if (bul && bul.kayit) kid = bul.kayit.kasaId;
    }
  }
  const onEk = kid ? `[${kasaAdi(kid)}] ` : '';
  hareketKayitlari.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    firmaId: aktifFirmaId,
    zaman: new Date().toLocaleString('tr-TR'),
    kullaniciId: kul ? kul.id : null,
    kullaniciAdi: kul ? kul.adSoyad : 'Sistem',
    eylem: eylem,
    kasaId: kid || null,
    detay: onEk + (detay || '')
  });
  if (hareketKayitlari.length > 1500) hareketKayitlari = hareketKayitlari.slice(0, 1500);
  try { localStorage.setItem(DEPO_ANAHTARLARI.log, JSON.stringify(hareketKayitlari)); } catch (e) {}
}

function girisSecimListesiniDoldur() {
  const firmaAlani = document.getElementById('girisFirmaAlani');
  const firmaSec = document.getElementById('girisFirmaSec');
  const aktifFirmalar = firmalar.filter(f => f.aktif !== false);
  if (firmaAlani && firmaSec) {
    firmaAlani.style.display = aktifFirmalar.length > 1 ? 'block' : 'none';
    firmaSec.innerHTML = aktifFirmalar.map(f => `<option value="${htmlKacis(f.id)}">${htmlKacis(f.ad)}</option>`).join('');
    firmaSec.value = aktifFirmaId;
  }

  const sec = document.getElementById('girisKullaniciSec');
  sec.innerHTML = '';
  firmaKullanicilari().forEach(u => {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = `${u.adSoyad} (${u.rol})`;
    sec.appendChild(opt);
  });
}

function girisFirmaDegisti() {
  const firmaSec = document.getElementById('girisFirmaSec');
  if (!firmaSec) return;
  aktifFirmaId = firmaSec.value;
  try { localStorage.setItem(DEPO_ANAHTARLARI.aktifFirma, aktifFirmaId); } catch (e) {}
  girisSecimListesiniDoldur();
  document.getElementById('girisSifre').value = '';
  document.getElementById('girisSifre').focus();
}

function girisYap() {
  const secId = parseInt(document.getElementById('girisKullaniciSec').value, 10);
  const sifre = document.getElementById('girisSifre').value;
  const bul = firmaKullanicilari().find(u => u.id === secId);
  if (!bul || bul.sifre !== sifre) {
    alert('Hatalı şifre! Lütfen kontrol edip tekrar deneyin.');
    document.getElementById('girisSifre').select();
    return;
  }
  aktifKullaniciId = bul.id;
  aktifKasaId = null;
  try {
    localStorage.setItem(DEPO_ANAHTARLARI.aktifFirma, aktifFirmaId);
    localStorage.setItem(DEPO_ANAHTARLARI.aktifKul, JSON.stringify(aktifKullaniciId));
  } catch (e) {}
  document.getElementById('girisSifre').value = '';
  hareketEkle('Giriş Yaptı', `${bul.adSoyad} (${bul.rol}) oturum açtı.`);
  ekraniGuncelle();
}

function cikisYap() {
  const kul = aktifKullaniciGetir();
  if (kul) hareketEkle('Çıkış Yaptı', `${kul.adSoyad} oturumu kapattı.`);
  aktifKullaniciId = null;
  aktifKasaId = null;
  localStorage.removeItem(DEPO_ANAHTARLARI.aktifKul);
  ekraniGuncelle();
}

/* ================= ÇOKLU KASA YARDIMCILARI ================= */
function kasaBul(id) { return firmaKasalari().find(k => k.id === id) || null; }
function kasaAdi(id) { const k = kasalar.find(x => x.id === id); return k ? k.ad : 'Silinmiş Kasa'; }
function kasaSorumlusuMu(kasa) {
  const kul = aktifKullaniciGetir();
  return Boolean(kul && kasa && (kasa.yetkiliIds || []).includes(kul.id));
}
function kasaErisimi(kasa) {
  if (!kasa || !aktifKullaniciGetir()) return false;
  return yetkiVarMi('tumKasaGor') || kasaSorumlusuMu(kasa);
}
function kasaOzetGorebilir(kasa) {
  if (!kasa || !kasaErisimi(kasa)) return false;
  return yetkiVarMi('tumKasaGor') || kasa.tur === 'saha';
}
function erisilebilirKasalar() {
  return firmaKasalari().filter(k => k.aktif !== false && kasaErisimi(k));
}
function kasaKayitGorunur(k, kasa) {
  const kul = aktifKullaniciGetir();
  if (!kul || !kasa || !kasaErisimi(kasa)) return false;
  if (kasaOzetGorebilir(kasa)) return true;
  return k.olusturanId === kul.id || k.olusturanKullanici === kul.kullaniciAdi;
}
function devirGetir(id) { return parseFloat(devirler[id]) || 0; }
function devirYaz(id, deger) {
  devirler[id] = Math.round((parseFloat(deger) || 0) * 100) / 100;
  try { localStorage.setItem(DEPO_ANAHTARLARI.devirler, JSON.stringify(devirler)); } catch (e) {}
}

function kayitNakitEtkisi(k) {
  if (!k || k.tur === 'bakiye') return 0;
  const t = parseFloat(k.tutar) || 0;
  if (k.ad === 'Nakit Tahsilat' || k.ad === 'Bankadan Çekilen' || k.ad === 'Kasa Transferi (Gelen)') return t;
  if (k.ad === 'Nakit Ödeme' || k.ad === 'Nakit Gider' || k.ad === 'Bankaya Yatan' || k.ad === 'Kasa Transferi (Giden)') return -t;
  return 0;
}

function kasaNakitHesapla(kasaId) {
  let giren = 0, cikan = 0;
  firmaKayitlari().forEach(k => {
    if (k.kasaId !== kasaId || k.tur === 'bakiye') return;
    const t = parseFloat(k.tutar) || 0;
    if (k.ad === 'Nakit Tahsilat' || k.ad === 'Bankadan Çekilen' || k.ad === 'Kasa Transferi (Gelen)') giren += t;
    if (k.ad === 'Nakit Ödeme' || k.ad === 'Nakit Gider' || k.ad === 'Bankaya Yatan' || k.ad === 'Kasa Transferi (Giden)') cikan += t;
  });
  const devir = devirGetir(kasaId);
  return { devir, giren, cikan, gunSonu: devir + giren - cikan };
}

function kasaSahaOzetiHesapla(kasaId) {
  let nakitTah = 0, visaTah = 0, cekTah = 0, senetTah = 0, nakitGid = 0, visaGid = 0;
  firmaKayitlari().forEach(k => {
    if (k.kasaId !== kasaId) return;
    const t = parseFloat(k.tutar) || 0;
    if (k.ad === 'Nakit Tahsilat') nakitTah += t;
    else if (k.ad === 'Visa Tahsilat' || k.ad === 'Mail Order Tahsilat') visaTah += t;
    else if (k.ad === 'Çek Tahsilat' || k.ad === 'Çek Senet Tahsilat' || k.ad === 'Bankaya Giren Çek Senet Tahsilatı') cekTah += t;
    else if (k.ad === 'Senet Tahsilat') senetTah += t;
    else if (k.ad === 'Nakit Gider' || k.ad === 'Nakit Ödeme') nakitGid += t;
    else if (k.ad === 'Visa Gider' || k.ad === 'Visa Ödeme' || k.ad === 'Visa Ödemeleri' || k.ad === 'Visa Gider/Ödeme') visaGid += t;
  });
  const nakit = kasaNakitHesapla(kasaId);
  return {
    ...nakit,
    nakitTah,
    visaTah,
    cekTah,
    senetTah,
    nakitGid,
    visaGid,
    toplamMasraf: nakitGid + visaGid,
    toplamTahsilat: nakitTah + visaTah + cekTah + senetTah
  };
}

function kasaSatiriHtml(k) {
  if (!k.kasaId) return '';
  let metin = htmlKacis(kasaAdi(k.kasaId));
  if (k.ad === 'Kasa Transferi (Giden)') metin = `${htmlKacis(kasaAdi(k.kasaId))} ➔ ${htmlKacis(kasaAdi(k.hedef_kasa))}`;
  if (k.ad === 'Kasa Transferi (Gelen)') metin = `${htmlKacis(kasaAdi(k.kaynak_kasa))} ➔ ${htmlKacis(kasaAdi(k.kasaId))}`;
  return `<div class="dekont-satir"><span>Kasa:</span><strong>${metin}</strong></div>`;
}

function kasaSec(id) {
  const kasa = kasaBul(id);
  if (!kasa || !kasaErisimi(kasa)) return;
  if (duzenlenenId) duzenlemeIptal();
  aktifKasaId = id;
  try { localStorage.setItem(DEPO_ANAHTARLARI.aktifKasa + '_' + aktifFirmaId, id); } catch (e) {}
  ekraniGuncelle();
  const chip = document.querySelector('#kasaCubugu .kasa-btn.aktif');
  if (chip) chip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
}

function kasaCubugunuCiz(liste) {
  const el = document.getElementById('kasaCubugu');
  if (!el) return;
  const kasa = kasaBul(aktifKasaId);
  const yoneticiSaha = Boolean(kasa && kasa.tur === 'saha' && yetkiVarMi('tumKasaGor'));
  const sorumlular = kasa && kasa.tur === 'saha'
    ? (kasa.yetkiliIds || []).map(id => (firmaKullanicilari().find(u => u.id === id) || {}).adSoyad).filter(Boolean).join(', ')
    : '';

  const butonlarHtml = '<div class="kasa-butonlar-scroll"><span class="kasa-etiket">📦 KASA:</span>' + liste.filter(k => {
    const nakit = kasaNakitHesapla(k.id);
    const aktifIslemVar = firmaKayitlari().some(x => x.kasaId === k.id);
    return k.id === aktifKasaId || k.tur === 'ana' || Math.abs(nakit.gunSonu) > 0.005 || aktifIslemVar;
  }).map(k => {
    const bakiye = kasaOzetGorebilir(k)
      ? `<span class="kasa-bakiye">${paraFormat(kasaNakitHesapla(k.id).gunSonu)}</span>`
      : '';
    return `<button type="button" class="kasa-btn ${k.tur === 'saha' ? 'saha' : ''} ${k.id === aktifKasaId ? 'aktif' : ''}" onclick="kasaSec('${k.id}')">${k.tur === 'saha' ? '🚚' : '🏦'} ${htmlKacis(k.ad)}${bakiye}</button>`;
  }).join('') + '</div>';

  const sorumluHtml = sorumlular
    ? `<span class="kasa-sorumlu-etiket saha">👤 Sorumlu: ${htmlKacis(sorumlular)}</span>`
    : '';
  const teslimHtml = yoneticiSaha
    ? `<button type="button" class="teslim-al-btn" onclick="teslimModalAc('${kasa.id}')">🤝 Teslim Al &amp; Arşivle</button>`
    : '';
  const sagHtml = (sorumluHtml || teslimHtml)
    ? `<div class="kasa-sag-bilgi">${sorumluHtml}${teslimHtml}</div>`
    : '';

  el.innerHTML = butonlarHtml + sagHtml;
}

function aktifKasaBasliklariniGuncelle() {
  kasaCubugunuCiz(erisilebilirKasalar());
}

function tumAktifKasalarYonetici() {
  if (!yetkiVarMi('tumKasaGor')) return [];
  return firmaKasalari().filter(k => k.aktif !== false);
}

function kasaTransferSecenekleriniDoldur() {
  const kaynakEl = document.getElementById('kaynakKasaSecim');
  const hedefEl = document.getElementById('hedefKasaSecim');
  if (!kaynakEl || !hedefEl) return;

  const oncekiKaynak = kaynakEl.value;
  const oncekiHedef = hedefEl.value;
  const secenekler = tumAktifKasalarYonetici();

  kaynakEl.innerHTML = '<option value="">-- Çıkan Kasa (Kaynak) --</option>' +
    secenekler.map(k => `<option value="${k.id}">📤 Çıkan: ${htmlKacis(k.ad)} (${paraFormat(kasaNakitHesapla(k.id).gunSonu)})</option>`).join('');

  if (secenekler.some(k => k.id === oncekiKaynak)) {
    kaynakEl.value = oncekiKaynak;
  } else if (secenekler.some(k => k.id === aktifKasaId)) {
    kaynakEl.value = aktifKasaId;
  } else {
    kaynakEl.value = '';
  }

  const seciliKaynak = kaynakEl.value;
  hedefEl.innerHTML = '<option value="">-- Giren Kasa (Hedef) --</option>' +
    secenekler.filter(k => k.id !== seciliKaynak).map(k => `<option value="${k.id}">📥 Giren: ${htmlKacis(k.ad)}</option>`).join('');

  if (oncekiHedef && oncekiHedef !== seciliKaynak && secenekler.some(k => k.id === oncekiHedef)) {
    hedefEl.value = oncekiHedef;
  } else {
    hedefEl.value = '';
  }
}

function kaynakKasaDegisti() {
  const kaynakEl = document.getElementById('kaynakKasaSecim');
  const hedefEl = document.getElementById('hedefKasaSecim');
  if (!kaynakEl || !hedefEl) return;
  const oncekiHedef = hedefEl.value;
  const seciliKaynak = kaynakEl.value;
  const secenekler = tumAktifKasalarYonetici();
  hedefEl.innerHTML = '<option value="">-- Giren Kasa (Hedef) --</option>' +
    secenekler.filter(k => k.id !== seciliKaynak).map(k => `<option value="${k.id}">📥 Giren: ${htmlKacis(k.ad)}</option>`).join('');
  if (oncekiHedef && oncekiHedef !== seciliKaynak && secenekler.some(k => k.id === oncekiHedef)) {
    hedefEl.value = oncekiHedef;
  } else {
    hedefEl.value = '';
  }
}

function kalemButonlariniAyarla(kasa) {
  const sahaMi = Boolean(kasa && kasa.tur === 'saha');
  const yoneticiMi = yetkiVarMi('tumKasaGor');
  const cokluKasaVar = tumAktifKasalarYonetici().length >= 2;

  document.querySelectorAll('.kalem-btn[data-ad]').forEach(b => {
    const sahaUygun = b.getAttribute('data-saha') === 'evet';
    const sadeceYonetici = b.getAttribute('data-yonetici') === 'evet';
    let gorunur = !sahaMi || sahaUygun;
    if (sadeceYonetici && (!yoneticiMi || !cokluKasaVar)) gorunur = false;
    b.style.display = gorunur ? '' : 'none';
  });

  const hizliTeslimBtn = document.getElementById('hizliTeslimBtn');
  if (hizliTeslimBtn) {
    hizliTeslimBtn.style.display = (sahaMi && yoneticiMi) ? '' : 'none';
  }

  document.querySelectorAll('.islem-grup-karti').forEach(g => {
    const varMi = Array.from(g.querySelectorAll('.kalem-btn')).some(b => b.style.display !== 'none');
    const baslik = g.querySelector('.grup-baslik');
    if (baslik) baslik.style.display = varMi ? '' : 'none';
    if (!varMi) g.classList.remove('acik', 'mobil-acik');
  });
  const acikVar = document.querySelector('.islem-grup-karti.acik .grup-baslik, .islem-grup-karti.mobil-acik .grup-baslik');
  if (!acikVar || acikVar.style.display === 'none') {
    const ilkGorunur = Array.from(document.querySelectorAll('.islem-grup-karti .grup-baslik')).find(b => b.style.display !== 'none');
    if (ilkGorunur) {
      const kart = ilkGorunur.closest('.islem-grup-karti');
      if (kart) kart.classList.add('acik', 'mobil-acik');
    }
  }

  const aktifBtn = document.querySelector('.kalem-btn.aktif');
  if (!aktifBtn || aktifBtn.style.display === 'none') {
    kalemSec('gelir', 'Nakit Tahsilat', 'hayir', 'gelir', false);
  }
}

function aramaKasaSecenekleriniDoldur() {
  const liste = firmaKasalari().filter(k => kasaErisimi(k));
  const options = '<option value="hepsi">Tüm Kasalar</option>' +
    liste.map(k => `<option value="${k.id}">${htmlKacis(k.ad)}${k.aktif === false ? ' (Pasif)' : ''}</option>`).join('');

  const el = document.getElementById('aramaKasa');
  if (el) {
    const onceki = el.value || 'hepsi';
    el.innerHTML = options;
    el.value = liste.some(k => k.id === onceki) ? onceki : 'hepsi';
  }
  const bEl = document.getElementById('bakiyeKasa');
  if (bEl) {
    const onceki = bEl.value || 'hepsi';
    bEl.innerHTML = options;
    bEl.value = liste.some(k => k.id === onceki) ? onceki : 'hepsi';
  }
}

function ekraniGuncelle() {
  const kul = aktifKullaniciGetir();
  const girisEkrani = document.getElementById('girisEkrani');
  const anaUygulama = document.getElementById('anaUygulama');
  const firma = aktifFirmaGetir();

  if (!kul) {
    girisSecimListesiniDoldur();
    girisEkrani.style.display = 'block';
    anaUygulama.style.display = 'none';
    setTimeout(() => document.getElementById('girisSifre').focus(), 50);
    return;
  }

  girisEkrani.style.display = 'none';
  anaUygulama.style.display = 'block';
  document.getElementById('aktifFirmaRozet').innerText = `🏢 ${firma ? firma.ad : '-'}`;
  document.getElementById('aktifKullaniciRozet').innerText = `👤 ${kul.adSoyad}`;

  const erisilebilir = erisilebilirKasalar();
  if (!erisilebilir.some(k => k.id === aktifKasaId)) {
    let kayitli = null;
    try { kayitli = localStorage.getItem(DEPO_ANAHTARLARI.aktifKasa + '_' + aktifFirmaId); } catch (e) {}
    const onceki = erisilebilir.find(k => k.id === kayitli);
    aktifKasaId = onceki ? onceki.id : (erisilebilir[0] ? erisilebilir[0].id : null);
  }
  const kasa = kasaBul(aktifKasaId);
  anaUygulama.classList.toggle('kasa-yok', !kasa);
  document.getElementById('kasaYokUyari').style.display = kasa ? 'none' : 'block';
  if (!kasa) return;

  const tumKasa = yetkiVarMi('tumKasaGor');
  const yonetim = yetkiVarMi('kullaniciYonet');
  const ozetGor = kasaOzetGorebilir(kasa);
  const sahaMi = kasa.tur === 'saha';

  aktifKasaBasliklariniGuncelle();

  document.getElementById('kartKullaniciYonetim').style.display = yonetim ? 'flex' : 'none';
  document.getElementById('kartKasaYonetim').style.display = yonetim ? 'flex' : 'none';
  document.getElementById('kartFirmaYonetim').style.display = yonetim ? 'flex' : 'none';
  document.getElementById('kartBankaDetay').style.display = ozetGor ? 'flex' : 'none';
  document.getElementById('kartGunuDevret').style.display = yetkiVarMi('gunuDevret') ? 'flex' : 'none';
  document.getElementById('kartExcelAktar').style.display = yetkiVarMi('excelYedek') ? 'flex' : 'none';
  document.getElementById('kartYedekle').style.display = yetkiVarMi('excelYedek') ? 'flex' : 'none';

  document.getElementById('bilgilerKisitliUyari').style.display = ozetGor ? 'none' : 'block';
  document.getElementById('bilgilerIcerik').style.display = ozetGor ? 'block' : 'none';

  document.getElementById('ozetBankaKutu').style.display = sahaMi ? 'none' : 'block';
  document.getElementById('ozetSahaCekKutu').style.display = sahaMi ? 'block' : 'none';
  document.getElementById('ozetTeslimAlBtn').style.display = (sahaMi && tumKasa) ? 'inline-block' : 'none';
  document.getElementById('ozetGirenNakitEtiket').innerText = sahaMi ? '+ Nakit Tahsilat:' : '+ Giren Nakit:';
  document.getElementById('ozetCikanNakitEtiket').innerText = sahaMi ? '- Nakit Masraf:' : '- Çıkan Nakit:';
  document.getElementById('ozetGunSonuEtiket').innerText = sahaMi ? 'ELDE KALAN NAKİT:' : 'GÜN SONU NAKİT:';
  document.getElementById('ozetVisaGiderEtiket').innerText = sahaMi ? '- Visa Gider:' : '- Visa Gider:';
  document.getElementById('ozetVisaSonucEtiket').innerText = 'VİSA NET DURUM:';

  document.querySelectorAll('.kalem-ozetleri .mini-kutu').forEach(kutu => {
    const sahaKalemi = kutu.getAttribute('data-saha-kalem') === '1';
    kutu.style.display = (!sahaMi || sahaKalemi) ? '' : 'none';
  });

  const devirEl = document.getElementById('dundenDevir');
  devirEl.value = devirGetir(aktifKasaId);
  devirEl.disabled = !yetkiVarMi('gunuDevret');

  const islemYapYetki = yetkiVarMi('islemYap');
  document.getElementById('islemYapKisitli').style.display = islemYapYetki ? 'none' : 'block';
  document.getElementById('formKutu').style.display = islemYapYetki ? 'block' : 'none';
  kasaTransferSecenekleriniDoldur();
  kalemButonlariniAyarla(kasa);

  const arsivYetki = ozetGor || (yetkiVarMi('arsivGor') && kasaErisimi(kasa));
  document.getElementById('arsivKisitli').style.display = arsivYetki ? 'none' : 'block';
  document.getElementById('arsivIcerikAlan').style.display = arsivYetki ? 'block' : 'none';

  const logYetki = tumKasa || yetkiVarMi('logGor');
  document.getElementById('logKisitli').style.display = logYetki ? 'none' : 'block';
  document.getElementById('logIcerikAlan').style.display = logYetki ? 'block' : 'none';

  if (!ozetGor && document.getElementById('panel-bilgiler').classList.contains('aktif')) {
    sekmeAc('islem-yap');
  }

  tabloyuCiz();
  if (arsivYetki) arsiviCiz();
  aramaKasaSecenekleriniDoldur();
  aramayiCalistir();
  if (logYetki) loglariCiz();
  sabitBaslikYuksekligiGuncelle();
}

function kayitTransferMi(k) {
  return Boolean(k && k.ad && k.ad.indexOf('Kasa Transferi') === 0);
}

/* Kasa transferlerinde hem düzenleme (tarih/kasa/tutar/açıklama) hem silme her iki tarafı (aktif veya arşivdeki eş kayıt dahil) kapsayacak şekilde açık */
function kaydiDuzeltebilirMi(k) {
  const kul = aktifKullaniciGetir();
  if (!kul) return false;
  if (kayitTransferMi(k)) {
    return yetkiVarMi('tumKasaGor') || yetkiVarMi('islemYap');
  }
  const kasa = kasaBul(k.kasaId);
  if (!kasa || !kasaErisimi(kasa)) return false;
  if (kasa.tur === 'saha' && kasaSorumlusuMu(kasa)) return yetkiVarMi('kendiDuzelt');
  const kendiKaydi = k.olusturanId === kul.id || k.olusturanKullanici === kul.kullaniciAdi;
  if (kendiKaydi) return yetkiVarMi('kendiDuzelt');
  return yetkiVarMi('baskasiDuzelt');
}

function kaydiSilebilirMi(k) {
  const kul = aktifKullaniciGetir();
  if (!kul) return false;
  const kasa = kasaBul(k.kasaId);
  if (!kasa || !kasaErisimi(kasa)) return false;
  if (kayitTransferMi(k)) {
    return yetkiVarMi('tumKasaGor') || yetkiVarMi('baskasiSil') || yetkiVarMi('kendiSil');
  }
  if (kasa.tur === 'saha' && kasaSorumlusuMu(kasa)) return yetkiVarMi('kendiSil');
  const kendiKaydi = k.olusturanId === kul.id || k.olusturanKullanici === kul.kullaniciAdi;
  if (kendiKaydi) return yetkiVarMi('kendiSil');
  return yetkiVarMi('baskasiSil');
}

function transferCiftMi(a, b) {
  if (!a || !b || a.id === b.id || !kayitTransferMi(a) || !kayitTransferMi(b)) return false;
  if (a.ad === b.ad) return false;
  if (a.transferEsId != null && Number(a.transferEsId) === Number(b.id)) return true;
  if (b.transferEsId != null && Number(b.transferEsId) === Number(a.id)) return true;
  const tutarYakin = Math.abs((parseFloat(a.tutar) || 0) - (parseFloat(b.tutar) || 0)) < 0.005;
  if (!tutarYakin || a.tarih !== b.tarih) return false;
  if (a.ad === 'Kasa Transferi (Giden)' && b.ad === 'Kasa Transferi (Gelen)') {
    const aHedef = a.hedef_kasa;
    const bKaynak = b.kaynak_kasa;
    if (aHedef && b.kasaId === aHedef && a.kasaId === (bKaynak || a.kasaId)) return true;
    if (aHedef && b.kasaId === aHedef) return true;
    if (bKaynak && a.kasaId === bKaynak) return true;
  }
  if (a.ad === 'Kasa Transferi (Gelen)' && b.ad === 'Kasa Transferi (Giden)') {
    const aKaynak = a.kaynak_kasa;
    const bHedef = b.hedef_kasa;
    if (aKaynak && b.kasaId === aKaynak && a.kasaId === (bHedef || a.kasaId)) return true;
    if (aKaynak && b.kasaId === aKaynak) return true;
    if (bHedef && a.kasaId === bHedef) return true;
  }
  return false;
}

function esTransferKaydiBul(k) {
  if (!k || !kayitTransferMi(k)) return null;
  const firmaId = k.firmaId || aktifFirmaId;
  const hedefEsId = k.transferEsId != null ? Number(k.transferEsId) : null;

  const aktifListe = kayitlar.filter(x => x.firmaId === firmaId);
  if (hedefEsId != null) {
    const direkAktif = aktifListe.find(x => Number(x.id) === hedefEsId);
    if (direkAktif) return { kayit: direkAktif, yer: 'aktif', arsivGun: null };
  }
  const tersAktif = aktifListe.find(x => x.id !== k.id && kayitTransferMi(x) && x.transferEsId != null && Number(x.transferEsId) === Number(k.id));
  if (tersAktif) return { kayit: tersAktif, yer: 'aktif', arsivGun: null };

  const esAktif = aktifListe.find(x => transferCiftMi(k, x));
  if (esAktif) return { kayit: esAktif, yer: 'aktif', arsivGun: null };

  for (const gun of arsivGunleri.filter(g => g.firmaId === firmaId)) {
    const gunKayitlari = gun.kayitlar || [];
    if (hedefEsId != null) {
      const direkArsiv = gunKayitlari.find(x => Number(x.id) === hedefEsId);
      if (direkArsiv) return { kayit: direkArsiv, yer: 'arsiv', arsivGun: gun };
    }
    const tersArsiv = gunKayitlari.find(x => x.id !== k.id && kayitTransferMi(x) && x.transferEsId != null && Number(x.transferEsId) === Number(k.id));
    if (tersArsiv) return { kayit: tersArsiv, yer: 'arsiv', arsivGun: gun };
    const esArsiv = gunKayitlari.find(x => transferCiftMi(k, x));
    if (esArsiv) return { kayit: esArsiv, yer: 'arsiv', arsivGun: gun };
  }

  return null;
}

function esTransferKayitlariniTopla(k) {
  const bulunan = [];
  const ekle = (bilgi) => {
    if (!bilgi || !bilgi.kayit) return;
    if (bulunan.some(b => b.kayit.id === bilgi.kayit.id)) return;
    bulunan.push(bilgi);
  };
  const ilk = esTransferKaydiBul(k);
  ekle(ilk);
  if (ilk && ilk.kayit) {
    const geri = esTransferKaydiBul(ilk.kayit);
    if (geri && geri.kayit && geri.kayit.id !== k.id) ekle(geri);
  }
  return bulunan;
}

function kasaArsivSonrasiDevirAyarla(firmaId, kasaId, basArsivId, delta) {
  if (Math.abs(delta) < 0.0001) return;
  arsivGunleri.forEach(g => {
    if (g.firmaId !== firmaId || g.kasaId !== kasaId) return;
    if (g.arsivId === basArsivId) {
      g.gunSonuNakit = Math.round(((g.gunSonuNakit || 0) + delta) * 100) / 100;
    } else if (g.arsivId > basArsivId) {
      g.dundenDevir = Math.round(((g.dundenDevir || 0) + delta) * 100) / 100;
      g.gunSonuNakit = Math.round(((g.gunSonuNakit || 0) + delta) * 100) / 100;
    }
  });
  devirYaz(kasaId, devirGetir(kasaId) + delta);
}

function arsivDonemiGeriAlInternal(gun, opsiyonlar = {}) {
  if (!gun) return 0;
  const { silinenTransferCashDelta = 0, haricTutIdler = [] } = opsiyonlar;
  const haricSet = new Set((haricTutIdler || []).map(Number));
  const geriAlinacaklar = (gun.kayitlar || []).filter(item => !haricSet.has(Number(item.id)));

  let netNakitKayitlar = 0;
  geriAlinacaklar.forEach(item => {
    netNakitKayitlar += kayitNakitEtkisi(item);
  });

  const mevcutDevir = devirGetir(gun.kasaId);
  const yeniDevir = Math.round((mevcutDevir - netNakitKayitlar + silinenTransferCashDelta) * 100) / 100;
  devirYaz(gun.kasaId, yeniDevir);

  const mevcutIdler = new Set(kayitlar.map(x => Number(x.id)));
  const eklenecekler = [];
  geriAlinacaklar.forEach(item => {
    const idNum = Number(item.id);
    if (!mevcutIdler.has(idNum)) {
      mevcutIdler.add(idNum);
      eklenecekler.push({
        ...item,
        firmaId: item.firmaId || gun.firmaId || aktifFirmaId,
        kasaId: item.kasaId || gun.kasaId
      });
    }
  });

  kayitlar = [...eklenecekler, ...kayitlar];
  arsivGunleri = arsivGunleri.filter(g => g.arsivId !== gun.arsivId);
  return eklenecekler.length;
}

function arsivDonemiGeriAlKullanici(arsivId) {
  if (!yetkiVarMi('tumKasaGor') && !yetkiVarMi('gunuDevret')) {
    alert('Arşiv dönemini geri alma yetkiniz yok.');
    return;
  }
  const gun = firmaArsivleri().find(g => g.arsivId === arsivId);
  if (!gun) return;

  const icTransferler = (gun.kayitlar || []).filter(x => kayitTransferMi(x));
  const bagliAktifTransferler = firmaKayitlari().filter(x => kayitTransferMi(x) && x.teslimArsivId === gun.arsivId);
  const tumBagliTransferler = [...icTransferler];
  bagliAktifTransferler.forEach(x => {
    if (!tumBagliTransferler.some(t => t.id === x.id)) tumBagliTransferler.push(x);
  });

  const teslimArsiviMi = gun.teslimAlinanNakit !== undefined;
  let onayMetni = '';
  if (tumBagliTransferler.length > 0) {
    onayMetni = `[${kasaAdi(gun.kasaId)}] dönemindeki işlemler aktif İşlemler listesine geri alınacak ve bu teslimata bağlı kasa transferi (${paraFormat(gun.teslimAlinanNakit || tumBagliTransferler[0].tutar)}) silinecektir. Onaylıyor musunuz?`;
  } else if (teslimArsiviMi && (gun.teslimAlinanNakit || 0) > 0) {
    onayMetni = `[${kasaAdi(gun.kasaId)}] dönemindeki işlemler aktif İşlemler listesine geri alınacak ve kasa nakit bakiyesi (+${paraFormat(gun.teslimAlinanNakit)}) geri yüklenecektir. Onaylıyor musunuz?`;
  } else {
    onayMetni = `[${kasaAdi(gun.kasaId)}] arşiv dönemindeki (${tarihTr(gun.tarih)}) işlemler aktif İşlemler listesine geri alınsın mı?`;
  }

  if (!confirm(onayMetni)) return;

  const silinecekKayitlar = [];
  const ekleSilinecek = (kayit) => {
    if (!kayit) return;
    if (!silinecekKayitlar.some(x => x.id === kayit.id)) silinecekKayitlar.push(kayit);
  };

  tumBagliTransferler.forEach(t => {
    ekleSilinecek(t);
    esTransferKayitlariniTopla(t).forEach(es => ekleSilinecek(es.kayit));
  });

  let silinenTransferCashDelta = 0;
  const gunIcindeSilinenTransferler = silinecekKayitlar.filter(s => s.kasaId === gun.kasaId && (gun.kayitlar || []).some(gk => gk.id === s.id));
  if (gunIcindeSilinenTransferler.length > 0) {
    silinenTransferCashDelta = -gunIcindeSilinenTransferler.reduce((sum, s) => sum + kayitNakitEtkisi(s), 0);
  } else if (teslimArsiviMi && (gun.teslimAlinanNakit || 0) > 0) {
    // Daha önce hatalı sürümde transfer silinip arşivde bırakılmışsa teslim alınan tutarı nakit hesabına geri say
    silinenTransferCashDelta = parseFloat(gun.teslimAlinanNakit) || 0;
  }

  const silinecekIdler = silinecekKayitlar.map(x => Number(x.id));
  if (silinecekIdler.length > 0) {
    const idSet = new Set(silinecekIdler);
    kayitlar = kayitlar.filter(x => !(x.firmaId === (gun.firmaId || aktifFirmaId) && idSet.has(Number(x.id))));
    arsivGunleri.forEach(g => {
      if (g.firmaId !== (gun.firmaId || aktifFirmaId) || g.arsivId === gun.arsivId) return;
      const onceki = g.kayitlar || [];
      const kaldirilanlar = onceki.filter(x => idSet.has(Number(x.id)));
      if (kaldirilanlar.length > 0) {
        g.kayitlar = onceki.filter(x => !idSet.has(Number(x.id)));
        const delta = -kaldirilanlar.reduce((sum, s) => sum + kayitNakitEtkisi(s), 0);
        kasaArsivSonrasiDevirAyarla(g.firmaId, g.kasaId, g.arsivId, delta);
      }
    });
  }

  const geriAlinanSayi = arsivDonemiGeriAlInternal(gun, {
    silinenTransferCashDelta,
    haricTutIdler: silinecekIdler
  });

  hareketEkle(
    'Arşivden Çıkarıldı',
    `${tarihTr(gun.tarih)} • ${geriAlinanSayi} işlem aktif İşlemler listesine geri alındı.${silinecekIdler.length ? ' Bağlı kasa transferi silindi.' : ''}`,
    gun.kasaId
  );

  hafizayaKaydet();
  ekraniGuncelle();
}

function gorunurAktifKayitlar() {
  const kasa = kasaBul(aktifKasaId);
  if (!kasa || !kasaErisimi(kasa)) return [];
  return firmaKayitlari().filter(k => k.kasaId === aktifKasaId && kasaKayitGorunur(k, kasa));
}

function sabitBaslikYuksekligiGuncelle() {
  const komple = document.querySelector('.ust-sabit-komple');
  if (komple && komple.offsetHeight > 0) {
    const yuk = komple.offsetHeight;
    document.documentElement.style.setProperty('--ust-komple-yukseklik', yuk + 'px');
    document.documentElement.style.setProperty('--sekme-yukseklik', yuk + 'px');
  }
}
window.addEventListener('resize', sabitBaslikYuksekligiGuncelle);
window.addEventListener('orientationchange', sabitBaslikYuksekligiGuncelle);

function sekmeAc(sekmeAdi) {
  document.querySelectorAll('.sekme-btn').forEach(b => b.classList.remove('aktif'));
  document.querySelectorAll('.sekme-panel').forEach(p => p.classList.remove('aktif'));

  const btn = document.getElementById('btn-' + sekmeAdi);
  btn.classList.add('aktif');
  btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  document.getElementById('panel-' + sekmeAdi).classList.add('aktif');

  if (sekmeAdi === 'arsiv') arsiviCiz();
  if (sekmeAdi === 'arama') aramayiCalistir();
  if (sekmeAdi === 'bakiye') bakiyeyiCalistir();
  if (sekmeAdi === 'log') loglariCiz();
  sabitBaslikYuksekligiGuncelle();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ================= KATEGORİ SEKME AÇ / KAPAT (YATAY MENÜ) ================= */
function mobilGrupAcKapat(baslikEl) {
  const kart = baslikEl.closest('.islem-grup-karti');
  if (!kart) return;
  const acikMi = kart.classList.contains('acik') || kart.classList.contains('mobil-acik');
  document.querySelectorAll('.islem-grup-karti').forEach(g => {
    g.classList.remove('acik', 'mobil-acik');
  });
  if (!acikMi) {
    kart.classList.add('acik', 'mobil-acik');
  }
}

(function varsayilanIslemGrubuAc() {
  const ilk = document.querySelector('.islem-grup-karti.grup-gelir');
  if (ilk) ilk.classList.add('acik', 'mobil-acik');
})();

document.querySelectorAll('.kalem-btn[data-ad]').forEach(btn => {
  btn.addEventListener('click', function() {
    kalemSec(
      this.getAttribute('data-tur'),
      this.getAttribute('data-ad'),
      this.getAttribute('data-banka'),
      this.getAttribute('data-tema'),
      true
    );
  });
});

function kalemSec(tur, ad, bModu, tema = null, kullaniciTikladiMi = false) {
  let seciliBtn = null;
  document.querySelectorAll('.kalem-btn').forEach(b => {
    b.classList.remove('aktif');
    if (b.getAttribute('data-ad') === ad) {
      b.classList.add('aktif');
      seciliBtn = b;
    }
  });
  seciliTur = tur;
  seciliAd = ad;
  bankaModu = bModu;

  const aktifTema = tema || (seciliBtn ? seciliBtn.getAttribute('data-tema') : null) || (tur === 'gider' ? 'gider' : (tur === 'bakiye' ? 'bakiye' : (bModu === 'kasa' ? 'kasa' : (tur === 'transfer' ? 'banka' : 'gelir'))));
  const adim2Kutu = document.getElementById('adim2Kutu');
  if (adim2Kutu) {
    adim2Kutu.className = 'adim2-kutu tema-' + aktifTema;
  }

  const ikonMap = { gelir: '📥', odeme: '📤', gider: '🧾', banka: '🏦', bakiye: '📋', kasa: '🔁' };
  const rozetEl = document.getElementById('seciliIslemRozet');
  if (rozetEl) {
    rozetEl.innerText = `${ikonMap[aktifTema] || '•'} ${ad}`;
  }

  if (kullaniciTikladiMi && seciliBtn) {
    const kart = seciliBtn.closest('.islem-grup-karti');
    if (kart) {
      document.querySelectorAll('.islem-grup-karti').forEach(g => g.classList.remove('acik', 'mobil-acik'));
      kart.classList.add('acik', 'mobil-acik');
    }
  }

  const kaynakKasaEl = document.getElementById('kaynakKasaSecim');
  const hedefKasaEl = document.getElementById('hedefKasaSecim');
  const adim2Etiket = document.getElementById('formAdim2Etiket');

  kaynakKasaEl.style.display = 'none';
  hedefKasaEl.style.display = 'none';
  bankaSelect.style.display = 'inline-block';

  if (bankaModu === 'kasa') {
    bankaSelect.style.display = 'none';
    bankaSelect.disabled = true;
    bankaSelect.value = '';
    hedefBankaSelect.style.display = 'none';
    hedefBankaSelect.value = '';
    kasaTransferSecenekleriniDoldur();
    kaynakKasaEl.style.display = 'inline-block';
    hedefKasaEl.style.display = 'inline-block';
    if (adim2Etiket) adim2Etiket.innerText = '2. Tarih, Çıkan ➔ Giren Kasa, Açıklama ve Tutar';
  } else if (bankaModu === 'hayir') {
    bankaSelect.disabled = true;
    bankaSelect.classList.remove('aktif-banka');
    bankaSelect.value = '';
    bankaSelect.options[0].text = '-- Kasa (Nakit) --';
    hedefBankaSelect.style.display = 'none';
    hedefBankaSelect.value = '';
    if (adim2Etiket) adim2Etiket.innerText = '2. Tarih, Banka, Açıklama ve Tutar Girin';
  } else if (bankaModu === 'opsiyonel') {
    bankaSelect.disabled = false;
    bankaSelect.classList.add('aktif-banka');
    bankaSelect.options[0].text = '-- Portföy / Elden (Opsiyonel) --';
    hedefBankaSelect.style.display = 'none';
    hedefBankaSelect.value = '';
    if (adim2Etiket) adim2Etiket.innerText = '2. Tarih, Banka, Açıklama ve Tutar Girin';
  } else if (bankaModu === 'evet') {
    bankaSelect.disabled = false;
    bankaSelect.classList.add('aktif-banka');
    bankaSelect.options[0].text = '-- Banka Seçiniz --';
    hedefBankaSelect.style.display = 'none';
    hedefBankaSelect.value = '';
    if (adim2Etiket) adim2Etiket.innerText = '2. Tarih, Banka, Açıklama ve Tutar Girin';
  } else if (bankaModu === 'cift') {
    bankaSelect.disabled = false;
    bankaSelect.classList.add('aktif-banka');
    bankaSelect.options[0].text = '-- Çıkan Banka --';
    hedefBankaSelect.style.display = 'inline-block';
    if (adim2Etiket) adim2Etiket.innerText = '2. Tarih, Çıkan ➔ Hedef Banka, Açıklama ve Tutar';
  }
}

document.getElementById('islemGirisSatiri').addEventListener('keydown', function(e) {
  if (e.key !== 'Enter') return;
  const hedef = e.target;
  if (!hedef.classList || !hedef.classList.contains('enter-gecis')) return;

  e.preventDefault();
  if (hedef.id === 'tutar') {
    kayitKaydet();
    return;
  }

  const tumAlanlar = Array.from(document.querySelectorAll('#islemGirisSatiri .enter-gecis')).filter(el => {
    return !el.disabled && el.offsetParent !== null;
  });
  const idx = tumAlanlar.indexOf(hedef);
  if (idx > -1 && idx + 1 < tumAlanlar.length) {
    tumAlanlar[idx + 1].focus();
    if (tumAlanlar[idx + 1].select) tumAlanlar[idx + 1].select();
  } else {
    kayitKaydet();
  }
});

/* ================= TUTAR FORMATLAMA & HAFIZA ================= */
function tutarMetniniSayiyaCevir(deger) {
  if (typeof deger === 'number') return deger;
  if (!deger) return NaN;
  const s = String(deger).trim().replace(/,/g, '');
  return parseFloat(s);
}

function sayiyiGirisFormatinaCevir(sayi) {
  if (sayi === null || sayi === undefined || isNaN(sayi)) return '';
  const parcalar = String(sayi).split('.');
  const tamKisim = parcalar[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parcalar.length > 1 ? tamKisim + '.' + parcalar[1] : tamKisim;
}

function tutarCanliFormatla(input) {
  const mevcut = input.value;
  const onceki = input.dataset.sonDeger || '';
  const imlecPos = input.selectionStart != null ? input.selectionStart : mevcut.length;

  const oncekiVirgulSayisi = (onceki.match(/,/g) || []).length;
  const simdikiVirgulSayisi = (mevcut.match(/,/g) || []).length;

  let islenecek = mevcut;
  if (simdikiVirgulSayisi > oncekiVirgulSayisi && !islenecek.includes('.')) {
    const sol = islenecek.slice(0, imlecPos);
    const sag = islenecek.slice(imlecPos);
    const sonVirgulIdx = sol.lastIndexOf(',');
    if (sonVirgulIdx !== -1) {
      islenecek = sol.slice(0, sonVirgulIdx) + '.' + sol.slice(sonVirgulIdx + 1) + sag;
    }
  }

  let solAnlamli = 0;
  for (let i = 0; i < imlecPos; i++) {
    if (/[0-9.]/.test(islenecek[i])) solAnlamli++;
  }

  let temiz = islenecek.replace(/,/g, '').replace(/[^0-9.]/g, '');
  const ilkNokta = temiz.indexOf('.');
  if (ilkNokta !== -1) {
    temiz = temiz.slice(0, ilkNokta + 1) + temiz.slice(ilkNokta + 1).replace(/\./g, '');
  }

  const parcalar = temiz.split('.');
  let tamKisim = parcalar[0];
  if (tamKisim.length > 1 && tamKisim.startsWith('0')) {
    tamKisim = tamKisim.replace(/^0+/, '') || '0';
  }
  const formatliTam = tamKisim.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const yeniDeger = parcalar.length > 1 ? formatliTam + '.' + parcalar[1].slice(0, 2) : formatliTam;

  input.value = yeniDeger;
  input.dataset.sonDeger = yeniDeger;

  let yeniPos = 0, sayilan = 0;
  while (yeniPos < yeniDeger.length && sayilan < solAnlamli) {
    if (/[0-9.]/.test(yeniDeger[yeniPos])) sayilan++;
    yeniPos++;
  }
  try { input.setSelectionRange(yeniPos, yeniPos); } catch (e) {}
}

function paraFormat(sayi) {
  return Number(sayi || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
}

function tarihTr(isoTarih) {
  if (!isoTarih || !isoTarih.includes('-')) return isoTarih || '';
  const tp = isoTarih.split('-');
  return `${tp[2]}.${tp[1]}.${tp[0]}`;
}

function bankaOzetiMetin(kayit) {
  if (!kayit.banka) {
    if (kayit.ad === 'Çek Tahsilat' || kayit.ad === 'Çek Senet Tahsilat') return 'Portföy / Elden';
    if (kayit.ad === 'Senet Tahsilat') return 'Portföy (Senet)';
    return 'Kasa';
  }
  if (kayit.hedef_banka) return `${kayit.banka} -> ${kayit.hedef_banka}`;
  return kayit.banka;
}

function hafizayaKaydet() {
  try {
    localStorage.setItem(DEPO_ANAHTARLARI.firmalar, JSON.stringify(firmalar));
    localStorage.setItem(DEPO_ANAHTARLARI.aktifFirma, aktifFirmaId);
    localStorage.setItem(DEPO_ANAHTARLARI.kayitlar, JSON.stringify(kayitlar));
    localStorage.setItem(DEPO_ANAHTARLARI.arsiv, JSON.stringify(arsivGunleri));
    localStorage.setItem(DEPO_ANAHTARLARI.kullanicilar, JSON.stringify(kullanicilar));
    localStorage.setItem(DEPO_ANAHTARLARI.kasalar, JSON.stringify(kasalar));
    localStorage.setItem(DEPO_ANAHTARLARI.devirler, JSON.stringify(devirler));
    return true;
  } catch (e) {
    alert('Tarayıcı depolama alanı doldu! Lütfen Ayarlar > Yedekle bölümünden yedeğinizi indirip eski arşivleri temizleyin.');
    return false;
  }
}

function devirKaydet() {
  if (!yetkiVarMi('gunuDevret')) return;
  const kasa = kasaBul(aktifKasaId);
  if (!kasa || !kasaErisimi(kasa)) return;
  devirYaz(aktifKasaId, parseFloat(document.getElementById('dundenDevir').value) || 0);
  tabloyuCiz();
}

/* ================= KAYIT EKLEME, DÜZENLEME, SİLME ================= */
function kayitKaydet() {
  if (!yetkiVarMi('islemYap')) {
    alert('İşlem ekleme yetkiniz yok.');
    return;
  }
  const kasa = kasaBul(aktifKasaId);
  if (!kasa || !kasaErisimi(kasa)) {
    alert('Bu kasada işlem yapma yetkiniz yok.');
    return;
  }

  const kul = aktifKullaniciGetir();
  const tarih = document.getElementById('tarih').value;
  const banka = bankaSelect.value;
  const hedefBanka = hedefBankaSelect.value;
  const kaynakKasaEl = document.getElementById('kaynakKasaSecim');
  const hedefKasaEl = document.getElementById('hedefKasaSecim');
  const kaynakKasaId = kaynakKasaEl.value;
  const hedefKasaId = hedefKasaEl.value;
  let aciklama = document.getElementById('aciklama').value.trim();
  const tutar = tutarMetniniSayiyaCevir(document.getElementById('tutar').value);

  if (!tarih) { alert('Lütfen tarih seçin.'); return; }
  if ((bankaModu === 'evet' || bankaModu === 'cift') && !banka) {
    alert('Lütfen bankayı seçin.');
    bankaSelect.focus();
    return;
  }
  if (bankaModu === 'cift' && !hedefBanka) {
    alert('Lütfen paranın gideceği hedef bankayı seçin.');
    hedefBankaSelect.focus();
    return;
  }
  if (bankaModu === 'cift' && banka === hedefBanka) {
    alert('Çıkan banka ile hedef banka aynı olamaz.');
    return;
  }
  if (isNaN(tutar) || tutar <= 0) {
    alert('Lütfen geçerli bir tutar girin.');
    return;
  }
  if (bankaModu === 'kasa') {
    if (!kaynakKasaId) { alert('Lütfen paranın çıkacağı (kaynak) kasayı seçin.'); kaynakKasaEl.focus(); return; }
    if (!hedefKasaId) { alert('Lütfen paranın gireceği (hedef) kasayı seçin.'); hedefKasaEl.focus(); return; }
    if (kaynakKasaId === hedefKasaId) { alert('Çıkan kasa ile giren kasa aynı olamaz.'); hedefKasaEl.focus(); return; }
    const gecerliKasalar = firmaKasalari().filter(k => k.aktif !== false);
    if (!gecerliKasalar.some(k => k.id === kaynakKasaId) || !gecerliKasalar.some(k => k.id === hedefKasaId)) {
      alert('Seçilen kasalardan biri aktif değil.');
      return;
    }
  }

  if (!aciklama) {
    if (seciliAd === 'Banka Kesintiler' || seciliAd === 'Banka Kesintisi/Gider') aciklama = 'Banka Kesinti / Masraf Düzeltme';
    else if (seciliAd === 'Banka Transfer' || seciliAd === 'Bankadan Bankaya Transfer') aciklama = 'Bankalar Arası Virman';
    else if (seciliAd === 'Bankaya Yatan') aciklama = 'Kasadan Bankaya Yatan';
    else if (bankaModu === 'kasa') aciklama = `Kasa transferi: ${kasaAdi(kaynakKasaId)} ➔ ${kasaAdi(hedefKasaId)}`;
    else aciklama = '-';
  }

  if (bankaModu === 'kasa') {
    const kaynakKasaObj = kasaBul(kaynakKasaId);
    const hedefKasaObj = kasaBul(hedefKasaId);

    // Mevcut bir kasa transferi düzenleniyorsa iki tarafı birlikte güncelle
    if (duzenlenenId) {
      let anaKayit = null;
      let anaArsivGun = null;

      const aktifIdx = kayitlar.findIndex(x => x.id === duzenlenenId && x.firmaId === aktifFirmaId);
      if (aktifIdx > -1) {
        anaKayit = kayitlar[aktifIdx];
      } else if (window._duzenlenenArsivGun) {
        const aKayit = (window._duzenlenenArsivGun.kayitlar || []).find(x => x.id === duzenlenenId);
        if (aKayit) {
          anaKayit = aKayit;
          anaArsivGun = window._duzenlenenArsivGun;
        }
      }

      if (!anaKayit || !kaydiDuzeltebilirMi(anaKayit)) {
        alert('Bu transfer kaydını güncelleme yetkiniz yok.');
        duzenlemeIptal();
        return;
      }

      const esBilgi = esTransferKaydiBul(anaKayit);
      const yeniAciklama = document.getElementById('aciklama').value.trim() || `Kasa transferi: ${kaynakKasaObj.ad} ➔ ${hedefKasaObj.ad}`;

      let gidenKayit = anaKayit.ad === 'Kasa Transferi (Giden)' ? anaKayit : (esBilgi && esBilgi.kayit.ad === 'Kasa Transferi (Giden)' ? esBilgi.kayit : null);
      let gelenKayit = anaKayit.ad === 'Kasa Transferi (Gelen)' ? anaKayit : (esBilgi && esBilgi.kayit.ad === 'Kasa Transferi (Gelen)' ? esBilgi.kayit : null);

      const gidenArsivGun = (anaKayit === gidenKayit && anaArsivGun) ? anaArsivGun : (esBilgi && esBilgi.kayit === gidenKayit ? esBilgi.arsivGun : null);
      const gelenArsivGun = (anaKayit === gelenKayit && anaArsivGun) ? anaArsivGun : (esBilgi && esBilgi.kayit === gelenKayit ? esBilgi.arsivGun : null);

      const eskiGidenTutar = gidenKayit ? (parseFloat(gidenKayit.tutar) || 0) : 0;
      const eskiGelenTutar = gelenKayit ? (parseFloat(gelenKayit.tutar) || 0) : 0;
      const eskiGidenKasa = gidenKayit ? gidenKayit.kasaId : null;
      const eskiGelenKasa = gelenKayit ? gelenKayit.kasaId : null;

      if (gidenKayit) {
        gidenKayit.tarih = tarih;
        gidenKayit.kasaId = kaynakKasaId;
        gidenKayit.hedef_kasa = hedefKasaId;
        delete gidenKayit.kaynak_kasa;
        gidenKayit.ad = 'Kasa Transferi (Giden)';
        gidenKayit.tur = 'transfer';
        gidenKayit.tutar = tutar;
        gidenKayit.aciklama = yeniAciklama;
        gidenKayit.makbuz_foto = geciciMakbuzFotolar[0] || null;
        gidenKayit.makbuz_fotolar = geciciMakbuzFotolar.length ? [...geciciMakbuzFotolar] : null;
        gidenKayit.guncelleyenAd = kul ? kul.adSoyad : '';
        gidenKayit.guncellemeZamani = new Date().toLocaleString('tr-TR');
      }

      if (gelenKayit) {
        gelenKayit.tarih = tarih;
        gelenKayit.kasaId = hedefKasaId;
        gelenKayit.kaynak_kasa = kaynakKasaId;
        delete gelenKayit.hedef_kasa;
        gelenKayit.ad = 'Kasa Transferi (Gelen)';
        gelenKayit.tur = 'transfer';
        gelenKayit.tutar = tutar;
        gelenKayit.aciklama = yeniAciklama;
        gelenKayit.makbuz_foto = geciciMakbuzFotolar[0] || null;
        gelenKayit.makbuz_fotolar = geciciMakbuzFotolar.length ? [...geciciMakbuzFotolar] : null;
        gelenKayit.guncelleyenAd = kul ? kul.adSoyad : '';
        gelenKayit.guncellemeZamani = new Date().toLocaleString('tr-TR');
      } else if (gidenKayit) {
        const yeniGelenId = Date.now() + 2;
        gidenKayit.transferEsId = yeniGelenId;
        const yeniGelen = {
          id: yeniGelenId,
          firmaId: aktifFirmaId,
          kasaId: hedefKasaId,
          tarih: tarih,
          tur: 'transfer',
          ad: 'Kasa Transferi (Gelen)',
          kaynak_kasa: kaynakKasaId,
          transferEsId: gidenKayit.id,
          teslimArsivId: gidenKayit.teslimArsivId || null,
          banka: null,
          hedef_banka: null,
          aciklama: yeniAciklama,
          tutar: tutar,
          makbuz_foto: geciciMakbuzFotolar[0] || null,
          makbuz_fotolar: geciciMakbuzFotolar.length ? [...geciciMakbuzFotolar] : null,
          muhasebe_islendi: false,
          kutu_siyah: false,
          kutu_mavi: false,
          kutu_kirmizi: false,
          olusturanId: gidenKayit.olusturanId || (kul ? kul.id : null),
          olusturanAd: gidenKayit.olusturanAd || (kul ? kul.adSoyad : 'Bilinmiyor'),
          olusturanKullanici: gidenKayit.olusturanKullanici || (kul ? kul.kullaniciAdi : '')
        };
        kayitlar.unshift(yeniGelen);
        gelenKayit = yeniGelen;
      } else if (!gidenKayit && gelenKayit) {
        const yeniGidenId = Date.now() + 3;
        gelenKayit.transferEsId = yeniGidenId;
        const yeniGiden = {
          id: yeniGidenId,
          firmaId: aktifFirmaId,
          kasaId: kaynakKasaId,
          tarih: tarih,
          tur: 'transfer',
          ad: 'Kasa Transferi (Giden)',
          hedef_kasa: hedefKasaId,
          transferEsId: gelenKayit.id,
          teslimArsivId: gelenKayit.teslimArsivId || null,
          banka: null,
          hedef_banka: null,
          aciklama: yeniAciklama,
          tutar: tutar,
          makbuz_foto: geciciMakbuzFotolar[0] || null,
          makbuz_fotolar: geciciMakbuzFotolar.length ? [...geciciMakbuzFotolar] : null,
          muhasebe_islendi: false,
          kutu_siyah: false,
          kutu_mavi: false,
          kutu_kirmizi: false,
          olusturanId: gelenKayit.olusturanId || (kul ? kul.id : null),
          olusturanAd: gelenKayit.olusturanAd || (kul ? kul.adSoyad : 'Bilinmiyor'),
          olusturanKullanici: gelenKayit.olusturanKullanici || (kul ? kul.kullaniciAdi : '')
        };
        kayitlar.unshift(yeniGiden);
        gidenKayit = yeniGiden;
      }

      if (gidenKayit && gelenKayit) {
        gidenKayit.transferEsId = gelenKayit.id;
        gelenKayit.transferEsId = gidenKayit.id;
        gidenKayit.hedef_kasa = hedefKasaId;
        gelenKayit.kaynak_kasa = kaynakKasaId;
      }

      // Arşivlenmiş dönemdeki bir transferin tutarı veya kasası değiştiyse arşiv/devir bakiyesini senkronize et
      if (gidenArsivGun && eskiGidenKasa === kaynakKasaId && Math.abs(tutar - eskiGidenTutar) > 0.0001) {
        const fark = tutar - eskiGidenTutar;
        if (gidenArsivGun.teslimAlinanNakit !== undefined) {
          gidenArsivGun.teslimAlinanNakit = Math.round(((gidenArsivGun.teslimAlinanNakit || 0) + fark) * 100) / 100;
        }
        kasaArsivSonrasiDevirAyarla(aktifFirmaId, kaynakKasaId, gidenArsivGun.arsivId, -fark);
      }
      if (gelenArsivGun && eskiGelenKasa === hedefKasaId && Math.abs(tutar - eskiGelenTutar) > 0.0001) {
        const fark = tutar - eskiGelenTutar;
        kasaArsivSonrasiDevirAyarla(aktifFirmaId, hedefKasaId, gelenArsivGun.arsivId, fark);
      }

      hareketEkle(
        'Kasa Transferi Güncelledi',
        `#${anaKayit.id} • ${tarihTr(tarih)} • ${kaynakKasaObj.ad} ➔ ${hedefKasaObj.ad} • ${paraFormat(tutar)} • ${yeniAciklama} (İki taraf güncellendi)`,
        kaynakKasaId
      );

      duzenlemeIptal();
      window._duzenlenenArsivGun = null;
      hafizayaKaydet();
      ekraniGuncelle();
      return;
    }

    const bakiye = kasaNakitHesapla(kaynakKasaId).gunSonu;
    if (tutar > bakiye + 0.005) {
      if (!confirm(`${kaynakKasaObj.ad} kasasındaki nakit bakiye (${paraFormat(bakiye)}) transfer tutarından (${paraFormat(tutar)}) az görünüyor. Yine de devam edilsin mi?`)) return;
    }
    const gidenId = Date.now();
    const gelenId = gidenId + 1;
    const ortak = {
      firmaId: aktifFirmaId,
      tarih: tarih,
      tur: 'transfer',
      banka: null,
      hedef_banka: null,
      aciklama: aciklama,
      tutar: tutar,
      makbuz_foto: geciciMakbuzFotolar[0] || null,
      makbuz_fotolar: geciciMakbuzFotolar.length ? [...geciciMakbuzFotolar] : null,
      muhasebe_islendi: false,
      kutu_siyah: false,
      kutu_mavi: false,
      kutu_kirmizi: false,
      olusturanId: kul ? kul.id : null,
      olusturanAd: kul ? kul.adSoyad : 'Bilinmiyor',
      olusturanKullanici: kul ? kul.kullaniciAdi : ''
    };
    kayitlar.unshift(
      { ...ortak, id: gidenId, kasaId: kaynakKasaId, ad: 'Kasa Transferi (Giden)', hedef_kasa: hedefKasaId, transferEsId: gelenId },
      { ...ortak, id: gelenId, kasaId: hedefKasaId, ad: 'Kasa Transferi (Gelen)', kaynak_kasa: kaynakKasaId, transferEsId: gidenId }
    );
    hareketEkle(
      'Kasa Transferi Yaptı',
      `#${gidenId} • ${tarihTr(tarih)} • ${kaynakKasaObj.ad} ➔ ${hedefKasaObj.ad} • ${paraFormat(tutar)} • ${aciklama}${geciciMakbuzFotolar.length ? ' [📷 Makbuzlu]' : ''}`,
      kaynakKasaId
    );
    document.getElementById('aciklama').value = '';
    const tEl0 = document.getElementById('tutar'); tEl0.value = ''; tEl0.dataset.sonDeger = '';
    makbuzFotoTemizle();
    hafizayaKaydet();
    ekraniGuncelle();
    return;
  }

  const bankaAlaniAktif = (bankaModu === 'evet' || bankaModu === 'cift' || bankaModu === 'opsiyonel');

  if (duzenlenenId) {
    let idx = kayitlar.findIndex(x => x.id === duzenlenenId && x.firmaId === aktifFirmaId);
    let arsivGun = window._duzenlenenArsivGun;
    let eskiKayit = null;

    if (idx > -1) {
      eskiKayit = kayitlar[idx];
    } else if (arsivGun) {
      const aIdx = (arsivGun.kayitlar || []).findIndex(x => x.id === duzenlenenId);
      if (aIdx > -1) {
        eskiKayit = arsivGun.kayitlar[aIdx];
        idx = -2;
      }
    }

    if (eskiKayit) {
      if (!kaydiDuzeltebilirMi(eskiKayit)) {
        alert('Bu kaydı düzeltme yetkiniz yok.');
        duzenlemeIptal();
        return;
      }

      const yeniBanka = bankaAlaniAktif ? (banka || null) : null;
      const yeniHedefBanka = bankaModu === 'cift' ? hedefBanka : null;

      const guncel = {
        ...eskiKayit,
        tarih: tarih,
        tur: seciliTur,
        ad: seciliAd,
        banka: yeniBanka,
        hedef_banka: yeniHedefBanka,
        aciklama: aciklama,
        tutar: tutar,
        makbuz_foto: geciciMakbuzFotolar[0] || null,
        makbuz_fotolar: geciciMakbuzFotolar.length ? [...geciciMakbuzFotolar] : null,
        guncelleyenAd: kul ? kul.adSoyad : '',
        guncellemeZamani: new Date().toLocaleString('tr-TR')
      };

      if (idx > -1) {
        kayitlar[idx] = guncel;
      } else if (arsivGun) {
        const aIdx = (arsivGun.kayitlar || []).findIndex(x => x.id === duzenlenenId);
        if (aIdx > -1) {
          const eskiNakit = kayitNakitEtkisi(eskiKayit);
          const yeniNakit = kayitNakitEtkisi(guncel);
          arsivGun.kayitlar[aIdx] = guncel;
          if (Math.abs(yeniNakit - eskiNakit) > 0.0001) {
            kasaArsivSonrasiDevirAyarla(aktifFirmaId, arsivGun.kasaId, arsivGun.arsivId, yeniNakit - eskiNakit);
          }
        }
      }

      hareketEkle('Kayıt Güncelledi', `#${duzenlenenId} • ${seciliAd} • ${paraFormat(tutar)}`, eskiKayit.kasaId);
    }
    duzenlemeIptal();
    window._duzenlenenArsivGun = null;
  } else {
    const yeniId = Date.now();
    const yeniBanka = bankaAlaniAktif ? (banka || null) : null;
    const yeniHedefBanka = bankaModu === 'cift' ? hedefBanka : null;
    kayitlar.unshift({
      id: yeniId,
      firmaId: aktifFirmaId,
      kasaId: aktifKasaId,
      tarih: tarih,
      tur: seciliTur,
      ad: seciliAd,
      banka: yeniBanka,
      hedef_banka: yeniHedefBanka,
      aciklama: aciklama,
      tutar: tutar,
      makbuz_foto: geciciMakbuzFotolar[0] || null,
      makbuz_fotolar: geciciMakbuzFotolar.length ? [...geciciMakbuzFotolar] : null,
      muhasebe_islendi: false,
      kutu_siyah: false,
      kutu_mavi: false,
      kutu_kirmizi: false,
      olusturanId: kul ? kul.id : null,
      olusturanAd: kul ? kul.adSoyad : 'Bilinmiyor',
      olusturanKullanici: kul ? kul.kullaniciAdi : ''
    });
    hareketEkle('Yeni İşlem Ekledi', `#${yeniId} • ${tarihTr(tarih)} • ${seciliAd} • ${bankaOzetiMetin({ ad: seciliAd, banka: yeniBanka, hedef_banka: yeniHedefBanka })} • ${paraFormat(tutar)} • ${aciklama}${geciciMakbuzFotolar.length ? ' [📷 ' + geciciMakbuzFotolar.length + ' Makbuz]' : ''}`, aktifKasaId);
    document.getElementById('aciklama').value = '';
    const tEl = document.getElementById('tutar'); tEl.value = ''; tEl.dataset.sonDeger = '';
    makbuzFotoTemizle();
  }

  hafizayaKaydet();
  tabloyuCiz();
  aramayiCalistir();
}

/* ================= YÖNETİCİ: SAHA NAKİT TESLİM AL & ARŞİVLE ================= */
function teslimModalAc(kasaId) {
  if (!yetkiVarMi('tumKasaGor')) {
    alert('Saha kasasından nakit teslim alma yetkiniz yok.');
    return;
  }
  const kasa = kasaBul(kasaId);
  if (!kasa) return;
  teslimKaynakKasaId = kasaId;

  const ozet = kasaSahaOzetiHesapla(kasaId);
  const sorumlular = (kasa.yetkiliIds || []).map(id => (firmaKullanicilari().find(u => u.id === id) || {}).adSoyad).filter(Boolean).join(', ') || 'Atanmamış';
  const aktifIslemSayisi = firmaKayitlari().filter(k => k.kasaId === kasaId).length;

  document.getElementById('teslimModalOzet').innerHTML = `
    <div style="font-weight:bold; font-size:14.5px; margin-bottom:6px; color:#e65100;">🚚 ${htmlKacis(kasa.ad)} <span style="font-weight:normal; color:#555;">(${htmlKacis(sorumlular)})</span></div>
    <div class="dekont-satir"><span>Aktif İşlem Sayısı:</span><strong>${aktifIslemSayisi} adet</strong></div>
    <div class="dekont-satir"><span>Dünden Devreden:</span><strong>${paraFormat(ozet.devir)}</strong></div>
    <div class="dekont-satir"><span>+ Nakit Tahsilat:</span><strong style="color:#1b5e20;">${paraFormat(ozet.nakitTah)}</strong></div>
    <div class="dekont-satir"><span>- Nakit Masraf:</span><strong style="color:#b71c1c;">${paraFormat(ozet.nakitGid)}</strong></div>
    <div class="dekont-satir"><span>💳 Visa Tahsilat / Kart Gideri:</span><strong>${paraFormat(ozet.visaTah)} / ${paraFormat(ozet.visaGid)}</strong></div>
    <div class="dekont-satir"><span>📄 Çek Tahsilat:</span><strong>${paraFormat(ozet.cekTah)}</strong></div>
    <div class="dekont-satir"><span>📜 Senet Tahsilat:</span><strong>${paraFormat(ozet.senetTah)}</strong></div>
    <div class="dekont-tutar-kutu" style="margin-top:8px;">
      <span>ELDE KALAN NAKİT:</span>
      <span style="color:#1b5e20;">${paraFormat(ozet.gunSonu)}</span>
    </div>
  `;

  const hedefler = firmaKasalari().filter(k => k.aktif !== false && k.id !== kasaId);
  const hedefEl = document.getElementById('teslimHedefKasa');
  hedefEl.innerHTML = hedefler.map(k => `<option value="${k.id}">${htmlKacis(k.ad)}</option>`).join('');
  const ana = hedefler.find(k => k.tur === 'ana') || hedefler[0];
  if (ana) hedefEl.value = ana.id;

  const tutarEl = document.getElementById('teslimTutar');
  const onerilenTutar = Math.max(0, Number(ozet.gunSonu.toFixed(2)));
  tutarEl.value = sayiyiGirisFormatinaCevir(onerilenTutar);
  tutarEl.dataset.sonDeger = tutarEl.value;

  document.getElementById('teslimAciklama').value = `Saha teslimi: ${kasa.ad} ➔ ${ana ? ana.ad : 'Ana Kasa'}`;
  document.getElementById('teslimArsivleSec').checked = true;
  document.getElementById('teslimModal').style.display = 'flex';
}

function teslimModalKapat() {
  teslimKaynakKasaId = null;
  document.getElementById('teslimModal').style.display = 'none';
}

function teslimAlOnayla() {
  if (!yetkiVarMi('tumKasaGor') || !teslimKaynakKasaId) return;
  const sahaKasa = kasaBul(teslimKaynakKasaId);
  const hedefKasaId = document.getElementById('teslimHedefKasa').value;
  const hedefKasa = kasaBul(hedefKasaId);
  if (!sahaKasa || !hedefKasa) { alert('Hedef kasa seçilemedi.'); return; }

  const teslimTutar = tutarMetniniSayiyaCevir(document.getElementById('teslimTutar').value);
  const arsivle = document.getElementById('teslimArsivleSec').checked;
  const aciklama = document.getElementById('teslimAciklama').value.trim() || `Saha teslimi: ${sahaKasa.ad} ➔ ${hedefKasa.ad}`;

  if (isNaN(teslimTutar) || teslimTutar < 0) {
    alert('Lütfen geçerli bir teslimat tutarı girin.');
    return;
  }
  if (teslimTutar === 0 && !arsivle) {
    alert('0 ₺ teslimat için en azından arşivleme seçeneği açık olmalıdır.');
    return;
  }

  const ozet = kasaSahaOzetiHesapla(teslimKaynakKasaId);
  const aktifIslemSayisi = firmaKayitlari().filter(k => k.kasaId === teslimKaynakKasaId).length;
  if (teslimTutar === 0 && aktifIslemSayisi === 0 && Math.abs(ozet.devir) < 0.005) {
    alert('Bu saha kasasında teslim alınacak nakit veya arşivlenecek işlem bulunmuyor.');
    return;
  }
  if (teslimTutar > ozet.gunSonu + 0.005) {
    if (!confirm(`${sahaKasa.ad} kasasındaki elde kalan nakit (${paraFormat(ozet.gunSonu)}), girilen teslim tutarından (${paraFormat(teslimTutar)}) az görünüyor. Yine de devam edilsin mi?`)) return;
  }

  const kul = aktifKullaniciGetir();
  const tarih = bugunYerelIso();
  const yeniArsivId = Date.now() + 10;

  if (teslimTutar > 0) {
    const gidenId = Date.now();
    const gelenId = gidenId + 1;
    const ortak = {
      firmaId: aktifFirmaId,
      tarih: tarih,
      tur: 'transfer',
      banka: null,
      hedef_banka: null,
      aciklama: aciklama,
      tutar: teslimTutar,
      teslimArsivId: arsivle ? yeniArsivId : null,
      makbuz_foto: null,
      muhasebe_islendi: false,
      kutu_siyah: false,
      kutu_mavi: false,
      kutu_kirmizi: false,
      olusturanId: kul ? kul.id : null,
      olusturanAd: kul ? kul.adSoyad : 'Yönetici',
      olusturanKullanici: kul ? kul.kullaniciAdi : ''
    };
    kayitlar.unshift(
      { ...ortak, id: gidenId, kasaId: teslimKaynakKasaId, ad: 'Kasa Transferi (Giden)', hedef_kasa: hedefKasaId, transferEsId: gelenId },
      { ...ortak, id: gelenId, kasaId: hedefKasaId, ad: 'Kasa Transferi (Gelen)', kaynak_kasa: teslimKaynakKasaId, transferEsId: gidenId }
    );
    hareketEkle('Saha Nakit Teslim Aldı', `#${gidenId} • ${sahaKasa.ad} ➔ ${hedefKasa.ad} • ${paraFormat(teslimTutar)} • ${aciklama}`, teslimKaynakKasaId);
  }

  if (arsivle) {
    const sahaKayitlari = kayitlar.filter(k => k.firmaId === aktifFirmaId && k.kasaId === teslimKaynakKasaId);
    const devir = devirGetir(teslimKaynakKasaId);
    const kalanNakit = kasaNakitHesapla(teslimKaynakKasaId).gunSonu;
    arsivGunleri.unshift({
      arsivId: yeniArsivId,
      firmaId: aktifFirmaId,
      kasaId: teslimKaynakKasaId,
      tarih: tarih,
      devredilenTarih: tarih,
      dundenDevir: devir,
      gunSonuNakit: kalanNakit,
      teslimAlinanNakit: teslimTutar,
      teslimAlanAd: kul ? kul.adSoyad : 'Yönetici',
      kayitlar: sahaKayitlari.map(k => ({ ...k }))
    });
    hareketEkle('Saha Dönemi Arşivlendi', `${sahaKasa.ad} • ${sahaKayitlari.length} işlem arşivlendi • Teslim: ${paraFormat(teslimTutar)} • Kalan Devir: ${paraFormat(kalanNakit)}`, teslimKaynakKasaId);
    devirYaz(teslimKaynakKasaId, kalanNakit);
    kayitlar = kayitlar.filter(k => !(k.firmaId === aktifFirmaId && k.kasaId === teslimKaynakKasaId));
  }

  hafizayaKaydet();
  teslimModalKapat();
  ekraniGuncelle();
  alert(`✅ ${sahaKasa.ad} teslimatı tamamlandı (${paraFormat(teslimTutar)} -> ${hedefKasa.ad})${arsivle ? ' ve saha işlemleri Arşiv sekmesine alındı.' : '.'}`);
}

function duzenleBaslat(id) {
  let k = firmaKayitlari().find(x => x.id === id);
  let arsivGun = null;
  if (!k) {
    for (const gun of firmaArsivleri()) {
      const bul = (gun.kayitlar || []).find(x => x.id === id);
      if (bul) { k = bul; arsivGun = gun; break; }
    }
  }
  if (!k) return;
  if (!kaydiDuzeltebilirMi(k)) {
    alert('Bu kaydı düzeltme yetkiniz bulunmuyor.');
    return;
  }

  if (k.kasaId && k.kasaId !== aktifKasaId) kasaSec(k.kasaId);
  duzenlenenId = id;
  window._duzenlenenArsivGun = arsivGun;
  document.getElementById('formKutu').classList.add('duzenleme-modu');
  document.getElementById('duzenleUyari').style.display = 'flex';
  document.getElementById('kaydetBtn').innerText = 'GÜNCELLE';

  if (kayitTransferMi(k)) {
    kalemSec('transfer', 'Kasa Transferi', 'kasa', 'kasa', true);
    kasaTransferSecenekleriniDoldur();
    const kaynakEl = document.getElementById('kaynakKasaSecim');
    const hedefEl = document.getElementById('hedefKasaSecim');
    if (k.ad === 'Kasa Transferi (Giden)') {
      if (kaynakEl && k.kasaId) kaynakEl.value = k.kasaId;
      if (typeof kaynakKasaDegisti === 'function') kaynakKasaDegisti();
      if (hedefEl && k.hedef_kasa) hedefEl.value = k.hedef_kasa;
    } else {
      if (kaynakEl && k.kaynak_kasa) kaynakEl.value = k.kaynak_kasa;
      if (typeof kaynakKasaDegisti === 'function') kaynakKasaDegisti();
      if (hedefEl && k.kasaId) hedefEl.value = k.kasaId;
    }
  } else {
    const ilgiliBtn = Array.from(document.querySelectorAll('.kalem-btn[data-ad]')).find(b => b.getAttribute('data-ad') === k.ad);
    if (ilgiliBtn) {
      kalemSec(ilgiliBtn.getAttribute('data-tur'), k.ad, ilgiliBtn.getAttribute('data-banka'), ilgiliBtn.getAttribute('data-tema'), true);
    }
  }

  document.getElementById('tarih').value = k.tarih;
  bankaSelect.value = k.banka || '';
  hedefBankaSelect.value = k.hedef_banka || '';
  document.getElementById('aciklama').value = k.aciklama === '-' ? '' : k.aciklama;
  const tEl = document.getElementById('tutar'); tEl.value = sayiyiGirisFormatinaCevir(k.tutar); tEl.dataset.sonDeger = tEl.value;

  if (k.makbuz_fotolar && Array.isArray(k.makbuz_fotolar)) {
    geciciMakbuzFotolar = [...k.makbuz_fotolar];
  } else if (k.makbuz_foto) {
    geciciMakbuzFotolar = [k.makbuz_foto];
  } else {
    geciciMakbuzFotolar = [];
  }
  makbuzOnizlemeGuncelle();

  sekmeAc('islem-yap');
  document.getElementById('formKutu').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function duzenlemeIptal() {
  duzenlenenId = null;
  window._duzenlenenArsivGun = null;
  document.getElementById('formKutu').classList.remove('duzenleme-modu');
  document.getElementById('duzenleUyari').style.display = 'none';
  document.getElementById('kaydetBtn').innerText = 'KAYDET';
  document.getElementById('aciklama').value = '';
  const tEl = document.getElementById('tutar'); tEl.value = ''; tEl.dataset.sonDeger = '';
  makbuzFotoTemizle();
}

function renkKutuDegistir(id, renk) {
  if (!yetkiVarMi('kutuIsaretle')) {
    alert('Kutu işaretleme yetkiniz yok.');
    return;
  }

  const alanMap = { siyah: 'kutu_siyah', mavi: 'kutu_mavi', kirmizi: 'kutu_kirmizi' };
  const alan = alanMap[renk];
  if (!alan) return;

  let hedefKayit = null;
  const uygula = (item) => {
    hedefKayit = item;
    const mevcut = renk === 'siyah' ? Boolean(item.kutu_siyah || item.muhasebe_islendi) : Boolean(item[alan]);
    const yeni = !mevcut;
    item[alan] = yeni;
    if (renk === 'siyah') item.muhasebe_islendi = yeni;
    return yeni;
  };

  let yeniDurum = false;
  const aktifIdx = kayitlar.findIndex(k => k.id === id && k.firmaId === aktifFirmaId);
  if (aktifIdx > -1) {
    yeniDurum = uygula(kayitlar[aktifIdx]);
  } else {
    for (const gun of firmaArsivleri()) {
      const arsivIdx = (gun.kayitlar || []).findIndex(k => k.id === id);
      if (arsivIdx > -1) {
        yeniDurum = uygula(gun.kayitlar[arsivIdx]);
        break;
      }
    }
  }

  if (hedefKayit) {
    hareketEkle(
      'Kutu İşaretledi',
      `#${id} • ${renk.toUpperCase()} kutu -> ${yeniDurum ? 'İşaretlendi' : 'Kaldırıldı'} || Tarih: ${tarihTr(hedefKayit.tarih)} • Tür: ${hedefKayit.ad} • Banka: ${bankaOzetiMetin(hedefKayit)} • Tutar: ${paraFormat(hedefKayit.tutar)} • Açıklama: "${hedefKayit.aciklama}"`,
      hedefKayit.kasaId
    );
  }

  hafizayaKaydet();
  tabloyuCiz();
  if (document.getElementById('panel-arsiv').classList.contains('aktif')) arsiviCiz();
  if (document.getElementById('panel-arama').classList.contains('aktif')) aramayiCalistir();
}

function ucKutuHtmlOlustur(k) {
  const siyahAktif = Boolean(k.kutu_siyah || k.muhasebe_islendi);
  const maviAktif = Boolean(k.kutu_mavi);
  const kirmiziAktif = Boolean(k.kutu_kirmizi);

  return `
    <span class="uc-kutu-grup">
      <button type="button" class="renk-kutu kutu-siyah ${siyahAktif ? 'secili' : ''}" onclick="renkKutuDegistir(${k.id}, 'siyah')" title="1. Kutu (Siyah)">${siyahAktif ? '✓' : ''}</button>
      <button type="button" class="renk-kutu kutu-mavi ${maviAktif ? 'secili' : ''}" onclick="renkKutuDegistir(${k.id}, 'mavi')" title="2. Kutu (Mavi)">${maviAktif ? '✓' : ''}</button>
      <button type="button" class="renk-kutu kutu-kirmizi ${kirmiziAktif ? 'secili' : ''}" onclick="renkKutuDegistir(${k.id}, 'kirmizi')" title="3. Kutu (Kırmızı)">${kirmiziAktif ? '✓' : ''}</button>
    </span>
  `;
}

function filtreDegistir() {
  sadeceIslenmeyenler = !sadeceIslenmeyenler;
  const btn = document.getElementById('filtreBtn');
  if (sadeceIslenmeyenler) {
    btn.classList.add('filtre-aktif');
    btn.innerText = '📋 Tüm Kayıtları Göster';
  } else {
    btn.classList.remove('filtre-aktif');
    btn.innerText = '⏳ Sadece İşlenmeyenler';
  }
  tabloyuCiz();
}

function kayitSil(id) {
  let k = firmaKayitlari().find(x => x.id === id);
  let arsivGun = null;
  if (!k) {
    for (const gun of firmaArsivleri()) {
      const bul = (gun.kayitlar || []).find(x => x.id === id);
      if (bul) { k = bul; arsivGun = gun; break; }
    }
  }
  if (!k) return;
  if (!kaydiSilebilirMi(k)) {
    alert('Bu kaydı silme yetkiniz bulunmuyor.');
    return;
  }

  const firmaId = k.firmaId || aktifFirmaId;
  const transferMi = kayitTransferMi(k);
  const esListesi = transferMi ? esTransferKayitlariniTopla(k) : [];
  const silinecekler = [k];
  esListesi.forEach(esBilgi => {
    if (esBilgi && esBilgi.kayit && !silinecekler.some(s => s.id === esBilgi.kayit.id)) {
      silinecekler.push(esBilgi.kayit);
    }
  });

  // Yetim transferId eşleşmelerini de topla
  if (transferMi) {
    const anaId = Number(k.id);
    const esId = k.transferEsId != null ? Number(k.transferEsId) : null;
    kayitlar.forEach(item => {
      if (item.firmaId !== firmaId) return;
      if ((esId != null && Number(item.id) === esId) || (kayitTransferMi(item) && Number(item.transferEsId) === anaId)) {
        if (!silinecekler.some(s => s.id === item.id)) silinecekler.push(item);
      }
    });
    arsivGunleri.forEach(gun => {
      if (gun.firmaId !== firmaId) return;
      (gun.kayitlar || []).forEach(item => {
        if ((esId != null && Number(item.id) === esId) || (kayitTransferMi(item) && Number(item.transferEsId) === anaId)) {
          if (!silinecekler.some(s => s.id === item.id)) silinecekler.push(item);
        }
      });
    });
  }

  // Bu transferin bağlı olduğu arşiv dönemlerini tespit et
  const etkilenenArsivGunleri = [];
  const ekleArsivGun = (gun) => {
    if (!gun) return;
    if (!etkilenenArsivGunleri.some(g => g.arsivId === gun.arsivId)) etkilenenArsivGunleri.push(gun);
  };
  if (arsivGun) ekleArsivGun(arsivGun);
  esListesi.forEach(esBilgi => { if (esBilgi && esBilgi.arsivGun) ekleArsivGun(esBilgi.arsivGun); });
  if (transferMi) {
    const silinecekIdSet = new Set(silinecekler.map(s => Number(s.id)));
    const teslimArsivIdSet = new Set(silinecekler.map(s => s.teslimArsivId).filter(Boolean));
    arsivGunleri.forEach(gun => {
      if (gun.firmaId !== firmaId) return;
      if (teslimArsivIdSet.has(gun.arsivId)) ekleArsivGun(gun);
      else if ((gun.kayitlar || []).some(item => silinecekIdSet.has(Number(item.id)))) ekleArsivGun(gun);
    });
  }

  const teslimArsivGunleri = etkilenenArsivGunleri.filter(gun => {
    return gun.teslimAlinanNakit !== undefined || silinecekler.some(s => s.teslimArsivId === gun.arsivId);
  });

  const esIsimleri = esListesi.map(e => kasaAdi(e.kayit.kasaId)).filter(Boolean);
  let mesaj;
  if (transferMi) {
    if (teslimArsivGunleri.length > 0 && esListesi.length > 0) {
      mesaj = `Bu kasa transferi silindiğinde karşı kasadaki eş kayıt da silinir (${esIsimleri.join(', ')}) ve bu teslimatla arşive alınan işlemler tekrar aktif İşlemler listesine geri döndürülür. Emin misiniz?`;
    } else if (teslimArsivGunleri.length > 0) {
      mesaj = `Bu kasa transferi silindiğinde bu teslimatla arşive alınan işlemler tekrar aktif İşlemler listesine geri döndürülür ve kasa bakiyesi eski haline döner. Emin misiniz?`;
    } else if (esListesi.length > 0) {
      mesaj = `Bu kasa transferi silindiğinde karşı kasadaki eş kayıt(lar) da silinir (${esIsimleri.join(', ')}) ve bakiyeler eski haline döner. Emin misiniz?`;
    } else {
      mesaj = 'Bu kasa transfer kaydının eş kaydı bulunamadı. Sadece bu satır silinecek. Emin misiniz?';
    }
  } else {
    mesaj = 'Bu satırı defterden silmek istediğinize emin misiniz?';
  }

  if (!confirm(mesaj)) return;

  const silinecekIdSet = new Set(silinecekler.map(s => Number(s.id)));

  // Aktif listeden sil
  silinecekler.forEach(s => {
    const aktifVar = kayitlar.some(item => item.firmaId === firmaId && Number(item.id) === Number(s.id));
    if (aktifVar) {
      kayitlar = kayitlar.filter(item => !(item.firmaId === firmaId && Number(item.id) === Number(s.id)));
      hareketEkle('Kayıt Sildi', `#${s.id} • ${s.ad} • ${paraFormat(s.tutar)}`, s.kasaId);
    }
  });

  // Arşivdeki normal (teslim-arşivi olmayan) kaydı silerken arşiv ve devir bakiyesini de güncelle
  if (!transferMi && arsivGun) {
    const onceki = arsivGun.kayitlar || [];
    const silinenNakit = kayitNakitEtkisi(k);
    arsivGun.kayitlar = onceki.filter(x => Number(x.id) !== Number(k.id));
    if (Math.abs(silinenNakit) > 0.0001) {
      kasaArsivSonrasiDevirAyarla(firmaId, arsivGun.kasaId, arsivGun.arsivId, -silinenNakit);
    }
    hareketEkle('Arşivden Sildi', `#${k.id} • ${k.ad} • ${paraFormat(k.tutar)}`, k.kasaId);
  }

  // Transfer silinmesinde etkilenen arşiv dönemlerini işle
  if (transferMi) {
    etkilenenArsivGunleri.forEach(gun => {
      const gunKayitlari = gun.kayitlar || [];
      const gunIcindekiSilinenler = gunKayitlari.filter(item => silinecekIdSet.has(Number(item.id)));
      gunIcindekiSilinenler.forEach(s => {
        hareketEkle('Arşivden Sildi', `#${s.id} • ${s.ad} • ${paraFormat(s.tutar)}`, s.kasaId);
      });

      const gunTeslimArsiviMi = teslimArsivGunleri.some(tg => tg.arsivId === gun.arsivId);
      let silinenCashDelta = -gunIcindekiSilinenler.reduce((sum, s) => sum + kayitNakitEtkisi(s), 0);

      if (gunTeslimArsiviMi) {
        if (gunIcindekiSilinenler.length === 0 && (gun.teslimAlinanNakit || 0) > 0) {
          silinenCashDelta = parseFloat(gun.teslimAlinanNakit) || 0;
        }
        const geriSayi = arsivDonemiGeriAlInternal(gun, {
          silinenTransferCashDelta: silinenCashDelta,
          haricTutIdler: Array.from(silinecekIdSet)
        });
        hareketEkle(
          'Teslimat İptal / Arşivden Çıkarıldı',
          `${tarihTr(gun.tarih)} • Transfer silindiği için ${geriSayi} işlem aktif İşlemler listesine geri alındı.`,
          gun.kasaId
        );
      } else {
        gun.kayitlar = gunKayitlari.filter(item => !silinecekIdSet.has(Number(item.id)));
        if (Math.abs(silinenCashDelta) > 0.0001) {
          kasaArsivSonrasiDevirAyarla(firmaId, gun.kasaId, gun.arsivId, silinenCashDelta);
        }
      }
    });
  }

  hafizayaKaydet();
  ekraniGuncelle();
}

function gunuDevret() {
  if (!yetkiVarMi('gunuDevret')) {
    alert('Günü devretme yetkiniz yok.');
    return;
  }
  const kasa = kasaBul(aktifKasaId);
  if (!kasa || !kasaErisimi(kasa)) return;

  const kasaKayitlari = firmaKayitlari().filter(k => k.kasaId === aktifKasaId);
  const devir = devirGetir(aktifKasaId);
  const gunSonu = kasaNakitHesapla(aktifKasaId).gunSonu;
  const aktifTarih = document.getElementById('tarih').value || bugunIso;

  if (kasaKayitlari.length === 0 && devir === 0) {
    alert('Devredilecek kayıt veya devir bakiyesi bulunmuyor.');
    return;
  }

  if (confirm(`[${kasa.ad}] Gün Sonu Nakit (${paraFormat(gunSonu)}) yarının "Dünden Devreden" tutarı olacak. Bu kasadaki ${kasaKayitlari.length} işlem (makbuz fotoğraflarıyla birlikte) "Arşiv" sekmesine aktarılıyor. Onaylıyor musunuz?`)) {
    arsivGunleri.unshift({
      arsivId: Date.now(),
      firmaId: aktifFirmaId,
      kasaId: aktifKasaId,
      tarih: aktifTarih,
      devredilenTarih: bugunIso,
      dundenDevir: devir,
      gunSonuNakit: gunSonu,
      kayitlar: kasaKayitlari.map(k => ({ ...k }))
    });

    hareketEkle('Günü Devretti', `${tarihTr(aktifTarih)} • ${kasaKayitlari.length} işlem arşive alındı • Devreden: ${paraFormat(gunSonu)}`, aktifKasaId);
    devirYaz(aktifKasaId, gunSonu);
    kayitlar = kayitlar.filter(k => !(k.firmaId === aktifFirmaId && k.kasaId === aktifKasaId));

    hafizayaKaydet();
    ekraniGuncelle();
    alert(`[${kasa.ad}] işlemleri (${tarihTr(aktifTarih)}) Arşiv sekmesine kaydedildi. Yeni devreden: ${paraFormat(gunSonu)}`);
  }
}

/* ================= ÖZET, GENEL BAKIŞ & TABLO ÇİZİMİ ================= */
function kalemKapsamSec(kapsam) {
  kalemKapsami = kapsam;
  ['aktif', 'aralik', 'hepsi'].forEach(k => {
    document.getElementById('kapsam-' + k).classList.toggle('aktif', k === kapsam);
  });
  kalemToplamlariniGuncelle();
}

function tumKayitlariGetir(kaynakBilgili = false, kasaFiltre = null) {
  const liste = [];
  firmaKayitlari().forEach(k => {
    if (kasaFiltre && k.kasaId !== kasaFiltre) return;
    liste.push(kaynakBilgili ? { ...k, _kaynak: 'Aktif' } : k);
  });
  firmaArsivleri().forEach(g => {
    const kasa = kasaBul(g.kasaId);
    if (!kasa) return;
    if (kasaFiltre && g.kasaId !== kasaFiltre) return;
    const arsivOk = yetkiVarMi('tumKasaGor') || yetkiVarMi('arsivGor') || kasa.tur === 'saha';
    if (!arsivOk) return;
    (g.kayitlar || []).forEach(k => liste.push(kaynakBilgili ? { ...k, _kaynak: 'Arşiv' } : k));
  });
  return liste;
}

function gorunurTumKayitlar(kaynakBilgili = false) {
  return tumKayitlariGetir(kaynakBilgili).filter(k => {
    const kasa = kasaBul(k.kasaId);
    return kasa && kasaKayitGorunur(k, kasa);
  });
}

function kalemToplamlariniGuncelle() {
  const kasa = kasaBul(aktifKasaId);
  if (!kasa || !kasaOzetGorebilir(kasa)) return;

  let kaynakKayitlar = [];
  const bas = document.getElementById('kalemBasTarih').value;
  const bit = document.getElementById('kalemBitTarih').value;
  const baslikEl = document.getElementById('kalemBaslikMetni');

  if (kalemKapsami === 'aktif') {
    kaynakKayitlar = firmaKayitlari().filter(k => k.kasaId === aktifKasaId);
    baslikEl.innerText = `Kalem Bazlı İşlem Toplamları – ${kasa.ad} (Aktif Dönem)`;
  } else if (kalemKapsami === 'aralik') {
    kaynakKayitlar = tumKayitlariGetir(false, aktifKasaId).filter(k => {
      if (bas && k.tarih < bas) return false;
      if (bit && k.tarih > bit) return false;
      return true;
    });
    const aralikMetni = (bas || bit) ? `${tarihTr(bas) || '...'} - ${tarihTr(bit) || '...'}` : 'Tüm Tarihler';
    baslikEl.innerText = `Kalem Bazlı İşlem Toplamları – ${kasa.ad} (${aralikMetni})`;
  } else {
    kaynakKayitlar = tumKayitlariGetir(false, aktifKasaId);
    baslikEl.innerText = `Kalem Bazlı İşlem Toplamları – ${kasa.ad} (Aktif + Arşiv Tümü)`;
  }

  const T = {};
  kaynakKayitlar.forEach(k => {
    T[k.ad] = (T[k.ad] || 0) + (parseFloat(k.tutar) || 0);
  });
  const g = (...adlar) => adlar.reduce((s, ad) => s + (T[ad] || 0), 0);
  const sahaMi = kasa.tur === 'saha';
  const yaz = (id, v) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerText = paraFormat(v);
    const kutu = el.closest('.mini-kutu');
    if (!kutu) return;
    const sahaKalemi = kutu.getAttribute('data-saha-kalem') === '1';
    const yetkili = !sahaMi || sahaKalemi;
    kutu.style.display = (yetkili && Math.abs(v) > 0.005) ? '' : 'none';
  };

  yaz('topNakitTahsilat', g('Nakit Tahsilat'));
  yaz('topVisaTahsilat', g('Visa Tahsilat'));
  yaz('topCekTahsilat', g('Çek Tahsilat', 'Çek Senet Tahsilat', 'Bankaya Giren Çek Senet Tahsilatı'));
  yaz('topSenetTahsilat', g('Senet Tahsilat'));
  yaz('topBankayaGelen', g('Bankaya Gelen'));
  yaz('topMailOrderTahsilat', g('Mail Order Tahsilat'));

  yaz('topNakitOdeme', g('Nakit Ödeme'));
  yaz('topVisaOdemeleri', g('Visa Ödeme', 'Visa Ödemeleri'));
  yaz('topBankaHavalesi', g('Havale Ödeme', 'Banka Havalesi', 'Bankadan Ödeme'));
  yaz('topMailOrderOdeme', g('Mail Order Ödeme'));
  yaz('topCekSenetOdeme', g('Çek Senet Ödeme'));

  yaz('topNakitGider', g('Nakit Gider'));
  yaz('topVisaGider', g('Visa Gider', 'Visa Gider/Ödeme'));
  yaz('topBankaGideri', g('Banka Gider', 'Banka Gideri'));
  yaz('topBankaKesinti', g('Banka Kesintiler', 'Banka Kesintisi/Gider'));

  yaz('topBankayaYatan', g('Bankaya Yatan'));
  yaz('topBankadanCekilen', g('Bankadan Çekilen'));
  yaz('topBankaTransfer', g('Banka Transfer', 'Bankadan Bankaya Transfer'));
  yaz('topBankaCekSenetOdemesi', g('Çek Senet Ödemesi'));

  yaz('topKasaTrfGelen', g('Kasa Transferi (Gelen)'));
  yaz('topKasaTrfGiden', g('Kasa Transferi (Giden)'));

  yaz('topSatinAlma', g('Satın Alma'));
  yaz('topSatis', g('Satış'));
  yaz('topDevir', g('Devir'));
}

function bankaEtiketiOlustur(k) {
  if (k.ad === 'Kasa Transferi (Giden)') {
    return `<span class="banka-rozet kasa-trf-rozet">${htmlKacis(kasaAdi(k.kasaId))} ➔ ${htmlKacis(kasaAdi(k.hedef_kasa))}</span>`;
  }
  if (k.ad === 'Kasa Transferi (Gelen)') {
    return `<span class="banka-rozet kasa-trf-rozet">${htmlKacis(kasaAdi(k.kaynak_kasa))} ➔ ${htmlKacis(kasaAdi(k.kasaId))}</span>`;
  }
  if (k.ad === 'Banka Transfer' || k.ad === 'Bankadan Bankaya Transfer') {
    return `<span class="banka-rozet">${htmlKacis(k.banka)} ➔ ${htmlKacis(k.hedef_banka)}</span>`;
  }
  if (k.banka) {
    return `<span class="banka-rozet">${htmlKacis(k.banka)}</span>`;
  }
  return '';
}

function satirSinifVeIsaret(k) {
  let etiketSinif = 'etiket-gelir', tutarSinif = 'tutar-gelir', isaret = '+';
  if (k.tur === 'gider') { etiketSinif = 'etiket-gider'; tutarSinif = 'tutar-gider'; isaret = '-'; }
  else if (k.tur === 'transfer') { etiketSinif = 'etiket-transfer'; tutarSinif = 'tutar-transfer'; isaret = '⇄'; }
  else if (k.tur === 'bakiye') {
    etiketSinif = 'etiket-bakiye';
    tutarSinif = 'tutar-bakiye';
    isaret = (k.ad === 'Devir' || k.ad === 'Satın Alma' || k.ad === 'Alacak Ekle') ? '+' : (k.ad === 'Satış' || k.ad === 'Borç Ekle' ? '-' : '•');
  }
  return { etiketSinif, tutarSinif, isaret };
}

function satirHtmlOlustur(k, opsiyonlar = {}) {
  const { kaynakEtiketi = '', duzenlenebilir = true, silinebilir = true } = opsiyonlar;
  const t = parseFloat(k.tutar) || 0;
  const isaretli = Boolean(k.kutu_siyah || k.muhasebe_islendi);
  const { etiketSinif, tutarSinif, isaret } = satirSinifVeIsaret(k);

  const bankaBilgi = bankaEtiketiOlustur(k);
  const acanEtiketi = `<span class="acan-rozet">👤 ${htmlKacis(k.olusturanAd || 'Yönetici')}</span>`;
  const fotoSayisi = (k.makbuz_fotolar && k.makbuz_fotolar.length) || (k.makbuz_foto ? 1 : 0);
  const fotoRozeti = fotoSayisi
    ? `<button type="button" class="foto-rozet-btn" onclick="dekontAc(${k.id})" title="Kayıtlı Makbuz Fotoğraflarını Gör">📷 ${fotoSayisi > 1 ? fotoSayisi + ' Makbuz' : 'Makbuz'}</button>`
    : '';
  const dekontBtn = `<button class="islem-btn dekont-btn" onclick="dekontAc(${k.id})" title="Makbuz & Fotoğraf">🧾</button>`;
  const duzenleBtn = (duzenlenebilir && kaydiDuzeltebilirMi(k))
    ? `<button class="islem-btn duzenle-btn" onclick="duzenleBaslat(${k.id})" title="Kaydı Düzelt">✏️</button>`
    : '';
  const silBtn = (silinebilir && kaydiSilebilirMi(k))
    ? `<button class="islem-btn sil-btn" onclick="kayitSil(${k.id})" title="Sil">🗑️</button>`
    : '';

  return `
    <tr class="${isaretli ? 'islendi-satir' : ''}">
      <td>${tarihTr(k.tarih)}</td>
      <td><span class="etiket ${etiketSinif}">${htmlKacis(k.ad)}</span>${kaynakEtiketi}</td>
      <td>${acanEtiketi}${bankaBilgi}<span class="aciklama-metin">${htmlKacis(k.aciklama)}</span>${fotoRozeti}</td>
      <td class="${tutarSinif}">${isaret} ${paraFormat(t)}</td>
      <td style="text-align:center;">${ucKutuHtmlOlustur(k)}</td>
      <td style="text-align:center; white-space:nowrap;">${dekontBtn}${duzenleBtn}${silBtn}</td>
    </tr>
  `;
}

function mobilKartHtmlOlustur(k, opsiyonlar = {}) {
  const { kaynakEtiketi = '', duzenlenebilir = true, silinebilir = true } = opsiyonlar;
  const t = parseFloat(k.tutar) || 0;
  const isaretli = Boolean(k.kutu_siyah || k.muhasebe_islendi);
  const { etiketSinif, tutarSinif, isaret } = satirSinifVeIsaret(k);

  const bankaBilgi = bankaEtiketiOlustur(k);
  const acanEtiketi = `<span class="acan-rozet">👤 ${htmlKacis(k.olusturanAd || 'Yönetici')}</span>`;
  const fotoSayisi = (k.makbuz_fotolar && k.makbuz_fotolar.length) || (k.makbuz_foto ? 1 : 0);
  const fotoRozeti = fotoSayisi
    ? `<button type="button" class="foto-rozet-btn" onclick="dekontAc(${k.id})">📷 ${fotoSayisi > 1 ? fotoSayisi + ' Makbuz' : 'Makbuz'}</button>`
    : '';
  const dekontBtn = `<button class="islem-btn dekont-btn" onclick="dekontAc(${k.id})" title="Makbuz">🧾</button>`;
  const duzenleBtn = (duzenlenebilir && kaydiDuzeltebilirMi(k))
    ? `<button class="islem-btn duzenle-btn" onclick="duzenleBaslat(${k.id})" title="Düzenle">✏️</button>`
    : '';
  const silBtn = (silinebilir && kaydiSilebilirMi(k))
    ? `<button class="islem-btn sil-btn" onclick="kayitSil(${k.id})" title="Sil">🗑️</button>`
    : '';

  return `
    <div class="mobil-kart ${isaretli ? 'islendi-satir' : ''}">
      <div class="mobil-kart-ust">
        <div>
          <span class="mobil-kart-tarih">📅 ${tarihTr(k.tarih)}</span>
          <span class="etiket ${etiketSinif}" style="margin-left:3px;">${htmlKacis(k.ad)}</span>${kaynakEtiketi}
        </div>
        <div class="mobil-kart-tutar ${tutarSinif}">${isaret} ${paraFormat(t)}</div>
      </div>
      <div class="mobil-kart-aciklama">
        ${acanEtiketi}${bankaBilgi}<span class="aciklama-metin">${htmlKacis(k.aciklama)}</span>${fotoRozeti}
      </div>
      <div class="mobil-kart-alt">
        ${ucKutuHtmlOlustur(k)}
        <div class="mobil-butonlar">${dekontBtn}${duzenleBtn}${silBtn}</div>
      </div>
    </div>
  `;
}

function tabloyuCiz() {
  const govde = document.getElementById('defterGovde');
  const mobilListe = document.getElementById('defterMobilListe');
  const kasa = kasaBul(aktifKasaId);
  if (!kasa) {
    govde.innerHTML = '';
    mobilListe.innerHTML = '';
    return;
  }

  let govdeHtml = '', mobilHtml = '';
  gorunurAktifKayitlar().forEach(k => {
    const isaretli = Boolean(k.kutu_siyah || k.muhasebe_islendi);
    if (sadeceIslenmeyenler && isaretli) return;
    govdeHtml += satirHtmlOlustur(k);
    mobilHtml += mobilKartHtmlOlustur(k);
  });

  if (govdeHtml === '') {
    govdeHtml = '<tr><td colspan="6" style="text-align:center; color:#888; padding:25px;">Gösterilecek kayıt yok.</td></tr>';
    mobilHtml = '<div style="text-align:center; color:#888; padding:20px; background:#faf7f2; border-radius:8px;">Gösterilecek kayıt yok.</div>';
  }
  govde.innerHTML = govdeHtml;
  mobilListe.innerHTML = mobilHtml;

  if (kasaOzetGorebilir(kasa)) {
    const T = {};
    firmaKayitlari().forEach(k => {
      if (k.kasaId !== aktifKasaId || k.tur === 'bakiye') return;
      T[k.ad] = (T[k.ad] || 0) + (parseFloat(k.tutar) || 0);
    });
    const g = (...adlar) => adlar.reduce((s, ad) => s + (T[ad] || 0), 0);
    const nakit = kasaNakitHesapla(aktifKasaId);

    document.getElementById('ozetGirenNakit').innerText = paraFormat(nakit.giren);
    document.getElementById('ozetCikanNakit').innerText = paraFormat(nakit.cikan);
    const gsEl = document.getElementById('ozetGunSonuNakit');
    gsEl.innerText = paraFormat(nakit.gunSonu);
    gsEl.dataset.deger = nakit.gunSonu;

    const visaGelen = g('Visa Tahsilat', 'Mail Order Tahsilat');
    const visaCikan = g('Visa Gider', 'Visa Ödeme', 'Mail Order Ödeme', 'Visa Ödemeleri', 'Visa Gider/Ödeme');
    document.getElementById('ozetVisaGelen').innerText = paraFormat(visaGelen);
    document.getElementById('ozetVisaCikan').innerText = paraFormat(visaCikan);
    document.getElementById('ozetVisaNet').innerText = paraFormat(visaGelen);

    const bankaGelen = g('Bankaya Gelen', 'Bankaya Yatan', 'Çek Tahsilat', 'Çek Senet Tahsilat', 'Bankaya Giren Çek Senet Tahsilatı');
    const bankaCikan = g('Bankadan Ödeme', 'Havale Ödeme', 'Banka Havalesi', 'Çek Senet Ödeme', 'Çek Senet Ödemesi', 'Bankadan Çekilen', 'Banka Gider', 'Banka Gideri', 'Banka Kesintiler', 'Banka Kesintisi/Gider');
    document.getElementById('ozetBankaGelen').innerText = paraFormat(bankaGelen);
    document.getElementById('ozetBankaCikan').innerText = paraFormat(bankaCikan);
    document.getElementById('ozetBankaNet').innerText = paraFormat(bankaGelen - bankaCikan);

    const sahaOzet = kasaSahaOzetiHesapla(aktifKasaId);
    const cekEl = document.getElementById('ozetSahaCekToplam');
    const senetEl = document.getElementById('ozetSahaSenetToplam');
    const cekSenetEl = document.getElementById('ozetSahaCekSenetToplam');
    if (cekEl) cekEl.innerText = paraFormat(sahaOzet.cekTah);
    if (senetEl) senetEl.innerText = paraFormat(sahaOzet.senetTah);
    if (cekSenetEl) cekSenetEl.innerText = paraFormat(sahaOzet.cekTah + sahaOzet.senetTah);

    kalemToplamlariniGuncelle();
  }

  genelBakisCiz();
  kasaCubugunuCiz(erisilebilirKasalar());
  aktifKasaBasliklariniGuncelle();
}

function genelBakisCiz() {
  const kutu = document.getElementById('kasalarGenelBakis');
  if (!kutu) return;
  kutu.style.display = 'none';
  return;
}

/* ================= ARŞİV, ARAMA & HAREKET KAYDI ================= */
function arsiviCiz() {
  const kasa = kasaBul(aktifKasaId);
  if (!kasa) return;
  const ozetGor = kasaOzetGorebilir(kasa);
  if (!ozetGor && !(yetkiVarMi('arsivGor') && kasaErisimi(kasa))) return;

  const bas = document.getElementById('arsivBaslangic').value;
  const bit = document.getElementById('arsivBitis').value;
  const kapsayici = document.getElementById('arsivIcerik');
  kapsayici.innerHTML = '';

  const filtrelenen = firmaArsivleri().filter(g => {
    if (g.kasaId !== aktifKasaId) return false;
    if (!bas && !bit) return true;

    const gunKayitlari = g.kayitlar || [];
    return gunKayitlari.some(k => {
      if (!k.tarih) return false;
      if (bas && k.tarih < bas) return false;
      if (bit && k.tarih > bit) return false;
      return true;
    });
  });

  if (filtrelenen.length === 0) {
    kapsayici.innerHTML = '<div class="arsiv-gun-karti" style="text-align:center; color:#777; padding:25px;">Bu kasa için seçili tarih aralığında arşivlenmiş dönem bulunamadı.</div>';
    return;
  }

  const geriAlYetkisi = yetkiVarMi('tumKasaGor') || yetkiVarMi('gunuDevret');
  let toplamHtml = '';
  filtrelenen.forEach(gun => {
    let gunKayitlari = (gun.kayitlar || []).filter(k => kasaKayitGorunur(k, kasa));
    if (bas || bit) {
      gunKayitlari = gunKayitlari.filter(k => {
        if (!k.tarih) return false;
        if (bas && k.tarih < bas) return false;
        if (bit && k.tarih > bit) return false;
        return true;
      });
    }
    const satirlarHtml = gunKayitlari.map(k => satirHtmlOlustur(k, { duzenlenebilir: true, silinebilir: true })).join('');
    const mobilHtml = gunKayitlari.map(k => mobilKartHtmlOlustur(k, { duzenlenebilir: true, silinebilir: true })).join('');

    const teslimRozet = gun.teslimAlinanNakit !== undefined
      ? `<span>🤝 Teslim Alınan: <strong>${paraFormat(gun.teslimAlinanNakit)}</strong></span>`
      : '';
    const geriAlBtn = geriAlYetkisi
      ? `<button type="button" class="aksiyon-btn" style="padding:4px 9px; font-size:12px;" onclick="arsivDonemiGeriAlKullanici(${gun.arsivId})" title="Bu dönemdeki işlemleri arşivden çıkarıp aktif İşlemler listesine geri al">↩️ Arşivden Çıkar</button>`
      : '';

    const ozetHtml = ozetGor
      ? `<div class="arsiv-ozet-etiketler">
           <span>Devreden: <strong>${paraFormat(gun.dundenDevir || 0)}</strong></span>
           ${teslimRozet}
           <span>Dönem Sonu Nakit: <strong>${paraFormat(gun.gunSonuNakit || 0)}</strong></span>
           ${geriAlBtn}
         </div>`
      : (geriAlBtn ? `<div class="arsiv-ozet-etiketler">${geriAlBtn}</div>` : '');

    toplamHtml += `
      <div class="arsiv-gun-karti">
        <div class="arsiv-gun-baslik">
          <span>📅 Dönem Tarihi: ${tarihTr(gun.tarih)} (${gunKayitlari.length} işlem)</span>
          ${ozetHtml}
        </div>
        <div class="tablo-sarmal">
          <table>
            <thead>
              <tr>
                <th style="width:105px;">Tarih</th>
                <th style="width:215px;">İşlem Türü</th>
                <th>Banka &amp; Açıklama</th>
                <th style="text-align:right; width:140px;">Tutar</th>
                <th style="width:95px; text-align:center;">3 Kutu</th>
                <th style="width:145px; text-align:center;">İşlem</th>
              </tr>
            </thead>
            <tbody>${satirlarHtml || '<tr><td colspan="6" style="text-align:center; color:#888;">Bu dönemde yetkili işlem yok.</td></tr>'}</tbody>
          </table>
        </div>
        <div class="mobil-liste">${mobilHtml || '<div style="text-align:center; color:#888; padding:12px;">Bu dönemde yetkili işlem yok.</div>'}</div>
      </div>
    `;
  });
  kapsayici.innerHTML = toplamHtml;
}

function arsivTumunuGoster() {
  document.getElementById('arsivBaslangic').value = '';
  document.getElementById('arsivBitis').value = '';
  arsiviCiz();
}

function aramaOnerileriniGuncelle() {
  const dl = document.getElementById('aramaOneriler');
  if (!dl) return;

  let ham = '';
  const aktif = document.activeElement;
  if (aktif && (aktif.id === 'aramaKelime' || aktif.id === 'bakiyeKelime')) {
    ham = (aktif.value || '').trim().toLocaleLowerCase('tr');
  } else {
    const a = (document.getElementById('aramaKelime')?.value || '').trim().toLocaleLowerCase('tr');
    const b = (document.getElementById('bakiyeKelime')?.value || '').trim().toLocaleLowerCase('tr');
    ham = a || b;
  }

  if (!ham || ham.length < 2) {
    dl.innerHTML = '';
    return;
  }

  const set = new Set();
  gorunurTumKayitlar(true).forEach(k => {
    if (k.aciklama && k.aciklama !== '-') set.add(k.aciklama.trim());
    if (k.olusturanAd) set.add(k.olusturanAd);
    if (k.banka) set.add(k.banka);
  });

  const list = Array.from(set)
    .filter(v => v.toLocaleLowerCase('tr').includes(ham))
    .sort((a, b) => a.localeCompare(b, 'tr'))
    .slice(0, 15);

  dl.innerHTML = list.map(v => `<option value="${htmlKacis(v)}">`).join('');
}

function aciklamaOnerileriniGuncelle() {
  const dl = document.getElementById('aciklamaOneriler');
  if (!dl) return;

  const input = document.getElementById('aciklama');
  const ham = (input?.value || '').trim().toLocaleLowerCase('tr');

  if (!ham || ham.length < 2) {
    dl.innerHTML = '';
    return;
  }

  const set = new Set();
  gorunurTumKayitlar(true).forEach(k => {
    if (k.aciklama && k.aciklama !== '-') set.add(k.aciklama.trim());
  });

  const list = Array.from(set)
    .filter(v => v.toLocaleLowerCase('tr').includes(ham))
    .sort((a, b) => a.localeCompare(b, 'tr'))
    .slice(0, 30);

  dl.innerHTML = list.map(v => `<option value="${htmlKacis(v)}">`).join('');
}

function aramayiCalistir() {
  aramaOnerileriniGuncelle();
  const kul = aktifKullaniciGetir();
  if (!kul) return;

  const hamMetin = document.getElementById('aramaKelime').value.trim().toLocaleLowerCase('tr');
  const secTur = document.getElementById('aramaTur').value;
  const secMuhasebe = document.getElementById('aramaMuhasebe').value;
  const secKasa = document.getElementById('aramaKasa').value || 'hepsi';
  const bas = document.getElementById('aramaBasTarih')?.value || '';
  const bit = document.getElementById('aramaBitTarih')?.value || '';

  const kelimeler = hamMetin ? hamMetin.split(/\s+/).filter(Boolean) : [];
  const havuz = gorunurTumKayitlar(true);

  const eslesenler = havuz.filter(k => {
    if (secKasa !== 'hepsi' && k.kasaId !== secKasa) return false;
    if (secTur && k.ad !== secTur) return false;
    if (bas && k.tarih < bas) return false;
    if (bit && k.tarih > bit) return false;

    const sAktif = Boolean(k.kutu_siyah || k.muhasebe_islendi);
    const mAktif = Boolean(k.kutu_mavi);
    const kAktif = Boolean(k.kutu_kirmizi);

    if (secMuhasebe === 'siyah_bos' && sAktif) return false;
    if (secMuhasebe === 'siyah_isaretli' && !sAktif) return false;
    if (secMuhasebe === 'mavi_bos' && mAktif) return false;
    if (secMuhasebe === 'mavi_isaretli' && !mAktif) return false;
    if (secMuhasebe === 'kirmizi_bos' && kAktif) return false;
    if (secMuhasebe === 'kirmizi_isaretli' && !kAktif) return false;
    if (secMuhasebe === 'hepsi_isaretli' && !(sAktif && mAktif && kAktif)) return false;
    if (secMuhasebe === 'hicbiri' && (sAktif || mAktif || kAktif)) return false;

    if (kelimeler.length > 0) {
      const birlesikMetin = [
        String(k.id || ''),
        '#' + String(k.id || ''),
        k.tarih,
        tarihTr(k.tarih),
        k.ad,
        kasaAdi(k.kasaId),
        k.hedef_kasa ? kasaAdi(k.hedef_kasa) : '',
        k.kaynak_kasa ? kasaAdi(k.kaynak_kasa) : '',
        k.banka || '',
        k.hedef_banka || '',
        k.aciklama || '',
        k.olusturanAd || '',
        k.makbuz_foto ? 'makbuz foto belge dekont' : '',
        String(k.tutar || ''),
        paraFormat(k.tutar || 0)
      ].join(' ').toLocaleLowerCase('tr');

      return kelimeler.every(kel => birlesikMetin.includes(kel));
    }
    return true;
  });

  document.getElementById('aramaKayitSayisi').innerText = `🔎 ${eslesenler.length} kayıt bulundu`;

  const ARTI_ISLEMLER = ['Devir', 'Satın Alma', 'Alacak Ekle'];
  const EKSI_ISLEMLER = ['Satış', 'Borç Ekle'];
  const isaretBelirle = (item) => {
    if (item.tur === 'gelir' || ARTI_ISLEMLER.includes(item.ad)) return '+';
    if (item.tur === 'gider' || EKSI_ISLEMLER.includes(item.ad)) return '-';
    return '';
  };

  const kalemGruplari = {};
  let artiToplam = 0, eksiToplam = 0;

  eslesenler.forEach(item => {
    const ad = item.ad || 'Diğer';
    const t = parseFloat(item.tutar) || 0;
    const isaret = isaretBelirle(item);
    if (!kalemGruplari[ad]) kalemGruplari[ad] = { toplam: 0, tur: item.tur || 'gelir', isaret };
    kalemGruplari[ad].toplam += t;
    if (isaret === '+') artiToplam += t;
    else if (isaret === '-') eksiToplam += t;
  });

  const netBakiye = artiToplam - eksiToplam;
  const ozetAlani = document.getElementById('aramaKalemOzeti');
  const kapaliMi = ozetAlani ? ozetAlani.classList.contains('kapali') : true;
  const kalemAdlari = Object.keys(kalemGruplari);
  if (kalemAdlari.length === 0) {
    if (ozetAlani) ozetAlani.innerHTML = '';
  } else {
    const kalemRozetleri = kalemAdlari.map(ad => {
      const bilgi = kalemGruplari[ad];
      const sinif = bilgi.isaret === '-' ? 'gider' : (bilgi.isaret === '+' ? 'gelir' : (bilgi.tur === 'transfer' ? 'transfer' : 'bakiye'));
      return `<span class="arama-kalem-rozet ${sinif}">${htmlKacis(ad)}: ${bilgi.isaret}${paraFormat(bilgi.toplam)}</span>`;
    }).join('');

    const artiRozet = `<span class="arama-kalem-rozet gelir">+ Toplam: ${paraFormat(artiToplam)}</span>`;
    const eksiRozet = `<span class="arama-kalem-rozet gider">- Toplam: ${paraFormat(eksiToplam)}</span>`;
    const netIsaret = netBakiye > 0 ? '+' : (netBakiye < 0 ? '-' : '');
    const genelRozet = `<span class="arama-kalem-rozet genel-toplam">NET TOPLAM (+ / -): ${netIsaret}${paraFormat(Math.abs(netBakiye))}</span>`;
    if (ozetAlani) {
      ozetAlani.innerHTML = kalemRozetleri + artiRozet + eksiRozet + genelRozet;
      ozetAlani.classList.toggle('kapali', kapaliMi);
    }
  }

  const govde = document.getElementById('aramaGovde');
  const altToplamEl = document.getElementById('aramaAltToplam');
  const mobilListe = document.getElementById('aramaMobilListe');
  const mobilToplamEl = document.getElementById('aramaMobilToplam');

  if (eslesenler.length === 0) {
    govde.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#888; padding:25px;">Arama kriterine uyan kayıt bulunamadı.</td></tr>';
    altToplamEl.innerHTML = '';
    mobilListe.innerHTML = '<div style="text-align:center; color:#888; padding:20px; background:#faf7f2; border-radius:8px;">Arama kriterine uyan kayıt bulunamadı.</div>';
    mobilToplamEl.style.display = 'none';
    mobilToplamEl.innerHTML = '';
    return;
  }

  const cokluKasaVar = firmaKasalari().filter(x => kasaErisimi(x)).length > 1;
  govde.innerHTML = eslesenler.map(k => {
    const aktifMi = k._kaynak === 'Aktif';
    const kasaEt = cokluKasaVar ? `<span class="kaynak-rozet kasa-rozet">${htmlKacis(kasaAdi(k.kasaId))}</span>` : '';
    return satirHtmlOlustur(k, {
      kaynakEtiketi: `<span class="kaynak-rozet">${k._kaynak}</span>${kasaEt}`,
      duzenlenebilir: aktifMi || yetkiVarMi('tumKasaGor'),
      silinebilir: aktifMi || yetkiVarMi('tumKasaGor')
    });
  }).join('');

  const netRenk = netBakiye > 0 ? '#1b5e20' : (netBakiye < 0 ? '#b71c1c' : '#2c2520');
  const netGosterim = (netBakiye < 0 ? '- ' : (netBakiye > 0 ? '+ ' : '')) + paraFormat(Math.abs(netBakiye));

  altToplamEl.innerHTML = `
    <tr>
      <td colspan="3" style="text-align:right;">TOPLAM (+ ${paraFormat(artiToplam)} &nbsp;|&nbsp; - ${paraFormat(eksiToplam)}):</td>
      <td style="text-align:right; color:${netRenk}; white-space:nowrap; font-size:15.5px;">${netGosterim}</td>
      <td colspan="2" style="font-size:12px; color:#555;">(${eslesenler.length} kayıt)</td>
    </tr>
  `;

  mobilListe.innerHTML = eslesenler.map(k => {
    const aktifMi = k._kaynak === 'Aktif';
    const kasaEt = cokluKasaVar ? `<span class="kaynak-rozet kasa-rozet">${htmlKacis(kasaAdi(k.kasaId))}</span>` : '';
    return mobilKartHtmlOlustur(k, {
      kaynakEtiketi: `<span class="kaynak-rozet">${k._kaynak}</span>${kasaEt}`,
      duzenlenebilir: aktifMi || yetkiVarMi('tumKasaGor'),
      silinebilir: aktifMi || yetkiVarMi('tumKasaGor')
    });
  }).join('');

  mobilToplamEl.style.display = window.innerWidth <= 768 ? 'block' : 'none';
  mobilToplamEl.innerHTML = `
    <div class="arama-mobil-toplam">
      <div>
        <div>TOPLAM (+ / -) • ${eslesenler.length} kayıt</div>
        <div style="font-size:11.5px; font-weight:normal; color:#555;">
          <span style="color:#1b5e20; font-weight:bold;">+ ${paraFormat(artiToplam)}</span> •
          <span style="color:#b71c1c; font-weight:bold;">- ${paraFormat(eksiToplam)}</span>
        </div>
      </div>
      <div style="font-size:16px; color:${netRenk};">${netGosterim}</div>
    </div>
  `;
}

function aramayiTemizle() {
  document.getElementById('aramaKelime').value = '';
  document.getElementById('aramaTur').value = '';
  document.getElementById('aramaMuhasebe').value = 'hepsi';
  document.getElementById('aramaKasa').value = 'hepsi';
  if (document.getElementById('aramaBasTarih')) document.getElementById('aramaBasTarih').value = '';
  if (document.getElementById('aramaBitTarih')) document.getElementById('aramaBitTarih').value = '';
  aramayiCalistir();
}

function aramaOzetAcKapat() {
  const panel = document.getElementById('aramaKalemOzeti');
  const btn = document.getElementById('aramaOzetToggle');
  if (!panel || !btn) return;
  const kapali = panel.classList.contains('kapali');
  if (kapali) {
    panel.classList.remove('kapali');
    btn.classList.add('acik');
    btn.innerText = '📊 Kalem Özeti ▾';
  } else {
    panel.classList.add('kapali');
    btn.classList.remove('acik');
    btn.innerText = '📊 Kalem Özeti ▸';
  }
}

function bakiyeOzetAcKapat() {
  const panel = document.getElementById('bakiyeKalemOzeti');
  const btn = document.getElementById('bakiyeOzetToggle');
  if (!panel || !btn) return;
  const kapali = panel.classList.contains('kapali');
  if (kapali) {
    panel.classList.remove('kapali');
    btn.classList.add('acik');
    btn.innerText = '📊 Kalem Özeti ▾';
  } else {
    panel.classList.add('kapali');
    btn.classList.remove('acik');
    btn.innerText = '📊 Kalem Özeti ▸';
  }
}

function bakiyeyiCalistir() {
  aramaOnerileriniGuncelle();
  const kul = aktifKullaniciGetir();
  if (!kul) return;

  const hamMetin = (document.getElementById('bakiyeKelime')?.value || '').trim().toLocaleLowerCase('tr');
  const secTur = document.getElementById('bakiyeTur')?.value || '';
  const secKasa = document.getElementById('bakiyeKasa')?.value || 'hepsi';
  const bas = document.getElementById('bakiyeBasTarih')?.value || '';
  const bit = document.getElementById('bakiyeBitTarih')?.value || '';

  const kelimeler = hamMetin ? hamMetin.split(/\s+/).filter(Boolean) : [];
  const havuz = gorunurTumKayitlar(true);

  const eslesenler = havuz.filter(k => {
    if (secKasa !== 'hepsi' && k.kasaId !== secKasa) return false;
    if (secTur && k.ad !== secTur) return false;
    if (bas && k.tarih < bas) return false;
    if (bit && k.tarih > bit) return false;

    if (kelimeler.length > 0) {
      const birlesikMetin = [
        String(k.id || ''),
        '#' + String(k.id || ''),
        k.tarih,
        tarihTr(k.tarih),
        k.ad,
        kasaAdi(k.kasaId),
        k.banka || '',
        k.aciklama || '',
        k.olusturanAd || '',
        String(k.tutar || ''),
        paraFormat(k.tutar || 0)
      ].join(' ').toLocaleLowerCase('tr');
      return kelimeler.every(kel => birlesikMetin.includes(kel));
    }
    return true;
  });

  document.getElementById('bakiyeKayitSayisi').innerText = `💰 ${eslesenler.length} kayıt bulundu`;

  const ARTI_ISLEMLER = ['Devir', 'Satın Alma', 'Alacak Ekle'];
  const EKSI_ISLEMLER = ['Satış', 'Borç Ekle'];
  const isaretBelirle = (item) => {
    if (item.tur === 'gelir' || ARTI_ISLEMLER.includes(item.ad)) return '+';
    if (item.tur === 'gider' || EKSI_ISLEMLER.includes(item.ad)) return '-';
    return '';
  };

  const tersIsaret = (isaret) => isaret === '+' ? '-' : (isaret === '-' ? '+' : '');

  const kalemGruplari = {};
  let artiToplam = 0, eksiToplam = 0;

  eslesenler.forEach(item => {
    const ad = item.ad || 'Diğer';
    const t = parseFloat(item.tutar) || 0;
    const orijinalIsaret = isaretBelirle(item);
    const isaret = tersIsaret(orijinalIsaret);
    if (!kalemGruplari[ad]) kalemGruplari[ad] = { toplam: 0, tur: item.tur || 'gelir', isaret };
    kalemGruplari[ad].toplam += t;
    if (isaret === '+') artiToplam += t;
    else if (isaret === '-') eksiToplam += t;
  });

  const ozetEl = document.getElementById('bakiyeKalemOzeti');
  if (ozetEl) {
    const kapaliMi = ozetEl.classList.contains('kapali');
    let ozetHtml = Object.keys(kalemGruplari).map(ad => {
      const g = kalemGruplari[ad];
      const renk = g.isaret === '+' ? 'gelir' : (g.isaret === '-' ? 'gider' : 'transfer');
      return `<span class="arama-kalem-rozet ${renk}">${htmlKacis(ad)}: ${g.isaret}${paraFormat(g.toplam)}</span>`;
    }).join('');
    const net = artiToplam - eksiToplam;
    const netGosterim = (net >= 0 ? '+' : '') + paraFormat(net);
    ozetHtml += `<span class="arama-kalem-rozet genel-toplam" style="background:#2c2520;">NET TOPLAM (ters): ${netGosterim}</span>`;
    ozetEl.innerHTML = ozetHtml;
    ozetEl.classList.toggle('kapali', kapaliMi);
  }

  const govde = document.getElementById('bakiyeGovde');
  if (govde) {
    govde.innerHTML = eslesenler.map(k => {
      const orijinalIsaret = isaretBelirle(k);
      const isaret = tersIsaret(orijinalIsaret);
      const tutarHtml = `<span class="${isaret === '+' ? 'tutar-gelir' : 'tutar-gider'}">${isaret} ${paraFormat(k.tutar)}</span>`;
      return `
        <tr>
          <td>${tarihTr(k.tarih)}</td>
          <td><span class="etiket etiket-${k.tur || 'gelir'}">${htmlKacis(k.ad)}</span> <span class="kaynak-rozet">${k._kaynak || ''}</span></td>
          <td>${htmlKacis(k.aciklama || '-')}</td>
          <td style="text-align:right;">${tutarHtml}</td>
          <td style="text-align:center;">—</td>
          <td style="text-align:center;"><button type="button" class="islem-btn" onclick="dekontAc(${k.id})">📄</button></td>
        </tr>`;
    }).join('') || '<tr><td colspan="6" style="text-align:center; color:#888;">Kayıt bulunamadı.</td></tr>';
  }

  const alt = document.getElementById('bakiyeAltToplam');
  if (alt) {
    const net = artiToplam - eksiToplam;
    const netGosterim = (net >= 0 ? '+' : '') + paraFormat(net);
    alt.innerHTML = `
      <tr>
        <td colspan="3" style="text-align:right;">TOPLAM (ters işaret):</td>
        <td style="text-align:right; font-weight:bold;">${netGosterim}</td>
        <td colspan="2" style="text-align:right;">(${eslesenler.length} kayıt)</td>
      </tr>`;
  }
}

function bakiyeTemizle() {
  if (document.getElementById('bakiyeKelime')) document.getElementById('bakiyeKelime').value = '';
  if (document.getElementById('bakiyeTur')) document.getElementById('bakiyeTur').value = '';
  if (document.getElementById('bakiyeKasa')) document.getElementById('bakiyeKasa').value = 'hepsi';
  if (document.getElementById('bakiyeBasTarih')) document.getElementById('bakiyeBasTarih').value = '';
  if (document.getElementById('bakiyeBitTarih')) document.getElementById('bakiyeBitTarih').value = '';
  bakiyeyiCalistir();
}

function bakiyeTopluSil() {
  const govde = document.getElementById('bakiyeGovde');
  if (!govde) return;
  const satirlar = govde.querySelectorAll('tr');
  if (satirlar.length === 0 || (satirlar.length === 1 && satirlar[0].textContent.includes('bulunamadı'))) {
    alert('Silinecek kayıt yok.');
    return;
  }
  if (!confirm(`${satirlar.length} adet görünen kaydı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`)) return;

  const idler = [];
  satirlar.forEach(tr => {
    const btn = tr.querySelector('button[onclick*="dekontAc"]');
    if (btn) {
      const match = btn.getAttribute('onclick').match(/dekontAc\((\d+)\)/);
      if (match) idler.push(Number(match[1]));
    }
  });

  if (idler.length === 0) {
    alert('Silinecek kayıt bulunamadı.');
    return;
  }

  kayitlar = kayitlar.filter(k => !(k.firmaId === aktifFirmaId && idler.includes(k.id)));
  hafizayaKaydet();
  hareketEkle('Toplu Silme', `${idler.length} adet bakiye kaydı silindi.`);
  bakiyeyiCalistir();
  alert(`${idler.length} kayıt silindi.`);
}

let bakiyeExcelSatirlar = [];

function bakiyeExcelModalAc() {
  document.getElementById('bakiyeExcelModal').style.display = 'flex';
  document.getElementById('bakiyeExcelOnizleme').style.display = 'none';
  bakiyeExcelSatirlar = [];
}
function bakiyeExcelModalKapat() {
  document.getElementById('bakiyeExcelModal').style.display = 'none';
}

function bakiyeSablonIndir() {
  const icerik = [
    'Tarih,Açıklama,Tutar,Tür',
    '2026-12-11,AHMET SARAÇOĞLU // VEZİRKÖPRÜ,"3,120.60",Alacak',
    '2026-12-11,ASLAN DEMİR / HAVZA,"1,500.00",Alacak',
    '2026-12-09,BURAK UZUN / VEZİRKÖPRÜ,"-68,108",Borç',
    '2026-12-09,İMDAT ÖNDER // VEZİRKÖPRÜ,"-40,504.39",Borç'
  ].join('\n');
  const blob = new Blob(['\uFEFF' + icerik], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Bakiye_Sablon.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function bakiyeExcelOku(event) {
  const dosya = event.target.files[0];
  if (!dosya) return;
  const okuyucu = new FileReader();
  okuyucu.onload = function(e) {
    let metin = e.target.result;
    if (metin.charCodeAt(0) === 0xFEFF) metin = metin.slice(1);

    const satirlar = metin.split(/\r?\n/).filter(s => s.trim());
    bakiyeExcelSatirlar = [];
    let html = '<strong>Önizleme:</strong><br>';

    satirlar.forEach((satir, i) => {
      if (i === 0 && /tarih|açıklama|tutar/i.test(satir)) return;

      const parcalar = [];
      let mevcut = '';
      let tirnakIcinde = false;
      for (let c of satir) {
        if (c === '"') { tirnakIcinde = !tirnakIcinde; continue; }
        if ((c === ',' || c === ';') && !tirnakIcinde) {
          parcalar.push(mevcut.trim());
          mevcut = '';
        } else {
          mevcut += c;
        }
      }
      parcalar.push(mevcut.trim());

      if (parcalar.length < 3) return;

      const tarih = parcalar[0];
      const aciklama = parcalar[1] || '-';
      let tutarStr = (parcalar[2] || '0').replace(/"/g, '').replace(/\s/g, '').replace(/₺|TL|tl/gi, '');

      const isaretNegatif = tutarStr.startsWith('-') || tutarStr.includes('(');
      tutarStr = tutarStr.replace(/[()]/g, '').replace(/^-/, '');

      const virgulSayisi = (tutarStr.match(/,/g) || []).length;
      const noktaSayisi = (tutarStr.match(/\./g) || []).length;

      if (virgulSayisi === 1 && noktaSayisi === 0) {
        const parca = tutarStr.split(',');
        if (parca[1] && parca[1].length === 3 && parca[0].length > 3) {
          tutarStr = tutarStr.replace(/,/g, '');
        } else {
          tutarStr = tutarStr.replace(',', '.');
        }
      } else if (noktaSayisi === 1 && virgulSayisi === 0) {
      } else if (virgulSayisi >= 1 && noktaSayisi >= 1) {
        if (tutarStr.lastIndexOf('.') > tutarStr.lastIndexOf(',')) {
          tutarStr = tutarStr.replace(/,/g, '');
        } else {
          tutarStr = tutarStr.replace(/\./g, '').replace(',', '.');
        }
      } else if (virgulSayisi > 1) {
        const sonVirgul = tutarStr.lastIndexOf(',');
        tutarStr = tutarStr.substring(0, sonVirgul).replace(/,/g, '') + '.' + tutarStr.substring(sonVirgul + 1);
      } else if (noktaSayisi > 1) {
        tutarStr = tutarStr.replace(/\./g, '');
      }

      const tutar = Math.abs(parseFloat(tutarStr) || 0);

      let tur = (parcalar[3] || '').toLowerCase().trim();
      let ad = 'Alacak Ekle';
      if (tur.includes('borç') || tur.includes('borc') || tur === '-' || isaretNegatif) ad = 'Borç Ekle';
      else if (tur.includes('alacak') || tur === '+') ad = 'Alacak Ekle';

      if (tutar > 0) {
        bakiyeExcelSatirlar.push({ tarih, aciklama, tutar, ad });
        html += `${tarih} | ${aciklama} | ${paraFormat(tutar)} | ${ad}<br>`;
      }
    });

    const oniz = document.getElementById('bakiyeExcelOnizleme');
    oniz.innerHTML = html || 'Geçerli satır bulunamadı. Dosyayı UTF-8 olarak kaydedin ve şablonu kullanın.';
    oniz.style.display = 'block';
  };
  okuyucu.readAsText(dosya, 'UTF-8');
  event.target.value = '';
}

function bakiyeExcelKaydet() {
  if (!bakiyeExcelSatirlar.length) {
    alert('Eklenecek satır yok. Önce dosya seçin.');
    return;
  }
  const kul = aktifKullaniciGetir();
  let eklenen = 0;
  bakiyeExcelSatirlar.forEach(s => {
    const yeniId = Date.now() + Math.floor(Math.random() * 1000);
    kayitlar.unshift({
      id: yeniId,
      firmaId: aktifFirmaId,
      kasaId: aktifKasaId,
      tarih: s.tarih || bugunIso,
      tur: 'bakiye',
      ad: s.ad,
      banka: null,
      hedef_banka: null,
      aciklama: s.aciklama,
      tutar: s.tutar,
      makbuz_foto: null,
      muhasebe_islendi: false,
      kutu_siyah: false,
      kutu_mavi: false,
      kutu_kirmizi: false,
      olusturanId: kul ? kul.id : null,
      olusturanAd: kul ? kul.adSoyad : 'Excel',
      olusturanKullanici: kul ? kul.kullaniciAdi : 'excel'
    });
    eklenen++;
  });
  hafizayaKaydet();
  hareketEkle('Excel’den Bakiye Eklendi', `${eklenen} adet Alacak/Borç kaydı eklendi.`);
  bakiyeExcelModalKapat();
  bakiyeyiCalistir();
  alert(`${eklenen} kayıt başarıyla eklendi.`);
}

function hareketKayitGit(id) {
  const sonuc = kayitBulIdIle(id);
  if (sonuc) { dekontAc(id); return; }
  sekmeAc('arama');
  document.getElementById('aramaKelime').value = '#' + id;
  aramayiCalistir();
  alert('Bu kayıt aktif listeden veya arşivden silinmiş görünüyor. Detaylarını Hareket Kaydı satırında görebilirsiniz.');
}

function loglariCiz() {
  if (!yetkiVarMi('tumKasaGor') && !yetkiVarMi('logGor')) return;
  const aranan = document.getElementById('logArama').value.trim().toLocaleLowerCase('tr');
  const govde = document.getElementById('logGovde');

  const filtrelenen = firmaHareketleri().filter(h => {
    if (!aranan) return true;
    return `${h.zaman} ${h.kullaniciAdi} ${h.eylem} ${h.detay}`.toLocaleLowerCase('tr').includes(aranan);
  });

  if (filtrelenen.length === 0) {
    govde.innerHTML = '<tr><td colspan="4" style="text-align:center; color:#888; padding:20px;">Hareket kaydı bulunamadı.</td></tr>';
    return;
  }

  govde.innerHTML = filtrelenen.map(h => {
    const guvenliDetay = htmlKacis(h.detay || '');
    const detayHtml = guvenliDetay.replace(/#(\d{10,})/g, '<button type="button" class="foto-rozet-btn" style="margin:0 3px 0 0;" onclick="hareketKayitGit($1)" title="Bu kayıt numarasına ait işlemi bul ve aç">#$1 ↗</button>');
    return `
      <tr>
        <td style="font-size:13.5px; color:#555;">${htmlKacis(h.zaman)}</td>
        <td><strong>${htmlKacis(h.kullaniciAdi)}</strong></td>
        <td><span class="banka-rozet">${htmlKacis(h.eylem)}</span></td>
        <td>${detayHtml}</td>
      </tr>
    `;
  }).join('');
}

/* ================= KULLANICI & YETKİ YÖNETİMİ ================= */
function hazirRolUygula() {
  const rol = document.getElementById('yeniKulRol').value;
  const set = (id, val) => { document.getElementById(id).checked = val; };

  if (rol === 'patron') {
    set('yk_tumKasaGor', true); set('yk_islemYap', true); set('yk_kendiDuzelt', true); set('yk_kendiSil', true);
    set('yk_baskasiDuzelt', true); set('yk_baskasiSil', true); set('yk_kutuIsaretle', true); set('yk_arsivGor', true);
    set('yk_gunuDevret', true); set('yk_logGor', true); set('yk_excelYedek', true);
  } else if (rol === 'muhasebe') {
    set('yk_tumKasaGor', true); set('yk_islemYap', true); set('yk_kendiDuzelt', true); set('yk_kendiSil', false);
    set('yk_baskasiDuzelt', true); set('yk_baskasiSil', false); set('yk_kutuIsaretle', true); set('yk_arsivGor', true);
    set('yk_gunuDevret', false); set('yk_logGor', true); set('yk_excelYedek', true);
  } else {
    set('yk_tumKasaGor', false); set('yk_islemYap', true); set('yk_kendiDuzelt', true); set('yk_kendiSil', true);
    set('yk_baskasiDuzelt', false); set('yk_baskasiSil', false); set('yk_kutuIsaretle', false); set('yk_arsivGor', true);
    set('yk_gunuDevret', false); set('yk_logGor', false); set('yk_excelYedek', false);
  }
}

function kullaniciModalAc() {
  if (!yetkiVarMi('kullaniciYonet')) { alert('Kullanıcı yönetimi yetkiniz yok.'); return; }
  kullaniciDuzenleIptal();
  hazirRolUygula();
  kullaniciListesiniCiz();
  document.getElementById('kullaniciModal').style.display = 'flex';
}
function kullaniciModalKapat() {
  kullaniciDuzenleIptal();
  document.getElementById('kullaniciModal').style.display = 'none';
}

function kullaniciDuzenleBaslat(kulId) {
  const u = firmaKullanicilari().find(x => x.id === kulId);
  if (!u) return;
  duzenlenenKulId = kulId;
  document.getElementById('kulDuzenleBaslik').innerText = `✏️ DÜZENLENEN HESAP: ${u.adSoyad} (@${u.kullaniciAdi})`;
  document.getElementById('duzKulAdSoyad').value = u.adSoyad;
  document.getElementById('duzKulKullanici').value = u.kullaniciAdi;
  document.getElementById('duzKulSifre').value = u.sifre;
  document.getElementById('kulDuzenleKutu').style.display = 'block';
  document.getElementById('duzKulSifre').focus();
  document.getElementById('duzKulSifre').select();
}
function kullaniciDuzenleIptal() {
  duzenlenenKulId = null;
  const kutu = document.getElementById('kulDuzenleKutu');
  if (kutu) kutu.style.display = 'none';
}
function kullaniciDuzenleKaydet() {
  if (!duzenlenenKulId) return;
  const u = firmaKullanicilari().find(x => x.id === duzenlenenKulId);
  if (!u) return;

  const yeniAd = document.getElementById('duzKulAdSoyad').value.trim();
  const yeniKulAdi = document.getElementById('duzKulKullanici').value.trim().toLowerCase();
  const yeniSifre = document.getElementById('duzKulSifre').value.trim();

  if (!yeniAd || !yeniKulAdi || !yeniSifre) {
    alert('Ad Soyad, Kullanıcı Adı ve Şifre boş bırakılamaz.');
    return;
  }
  if (firmaKullanicilari().some(x => x.id !== u.id && x.kullaniciAdi === yeniKulAdi)) {
    alert('Bu kullanıcı adı bu firmada başka bir hesapta kullanılıyor.');
    return;
  }

  const eskiAd = u.adSoyad;
  const eskiKulAdi = u.kullaniciAdi;
  const sifreDegisti = u.sifre !== yeniSifre;

  u.adSoyad = yeniAd;
  u.kullaniciAdi = yeniKulAdi;
  u.sifre = yeniSifre;

  const notlar = [];
  if (eskiAd !== yeniAd) notlar.push(`Ad: ${eskiAd} -> ${yeniAd}`);
  if (eskiKulAdi !== yeniKulAdi) notlar.push(`Kullanıcı: ${eskiKulAdi} -> ${yeniKulAdi}`);
  if (sifreDegisti) notlar.push('Şifre güncellendi');

  hareketEkle('Kullanıcı Bilgisi Güncelledi', `${yeniAd} (@${yeniKulAdi}) • ${notlar.join(', ') || 'Kaydedildi'}`);
  hafizayaKaydet();
  kullaniciDuzenleIptal();
  kullaniciListesiniCiz();
  ekraniGuncelle();
  alert('Kullanıcı bilgileri ve şifresi güncellendi.');
}

function kullaniciEkle() {
  const adSoyad = document.getElementById('yeniKulAdSoyad').value.trim();
  const kullaniciAdi = document.getElementById('yeniKulKullanici').value.trim().toLowerCase();
  const sifre = document.getElementById('yeniKulSifre').value.trim();
  const rolSec = document.getElementById('yeniKulRol').value;

  if (!adSoyad || !kullaniciAdi || !sifre) {
    alert('Lütfen Ad Soyad, Kullanıcı Adı ve Şifre alanlarını doldurun.');
    return;
  }
  if (firmaKullanicilari().some(u => u.kullaniciAdi === kullaniciAdi)) {
    alert('Bu kullanıcı adı bu firmada zaten kayıtlı.');
    return;
  }

  const rolAdi = rolSec === 'patron' ? 'Yönetici' : (rolSec === 'muhasebe' ? 'Muhasebe' : 'Saha / Pazarlama');
  const yeniKul = {
    id: Date.now(),
    firmaId: aktifFirmaId,
    adSoyad: adSoyad,
    kullaniciAdi: kullaniciAdi,
    sifre: sifre,
    rol: rolAdi,
    yetkiler: {
      tumKasaGor: document.getElementById('yk_tumKasaGor').checked,
      islemYap: document.getElementById('yk_islemYap').checked,
      kendiDuzelt: document.getElementById('yk_kendiDuzelt').checked,
      kendiSil: document.getElementById('yk_kendiSil').checked,
      baskasiDuzelt: document.getElementById('yk_baskasiDuzelt').checked,
      baskasiSil: document.getElementById('yk_baskasiSil').checked,
      kutuIsaretle: document.getElementById('yk_kutuIsaretle').checked,
      arsivGor: document.getElementById('yk_arsivGor').checked,
      gunuDevret: document.getElementById('yk_gunuDevret').checked,
      logGor: document.getElementById('yk_logGor').checked,
      excelYedek: document.getElementById('yk_excelYedek').checked,
      kullaniciYonet: rolSec === 'patron'
    }
  };

  kullanicilar.push(yeniKul);
  if (yeniKul.yetkiler.tumKasaGor) {
    firmaKasalari().forEach(ks => {
      if (!ks.yetkiliIds.includes(yeniKul.id)) ks.yetkiliIds.push(yeniKul.id);
    });
  }
  hareketEkle('Yeni Kullanıcı Ekledi', `${adSoyad} (@${kullaniciAdi}) - Rol: ${rolAdi}`);
  hafizayaKaydet();

  document.getElementById('yeniKulAdSoyad').value = '';
  document.getElementById('yeniKulKullanici').value = '';
  document.getElementById('yeniKulSifre').value = '';
  kullaniciListesiniCiz();
}

function kullaniciYetkiDegistir(kulId, yetkiAdi, yeniDeger) {
  const u = firmaKullanicilari().find(x => x.id === kulId);
  if (!u) return;
  u.yetkiler[yetkiAdi] = yeniDeger;
  if (yetkiAdi === 'tumKasaGor' && yeniDeger) {
    firmaKasalari().forEach(ks => {
      if (!ks.yetkiliIds.includes(u.id)) ks.yetkiliIds.push(u.id);
    });
  }
  hareketEkle('Yetki Değiştirdi', `${u.adSoyad} -> ${yetkiAdi}: ${yeniDeger ? 'Açık' : 'Kapalı'}`);
  hafizayaKaydet();
  if (u.id === aktifKullaniciId) ekraniGuncelle();
}

function kullaniciSil(kulId) {
  if (kulId === aktifKullaniciId) {
    alert('Aktif oturumdaki kendi hesabınızı silemezsiniz.');
    return;
  }
  const u = firmaKullanicilari().find(x => x.id === kulId);
  if (!u) return;
  if (confirm(`"${u.adSoyad}" kullanıcısını silmek istediğinize emin misiniz?`)) {
    kullanicilar = kullanicilar.filter(x => !(x.firmaId === aktifFirmaId && x.id === kulId));
    kasalar.forEach(ks => {
      if (ks.firmaId === aktifFirmaId) ks.yetkiliIds = (ks.yetkiliIds || []).filter(id => id !== kulId);
    });
    hareketEkle('Kullanıcı Sildi', `${u.adSoyad} (@${u.kullaniciAdi})`);
    hafizayaKaydet();
    kullaniciListesiniCiz();
    ekraniGuncelle();
  }
}

function kullaniciListesiniCiz() {
  const govde = document.getElementById('kullaniciListeGovde');
  const checkKutusu = (u, yetki) => {
    const checked = u.yetkiler && u.yetkiler[yetki] ? 'checked' : '';
    const disabled = u.id === aktifKullaniciId && yetki === 'tumKasaGor' ? 'disabled' : '';
    return `<input type="checkbox" ${checked} ${disabled} onchange="kullaniciYetkiDegistir(${u.id}, '${yetki}', this.checked)">`;
  };

  govde.innerHTML = firmaKullanicilari().map(u => `
    <tr>
      <td><strong>${htmlKacis(u.adSoyad)}</strong><br><span style="font-size:12px; color:#666;">@${htmlKacis(u.kullaniciAdi)} • Şifre: ${htmlKacis(u.sifre)}</span></td>
      <td><span class="banka-rozet">${htmlKacis(u.rol)}</span></td>
      <td style="text-align:center;">${checkKutusu(u, 'tumKasaGor')}</td>
      <td style="text-align:center;">${checkKutusu(u, 'kendiDuzelt')}</td>
      <td style="text-align:center;">${checkKutusu(u, 'kendiSil')}</td>
      <td style="text-align:center;">${checkKutusu(u, 'baskasiDuzelt')}</td>
      <td style="text-align:center;">${checkKutusu(u, 'baskasiSil')}</td>
      <td style="text-align:center; white-space:nowrap;">
        <button type="button" class="islem-btn duzenle-btn" onclick="kullaniciDuzenleBaslat(${u.id})" title="Bilgi ve Şifre Düzenle">✏️</button>
        ${u.id !== aktifKullaniciId ? `<button type="button" class="islem-btn sil-btn" onclick="kullaniciSil(${u.id})" title="Sil">🗑️</button>` : ''}
      </td>
    </tr>
  `).join('');
}

/* ================= KASA TANIMLAMA & YETKİLENDİRME ================= */
function kasaModalAc() {
  if (!yetkiVarMi('kullaniciYonet')) { alert('Kasa yönetimi yetkiniz yok.'); return; }
  const secAlani = document.getElementById('yeniKasaKullanicilari');
  secAlani.innerHTML = firmaKullanicilari().map(u => `
    <label class="yetki-check"><input type="checkbox" class="yeni-kasa-kul-cb" value="${u.id}"> ${htmlKacis(u.adSoyad)} (${htmlKacis(u.rol)})</label>
  `).join('');
  kasaListesiniCiz();
  document.getElementById('kasaModal').style.display = 'flex';
}
function kasaModalKapat() { document.getElementById('kasaModal').style.display = 'none'; }

function kasaEkle() {
  const adInput = document.getElementById('yeniKasaAd');
  const ad = adInput.value.trim();
  if (!ad) {
    alert('Lütfen kasa adını girin.');
    adInput.focus();
    return;
  }

  const ayniKasaVarMi = firmaKasalari().some(
    k => k.ad.trim().toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')
  );
  if (ayniKasaVarMi) {
    alert(`"${ad}" adında bir kasa zaten mevcut! Lütfen farklı bir kasa adı girin.`);
    adInput.focus();
    adInput.select();
    return;
  }

  const seciliIds = Array.from(document.querySelectorAll('.yeni-kasa-kul-cb:checked')).map(cb => parseInt(cb.value, 10));
  firmaKullanicilari().forEach(u => {
    if (u.yetkiler && u.yetkiler.tumKasaGor && !seciliIds.includes(u.id)) seciliIds.push(u.id);
  });

  const yeniId = 'kasa_' + Date.now();
  kasalar.push({ id: yeniId, firmaId: aktifFirmaId, ad: ad, tur: 'saha', aktif: true, yetkiliIds: seciliIds });
  devirYaz(yeniId, 0);
  hareketEkle('Yeni Saha Kasası Açtı', `"${ad}" kasası oluşturuldu.`);
  hafizayaKaydet();

  adInput.value = '';
  kasaListesiniCiz();
  ekraniGuncelle();
}

function kasaAdiDegistir(kasaId) {
  const ks = firmaKasalari().find(x => x.id === kasaId);
  if (!ks) return;

  const yeniAdHam = prompt(`"${ks.ad}" kasası için yeni ismi girin:`, ks.ad);
  if (yeniAdHam === null) return;

  const yeniAd = yeniAdHam.trim();
  if (!yeniAd) {
    alert('Kasa adı boş bırakılamaz.');
    return;
  }

  if (yeniAd === ks.ad) return;

  const cakismaVarMi = firmaKasalari().some(
    k => k.id !== kasaId && k.ad.trim().toLocaleLowerCase('tr') === yeniAd.toLocaleLowerCase('tr')
  );
  if (cakismaVarMi) {
    alert(`"${yeniAd}" adında başka bir kasa zaten var! Lütfen farklı bir isim girin.`);
    return;
  }

  const eskiAd = ks.ad;
  ks.ad = yeniAd;
  hareketEkle('Kasa İsmi Değiştirdi', `"${eskiAd}" ➔ "${yeniAd}" olarak güncellendi.`, kasaId);
  hafizayaKaydet();
  kasaListesiniCiz();
  ekraniGuncelle();
}

function kasaYetkiDegistir(kasaId, kulId, ekliMi) {
  const ks = firmaKasalari().find(x => x.id === kasaId);
  if (!ks) return;
  ks.yetkiliIds = ks.yetkiliIds || [];
  if (ekliMi && !ks.yetkiliIds.includes(kulId)) ks.yetkiliIds.push(kulId);
  if (!ekliMi) ks.yetkiliIds = ks.yetkiliIds.filter(id => id !== kulId);
  hareketEkle('Kasa Yetkisi Güncelledi', `${ks.ad} kasası kullanıcı yetkisi güncellendi.`);
  hafizayaKaydet();
  ekraniGuncelle();
}

function kasaDurumDegistir(kasaId) {
  const ks = firmaKasalari().find(x => x.id === kasaId);
  if (!ks || ks.tur === 'ana') return;
  ks.aktif = ks.aktif === false ? true : false;
  hareketEkle('Kasa Durumu Değiştirdi', `${ks.ad} -> ${ks.aktif ? 'Aktif' : 'Pasif'}`);
  hafizayaKaydet();
  kasaListesiniCiz();
  ekraniGuncelle();
}

function kasaListesiniCiz() {
  const alan = document.getElementById('kasaListeAlan');
  const firmaKas = firmaKasalari();
  const firmaKul = firmaKullanicilari();
  alan.innerHTML = firmaKas.map(ks => {
    const aktifMi = ks.aktif !== false;
    const ozet = kasaSahaOzetiHesapla(ks.id);
    const sorumlularHtml = firmaKul.map(u => {
      const yetkili = (ks.yetkiliIds || []).includes(u.id);
      const kilitli = ks.tur === 'ana' && u.yetkiler && u.yetkiler.tumKasaGor;
      return `<label class="yetki-check"><input type="checkbox" ${yetkili ? 'checked' : ''} ${kilitli ? 'disabled' : ''} onchange="kasaYetkiDegistir('${ks.id}', ${u.id}, this.checked)"> ${htmlKacis(u.adSoyad)}</label>`;
    }).join('');
    const isimDegistirBtn = `<button type="button" class="aksiyon-btn" onclick="kasaAdiDegistir('${ks.id}')" title="Kasa İsmini Değiştir">✏️ İsim Değiştir</button>`;
    const durumBtn = ks.tur === 'ana'
      ? '<span class="banka-rozet">Ana Kasa</span>'
      : `<button type="button" class="aksiyon-btn" onclick="kasaDurumDegistir('${ks.id}')">${aktifMi ? 'Pasife Al' : 'Aktif Yap'}</button>`;
    const teslimBtn = (ks.tur === 'saha' && aktifMi)
      ? `<button type="button" class="teslim-al-btn" onclick="kasaModalKapat(); teslimModalAc('${ks.id}')">🤝 Teslim Al</button>`
      : '';
    return `
      <div class="arsiv-gun-karti">
        <div class="arsiv-gun-baslik">
          <span>${ks.tur === 'saha' ? '🚚' : '🏦'} ${htmlKacis(ks.ad)} ${!aktifMi ? '<span class="kaynak-rozet">Pasif</span>' : ''}</span>
          <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
            <span class="banka-rozet">Nakit: ${paraFormat(ozet.gunSonu)}</span>
            ${isimDegistirBtn}
            ${teslimBtn}
            ${durumBtn}
          </div>
        </div>
        <div class="yetki-grid" style="margin:0;">${sorumlularHtml}</div>
      </div>
    `;
  }).join('');
}

/* ================= ÇOKLU FİRMA (TENANT) YÖNETİMİ ================= */
function firmaModalAc() {
  if (!yetkiVarMi('kullaniciYonet')) { alert('Firma yönetimi yetkiniz yok.'); return; }
  firmaListesiniCiz();
  document.getElementById('firmaModal').style.display = 'flex';
}
function firmaModalKapat() { document.getElementById('firmaModal').style.display = 'none'; }

function firmaEkle() {
  const ad = document.getElementById('yeniFirmaAd').value.trim();
  if (!ad) { alert('Lütfen firma ünvanını girin.'); return; }
  const yeniId = 'firma_' + Date.now();
  const yeniKulId = Date.now() + 5;
  firmalar.push({ id: yeniId, ad: ad, aktif: true, olusturmaTarihi: bugunIso });
  kullanicilar.push(varsayilanYoneticiOlustur(yeniId, yeniKulId));
  kasalar.push({ id: anaKasaIdFor(yeniId), firmaId: yeniId, ad: 'Ana Kasa', tur: 'ana', aktif: true, yetkiliIds: [yeniKulId] });
  hareketEkle('Yeni Firma Oluşturdu', `"${ad}" firması ve yönetici hesabı (yonetici / 1234) oluşturuldu.`);
  hafizayaKaydet();
  document.getElementById('yeniFirmaAd').value = '';
  firmaListesiniCiz();
}

function firmayaGec(firmaId) {
  const f = firmalar.find(x => x.id === firmaId);
  if (!f || f.aktif === false) return;
  aktifFirmaId = firmaId;
  const firmaKul = firmaKullanicilari();
  const yonetici = firmaKul.find(u => u.kullaniciAdi === 'yonetici') || firmaKul[0];
  aktifKullaniciId = yonetici ? yonetici.id : null;
  aktifKasaId = null;
  try {
    localStorage.setItem(DEPO_ANAHTARLARI.aktifFirma, aktifFirmaId);
    if (aktifKullaniciId) localStorage.setItem(DEPO_ANAHTARLARI.aktifKul, JSON.stringify(aktifKullaniciId));
  } catch (e) {}
  hafizayaKaydet();
  firmaModalKapat();
  ekraniGuncelle();
}

function firmaListesiniCiz() {
  const alan = document.getElementById('firmaListeAlan');
  alan.innerHTML = firmalar.map(f => {
    const aktifFirmaMi = f.id === aktifFirmaId;
    const islemSayisi = kayitlar.filter(k => k.firmaId === f.id).length;
    const kasaSayisi = kasalar.filter(k => k.firmaId === f.id && k.aktif !== false).length;
    return `
      <div class="arsiv-gun-karti">
        <div class="arsiv-gun-baslik">
          <span>🏢 ${htmlKacis(f.ad)} ${aktifFirmaMi ? '<span class="banka-rozet">Aktif Firma</span>' : ''}</span>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <span style="font-size:12px; color:#555;">${kasaSayisi} kasa • ${islemSayisi} aktif işlem</span>
            ${!aktifFirmaMi ? `<button type="button" class="aksiyon-btn koyu" onclick="firmayaGec('${f.id}')">Bu Firmaya Geç</button>` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

/* ================= DETAY DÖKÜMÜ MODAL (VİSA / BANKA / NAKİT) ================= */
function detayPenceresiAc(mod = 'hepsi') {
  const kasa = kasaBul(aktifKasaId);
  if (!kasa || !kasaOzetGorebilir(kasa)) { alert('Bu kasa için detay dökümü yetkiniz yok.'); return; }

  const baslikEl = document.getElementById('detayModalBaslik');
  const visaBolum = document.getElementById('detayVisaBolum');
  const bankaBolum = document.getElementById('detayBankaBolum');
  const nakitBolum = document.getElementById('detayNakitBolum');

  if (mod === 'visa') {
    baslikEl.innerText = `💳 VİSA (POS & KART) DETAY DÖKÜMÜ – ${kasa.ad}`;
    visaBolum.style.display = 'block';
    bankaBolum.style.display = 'none';
    nakitBolum.style.display = 'none';
  } else if (mod === 'banka') {
    baslikEl.innerText = `🏦 BANKA HESAPLARI DETAY DÖKÜMÜ – ${kasa.ad}`;
    visaBolum.style.display = 'none';
    bankaBolum.style.display = 'block';
    nakitBolum.style.display = 'none';
  } else if (mod === 'nakit') {
    baslikEl.innerText = `💵 NAKİT KASA DETAY DÖKÜMÜ – ${kasa.ad}`;
    visaBolum.style.display = 'none';
    bankaBolum.style.display = 'none';
    nakitBolum.style.display = 'block';
  } else {
    baslikEl.innerText = `🏦 BANKA, VİSA VE NAKİT DETAY DÖKÜMÜ – ${kasa.ad}`;
    visaBolum.style.display = 'block';
    bankaBolum.style.display = 'block';
    nakitBolum.style.display = 'block';
  }

  const visaBankalar = {};
  const bankaHesaplar = {};
  const nakitKalemler = {};
  const visaSagla = (b) => { if (!visaBankalar[b]) visaBankalar[b] = { gelen: 0, cikan: 0 }; };
  const bankaSagla = (b) => { if (!bankaHesaplar[b]) bankaHesaplar[b] = { gelen: 0, cikan: 0, cekilen: 0, kesinti: 0 }; };
  const nakitSagla = (ad) => { if (!nakitKalemler[ad]) nakitKalemler[ad] = { giren: 0, cikan: 0 }; };

  firmaKayitlari().forEach(k => {
    if (k.kasaId !== aktifKasaId) return;
    const t = parseFloat(k.tutar) || 0;
    const b = k.banka;
    const hb = k.hedef_banka;

    if ((k.ad === 'Visa Tahsilat' || k.ad === 'Mail Order Tahsilat') && b) {
      visaSagla(b); visaBankalar[b].gelen += t;
    } else if ((k.ad === 'Visa Gider' || k.ad === 'Visa Ödeme' || k.ad === 'Mail Order Ödeme' || k.ad === 'Visa Ödemeleri' || k.ad === 'Visa Gider/Ödeme') && b) {
      visaSagla(b); visaBankalar[b].cikan += t;
    }

    if (k.ad === 'Bankaya Gelen' && b) { bankaSagla(b); bankaHesaplar[b].gelen += t; }
    else if (k.ad === 'Bankaya Yatan' && b) { bankaSagla(b); bankaHesaplar[b].gelen += t; }
    else if ((k.ad === 'Çek Tahsilat' || k.ad === 'Çek Senet Tahsilat' || k.ad === 'Bankaya Giren Çek Senet Tahsilatı') && b) { bankaSagla(b); bankaHesaplar[b].gelen += t; }
    else if ((k.ad === 'Bankadan Ödeme' || k.ad === 'Havale Ödeme' || k.ad === 'Banka Havalesi' || k.ad === 'Çek Senet Ödeme' || k.ad === 'Çek Senet Ödemesi') && b) { bankaSagla(b); bankaHesaplar[b].cikan += t; }
    else if (k.ad === 'Bankadan Çekilen' && b) { bankaSagla(b); bankaHesaplar[b].cekilen += t; }
    else if ((k.ad === 'Banka Gider' || k.ad === 'Banka Gideri' || k.ad === 'Banka Kesintiler' || k.ad === 'Banka Kesintisi/Gider') && b) { bankaSagla(b); bankaHesaplar[b].kesinti += t; }
    else if ((k.ad === 'Banka Transfer' || k.ad === 'Bankadan Bankaya Transfer') && b && hb) {
      bankaSagla(b); bankaSagla(hb);
      bankaHesaplar[b].cikan += t;
      bankaHesaplar[hb].gelen += t;
    }

    if (k.tur !== 'bakiye') {
      if (k.ad === 'Nakit Tahsilat' || k.ad === 'Bankadan Çekilen' || k.ad === 'Kasa Transferi (Gelen)') {
        nakitSagla(k.ad); nakitKalemler[k.ad].giren += t;
      } else if (k.ad === 'Nakit Ödeme' || k.ad === 'Nakit Gider' || k.ad === 'Bankaya Yatan' || k.ad === 'Kasa Transferi (Giden)') {
        nakitSagla(k.ad); nakitKalemler[k.ad].cikan += t;
      }
    }
  });

  const visaGovde = document.getElementById('modalVisaGovde');
  const visaIsimler = Object.keys(visaBankalar);
  let vHtml = '', vTopGelen = 0, vTopCikan = 0;

  visaIsimler.forEach(ad => {
    const v = visaBankalar[ad];
    const net = v.gelen - v.cikan;
    vTopGelen += v.gelen; vTopCikan += v.cikan;
    vHtml += `<tr>
      <td><strong>${htmlKacis(ad)}</strong></td>
      <td style="text-align:right; color:#1b5e20; font-weight:bold;">+ ${paraFormat(v.gelen)}</td>
      <td style="text-align:right; color:#b71c1c; font-weight:bold;">- ${paraFormat(v.cikan)}</td>
      <td style="text-align:right; color:#0d47a1; font-weight:bold;">${paraFormat(net)}</td>
    </tr>`;
  });

  if (vHtml === '') vHtml = '<tr><td colspan="4" style="text-align:center; color:#888;">Henüz banka seçilmiş Visa/Mail Order işlemi yok.</td></tr>';
  else vHtml += `<tr style="background:#e3f2fd; font-weight:bold;">
    <td>TOPLAM VİSA</td>
    <td style="text-align:right; color:#1b5e20;">+ ${paraFormat(vTopGelen)}</td>
    <td style="text-align:right; color:#b71c1c;">- ${paraFormat(vTopCikan)}</td>
    <td style="text-align:right; color:#0d47a1;">${paraFormat(vTopGelen - vTopCikan)}</td>
  </tr>`;
  visaGovde.innerHTML = vHtml;

  const bankaGovde = document.getElementById('modalBankaGovde');
  const bankaIsimler = Object.keys(bankaHesaplar);
  let bHtml = '', bTopGelen = 0, bTopCikan = 0, bTopCekilen = 0, bTopKesinti = 0;

  bankaIsimler.forEach(ad => {
    const b = bankaHesaplar[ad];
    const net = b.gelen - b.cikan - b.cekilen - b.kesinti;
    bTopGelen += b.gelen; bTopCikan += b.cikan; bTopCekilen += b.cekilen; bTopKesinti += b.kesinti;
    bHtml += `<tr>
      <td><strong>${htmlKacis(ad)}</strong></td>
      <td style="text-align:right; color:#1b5e20; font-weight:bold;">+ ${paraFormat(b.gelen)}</td>
      <td style="text-align:right; color:#b71c1c; font-weight:bold;">- ${paraFormat(b.cikan)}</td>
      <td style="text-align:right; color:#e65100; font-weight:bold;">- ${paraFormat(b.cekilen)}</td>
      <td style="text-align:right; color:#880e4f; font-weight:bold;">- ${paraFormat(b.kesinti)}</td>
      <td style="text-align:right; color:#4a148c; font-weight:bold;">${paraFormat(net)}</td>
    </tr>`;
  });

  if (bHtml === '') bHtml = '<tr><td colspan="6" style="text-align:center; color:#888;">Henüz banka hareketi bulunmuyor.</td></tr>';
  else bHtml += `<tr style="background:#f3e5f5; font-weight:bold;">
    <td>TOPLAM BANKALAR</td>
    <td style="text-align:right; color:#1b5e20;">+ ${paraFormat(bTopGelen)}</td>
    <td style="text-align:right; color:#b71c1c;">- ${paraFormat(bTopCikan)}</td>
    <td style="text-align:right; color:#e65100;">- ${paraFormat(bTopCekilen)}</td>
    <td style="text-align:right; color:#880e4f;">- ${paraFormat(bTopKesinti)}</td>
    <td style="text-align:right; color:#4a148c;">${paraFormat(bTopGelen - bTopCikan - bTopCekilen - bTopKesinti)}</td>
  </tr>`;
  bankaGovde.innerHTML = bHtml;

  const nakitGovde = document.getElementById('modalNakitGovde');
  const nakit = kasaNakitHesapla(aktifKasaId);
  const nakitAdlar = Object.keys(nakitKalemler);
  let nHtml = `<tr>
    <td><strong>Dünden Devreden</strong></td>
    <td style="text-align:right; color:#1b5e20; font-weight:bold;">${nakit.devir >= 0 ? '+ ' + paraFormat(nakit.devir) : '- ' + paraFormat(Math.abs(nakit.devir))}</td>
    <td style="text-align:right; color:#888;">-</td>
  </tr>`;
  nakitAdlar.forEach(ad => {
    const item = nakitKalemler[ad];
    nHtml += `<tr>
      <td><strong>${htmlKacis(ad)}</strong></td>
      <td style="text-align:right; color:#1b5e20; font-weight:bold;">${item.giren > 0 ? '+ ' + paraFormat(item.giren) : '-'}</td>
      <td style="text-align:right; color:#b71c1c; font-weight:bold;">${item.cikan > 0 ? '- ' + paraFormat(item.cikan) : '-'}</td>
    </tr>`;
  });
  nHtml += `<tr style="background:#e8f5e9; font-weight:bold;">
    <td>GÜN SONU NAKİT</td>
    <td colspan="2" style="text-align:right; color:#1b5e20;">${paraFormat(nakit.gunSonu)}</td>
  </tr>`;
  nakitGovde.innerHTML = nHtml;

  document.getElementById('detayModal').style.display = 'flex';
}
function detayPenceresiKapat() { document.getElementById('detayModal').style.display = 'none'; }

/* ================= EXCEL, YEDEKLEME & MAKBUZ MODAL ================= */
function excelModalAc() {
  if (!yetkiVarMi('excelYedek')) { alert('Excel aktarma yetkiniz yok.'); return; }
  document.getElementById('excelBasTarih').value = bugunIso;
  document.getElementById('excelBitTarih').value = bugunIso;
  document.getElementById('excelModal').style.display = 'flex';
}
function excelModalKapat() { document.getElementById('excelModal').style.display = 'none'; }

function excelIndir(tumKayitlarMi) {
  if (!yetkiVarMi('excelYedek')) { alert('Excel aktarma yetkiniz yok.'); return; }
  const bas = document.getElementById('excelBasTarih').value;
  const bit = document.getElementById('excelBitTarih').value;

  let liste = gorunurTumKayitlar(true);
  if (!tumKayitlarMi) {
    liste = liste.filter(k => {
      if (bas && k.tarih < bas) return false;
      if (bit && k.tarih > bit) return false;
      return true;
    });
  }

  if (liste.length === 0) {
    alert('Seçili kriterlere uygun kayıt bulunamadı.');
    return;
  }

  const satirlar = [
    ['Firma', 'Durum', 'Kasa', 'Tarih', 'İşlem Türü', 'Banka / Hedef / Kasa', 'Açıklama', 'Tutar (TL)', '1. Kutu (Siyah)', '2. Kutu (Mavi)', '3. Kutu (Kırmızı)', 'Makbuz Foto', 'Kaydeden']
  ];
  liste.forEach(k => {
    const bankaBilgi = k.ad === 'Kasa Transferi (Giden)'
      ? `${kasaAdi(k.kasaId)} -> ${kasaAdi(k.hedef_kasa)}`
      : (k.ad === 'Kasa Transferi (Gelen)'
        ? `${kasaAdi(k.kaynak_kasa)} -> ${kasaAdi(k.kasaId)}`
        : (k.hedef_banka ? `${k.banka} -> ${k.hedef_banka}` : (k.banka || 'Kasa')));
    const tutarStr = Number(k.tutar || 0).toFixed(2).replace('.', ',');
    satirlar.push([
      aktifFirmaGetir().ad,
      k._kaynak,
      kasaAdi(k.kasaId),
      tarihTr(k.tarih),
      k.ad,
      bankaBilgi,
      k.aciklama || '',
      tutarStr,
      (k.kutu_siyah || k.muhasebe_islendi) ? 'İşaretli' : 'Boş',
      k.kutu_mavi ? 'İşaretli' : 'Boş',
      k.kutu_kirmizi ? 'İşaretli' : 'Boş',
      k.makbuz_foto ? 'Var' : 'Yok',
      k.olusturanAd || ''
    ]);
  });

  const csvIcerik = '\uFEFF' + satirlar.map(r => r.map(alan => `"${String(alan).replace(/"/g, '""')}"`).join(';')).join('\r\n');
  const blob = new Blob([csvIcerik], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const dosyaAdi = tumKayitlarMi ? `Ertu_Kasa_Defteri_Tum_${bugunIso}.csv` : `Ertu_Kasa_Defteri_${bas || 'Bas'}_${bit || 'Bit'}.csv`;
  link.href = URL.createObjectURL(blob);
  link.download = dosyaAdi;
  link.click();
  hareketEkle('Excel Aktarımı Yaptı', `${dosyaAdi} (${liste.length} kayıt) indirildi.`);
  excelModalKapat();
}

function depolamaBoyutuHesapla() {
  let toplamKarakter = 0;
  Object.values(DEPO_ANAHTARLARI).forEach(anahtar => {
    const val = localStorage.getItem(anahtar);
    if (val) toplamKarakter += val.length;
  });
  const kb = (toplamKarakter * 2) / 1024;
  return kb > 1024 ? (kb / 1024).toFixed(2) + ' MB' : kb.toFixed(1) + ' KB';
}

function yedekModalAc() {
  if (!yetkiVarMi('excelYedek')) { alert('Yedekleme yetkiniz yok.'); return; }
  document.getElementById('depolamaDurumBilgi').innerHTML =
    `📦 Tarayıcı Kullanımı: <strong>${depolamaBoyutuHesapla()}</strong> • Aktif Kayıt: <strong>${kayitlar.length}</strong> • Arşiv Dönem: <strong>${arsivGunleri.length}</strong> • Hareket Log: <strong>${hareketKayitlari.length}</strong>`;
  document.getElementById('yedekModal').style.display = 'flex';
}
function yedekModalKapat() { document.getElementById('yedekModal').style.display = 'none'; }

function yedekIndir() {
  if (!yetkiVarMi('excelYedek')) { alert('Yedekleme yetkiniz yok.'); return; }
  const yedekPaket = {
    sistem: 'ErtuKasaDefteri_v29',
    tarih: new Date().toISOString(),
    firmalar,
    aktifFirmaId,
    devirler,
    kayitlar,
    arsivGunleri,
    kullanicilar,
    kasalar,
    hareketKayitlari
  };
  const blob = new Blob([JSON.stringify(yedekPaket, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  const dosyaAdi = `Ertu_Kasa_Yedek_${bugunIso}.json`;
  link.href = URL.createObjectURL(blob);
  link.download = dosyaAdi;
  link.click();
  hareketEkle('Yedek İndirdi', dosyaAdi);
}

function yedekYukle(event) {
  if (!yetkiVarMi('excelYedek')) { alert('Yedek geri yükleme yetkiniz yok.'); return; }
  const dosya = event.target.files[0];
  if (!dosya) return;
  const okuyucu = new FileReader();
  okuyucu.onload = function(e) {
    try {
      const veri = JSON.parse(e.target.result);
      if (!veri || !Array.isArray(veri.kayitlar)) {
        alert('Geçersiz yedek dosyası.');
        return;
      }
      if (confirm('Mevcut tüm kayıtların, kasaların, arşivin ve kullanıcıların üzerine yedek yüklenecek. Emin misiniz?')) {
        firmalar = Array.isArray(veri.firmalar) ? veri.firmalar : JSON.parse(JSON.stringify(VARSAYILAN_FIRMALAR));
        aktifFirmaId = veri.aktifFirmaId || firmalar[0].id;
        kayitlar = veri.kayitlar || [];
        arsivGunleri = veri.arsivGunleri || [];
        hareketKayitlari = veri.hareketKayitlari || [];
        if (veri.devirler && typeof veri.devirler === 'object') {
          devirler = veri.devirler;
        } else {
          devirler = { [anaKasaIdFor(aktifFirmaId)]: parseFloat(veri.dundenDevir) || 0 };
        }
        if (Array.isArray(veri.kullanicilar) && veri.kullanicilar.length > 0) kullanicilar = veri.kullanicilar;
        if (Array.isArray(veri.kasalar)) kasalar = veri.kasalar;
        verileriDogrula();

        if (!hafizayaKaydet()) return;
        hareketEkle('Yedek Geri Yükledi', `${dosya.name} dosyasından geri yüklendi.`);
        yedekModalKapat();
        ekraniGuncelle();
        alert('Yedek başarıyla geri yüklendi!');
      }
    } catch (err) {
      alert('Yedek dosyası okunamadı: ' + err.message);
    }
  };
  okuyucu.readAsText(dosya);
  event.target.value = '';
}

function kayitBulIdIle(id) {
  const aktif = firmaKayitlari().find(x => x.id === id);
  if (aktif) return { kayit: aktif, yer: 'Aktif Defter' };
  for (const gun of firmaArsivleri()) {
    const kasa = kasaBul(gun.kasaId);
    if (!kasa) continue;
    const arsivOk = yetkiVarMi('tumKasaGor') || yetkiVarMi('arsivGor') || kasa.tur === 'saha';
    if (!arsivOk) continue;
    const bul = (gun.kayitlar || []).find(x => x.id === id);
    if (bul) return { kayit: bul, yer: `Arşiv (${tarihTr(gun.tarih)})` };
  }
  return null;
}

function makbuzBasligiBelirle(k) {
  const ad = String(k.ad || '').toLocaleLowerCase('tr-TR');
  const tur = k.tur || '';
  if (ad.includes('tahsilat') || (tur === 'gelir' && !ad.includes('transfer'))) {
    return 'TAHSİLAT MAKBUZU';
  }
  if (ad.includes('ödeme') || ad.includes('gider') || tur === 'gider') {
    return 'TEDİYE MAKBUZU';
  }
  if (tur === 'transfer' || ad.includes('transfer')) {
    return 'TRANSFER MAKBUZU';
  }
  return 'İŞLEM MAKBUZU';
}

/* ================= MHT-80 / 80MM BLUETOOTH TERMAL YAZICI ================= */
let termalYaziciCihaz = null;
let termalYaziciKarakteristik = null;

function turkceCp857Kodla(metin) {
  const harita = {
    'Ç': 0x80, 'ü': 0x81, 'é': 0x82, 'â': 0x83, 'ä': 0x84, 'à': 0x85, 'ç': 0x87,
    'ê': 0x88, 'ë': 0x89, 'è': 0x8A, 'ï': 0x8B, 'î': 0x8C, 'ı': 0x8D, 'Ä': 0x8E,
    'É': 0x90, 'æ': 0x91, 'Æ': 0x92, 'ô': 0x93, 'ö': 0x94, 'ò': 0x95, 'û': 0x96,
    'ù': 0x97, 'İ': 0x98, 'Ö': 0x99, 'Ü': 0x9A, 'ø': 0x9B, '£': 0x9C, 'Ø': 0x9D,
    'Ş': 0x9E, 'ş': 0x9F, 'á': 0xA0, 'í': 0xA1, 'ó': 0xA2, 'ú': 0xA3, 'ñ': 0xA4,
    'Ñ': 0xA5, 'Ğ': 0xA6, 'ğ': 0xA7
  };
  const temiz = String(metin || '').replace(/₺/g, 'TL');
  const bytes = [];
  for (let i = 0; i < temiz.length; i++) {
    const ch = temiz[i];
    if (harita[ch] !== undefined) bytes.push(harita[ch]);
    else {
      const code = temiz.charCodeAt(i);
      bytes.push(code < 128 ? code : 0x3F);
    }
  }
  return new Uint8Array(bytes);
}

function termalSatirHizala(sol, sag, genislik = 48) {
  sol = String(sol || '');
  sag = String(sag || '');
  const bosluk = genislik - sol.length - sag.length;
  return bosluk > 0 ? sol + ' '.repeat(bosluk) + sag + '\n' : sol + ' ' + sag + '\n';
}

async function bluetoothYaziciBaglan() {
  if (!navigator.bluetooth) {
    alert('Android tablette Google Chrome tarayıcısını kullandığınızdan ve sitenin HTTPS (Cloudflare) üzerinden açıldığından emin olun.');
    return false;
  }

  try {
    if (!termalYaziciCihaz || !termalYaziciCihaz.gatt.connected) {
      const servisler = [
        '000018f0-0000-1000-8000-00805f9b34fb',
        'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
        '49535343-fe7d-4ae5-8fa9-9fafd205e455',
        '0000ff00-0000-1000-8000-00805f9b34fb',
        '0000fee7-0000-1000-8000-00805f9b34fb'
      ];

      termalYaziciCihaz = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: servisler
      });

      const server = await termalYaziciCihaz.gatt.connect();
      const aktifServisler = await server.getPrimaryServices();

      termalYaziciKarakteristik = null;
      for (const srv of aktifServisler) {
        const karakteristikler = await srv.getCharacteristics();
        for (const char of karakteristikler) {
          if (char.properties.write || char.properties.writeWithoutResponse) {
            termalYaziciKarakteristik = char;
            break;
          }
        }
        if (termalYaziciKarakteristik) break;
      }

      if (!termalYaziciKarakteristik) {
        alert('Yazıcıya bağlanıldı fakat yazma kanalı bulunamadı. Yazıcının BLE modunun açık olduğundan emin olun.');
        return false;
      }
    }
    return true;
  } catch (err) {
    if (err.name !== 'NotFoundError') alert('Bluetooth Hatası: ' + err.message);
    return false;
  }
}

async function termalMakbuzYazdir(kayitId) {
  const sonuc = kayitBulIdIle(kayitId);
  if (!sonuc) return;
  const k = sonuc.kayit;

  const baglandi = await bluetoothYaziciBaglan();
  if (!baglandi) return;

  const firma = aktifFirmaGetir();
  const baslik = makbuzBasligiBelirle(k);
  const bankaMetni = k.hedef_banka
    ? `${k.banka} -> ${k.hedef_banka}`
    : (k.banka || (k.ad && k.ad.includes('Nakit') ? 'Nakit' : '-'));
  const tutarMetni = Number(k.tutar || 0).toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + ' TL';

  const komutlar = [];
  const ekle = (arr) => komutlar.push(...arr);
  const metinEkle = (str) => komutlar.push(...turkceCp857Kodla(str));

  ekle([0x1B, 0x40]);
  ekle([0x1B, 0x74, 0x12]);

  ekle([0x1B, 0x61, 0x01]);
  ekle([0x1B, 0x45, 0x01]);
  ekle([0x1D, 0x21, 0x11]);
  metinEkle((firma ? firma.ad : 'ErtuKasa') + '\n');
  ekle([0x1D, 0x21, 0x00]);
  metinEkle(baslik + '\n');
  ekle([0x1B, 0x45, 0x00]);
  metinEkle('================================================\n');

  ekle([0x1B, 0x61, 0x00]);
  metinEkle(termalSatirHizala('Tarih:', tarihTr(k.tarih)));
  metinEkle(termalSatirHizala('Belge No:', '#' + k.id));
  metinEkle(termalSatirHizala('Kasa:', kasaAdi(k.kasaId)));
  metinEkle(termalSatirHizala('Islem:', k.ad));
  metinEkle(termalSatirHizala('Hesap:', bankaMetni));
  metinEkle(termalSatirHizala('Personel:', k.olusturanAd || '-'));
  metinEkle('------------------------------------------------\n');
  metinEkle('Aciklama:\n');
  metinEkle((k.aciklama || '-') + '\n');
  metinEkle('================================================\n');

  ekle([0x1B, 0x45, 0x01]);
  ekle([0x1D, 0x21, 0x01]);
  metinEkle(termalSatirHizala('TUTAR:', tutarMetni));
  ekle([0x1D, 0x21, 0x00]);
  ekle([0x1B, 0x45, 0x00]);
  metinEkle('================================================\n');

  ekle([0x1B, 0x61, 0x01]);
  metinEkle('Teslim Eden                  Teslim Alan\n\n\n');
  metinEkle('Iyi Gunler Dileriz\n\n\n\n\n');
  ekle([0x1D, 0x56, 0x42, 0x00]);

  const veri = new Uint8Array(komutlar);
  const paketBoyutu = 20;
  try {
    for (let i = 0; i < veri.length; i += paketBoyutu) {
      const parca = veri.slice(i, i + paketBoyutu);
      if (termalYaziciKarakteristik.properties.writeWithoutResponse) {
        await termalYaziciKarakteristik.writeValueWithoutResponse(parca);
      } else {
        await termalYaziciKarakteristik.writeValue(parca);
      }
      await new Promise(r => setTimeout(r, 15));
    }
  } catch (err) {
    alert('Yazıcıya veri gönderilemedi: ' + err.message);
  }
}

function makbuzModuYazdir(mod) {
  document.body.classList.remove('yazdir-a4', 'yazdir-80mm');
  document.body.classList.add(mod === '80mm' ? 'yazdir-80mm' : 'yazdir-a4');
  window.print();
}

function dekontAc(id) {
  const sonuc = kayitBulIdIle(id);
  if (!sonuc) return;
  const k = sonuc.kayit;
  const kasa = kasaBul(k.kasaId);
  if (!kasa || !kasaKayitGorunur(k, kasa)) {
    alert('Bu kaydı görüntüleme yetkiniz yok.');
    return;
  }

  const baslik = makbuzBasligiBelirle(k);
  const bankaMetni = k.hedef_banka ? `${k.banka} ➔ ${k.hedef_banka}` : (k.banka || (k.ad && k.ad.includes('Nakit') ? 'Nakit' : '-'));

  const fotolar = (k.makbuz_fotolar && Array.isArray(k.makbuz_fotolar) && k.makbuz_fotolar.length)
    ? k.makbuz_fotolar
    : (k.makbuz_foto ? [k.makbuz_foto] : []);

  const fotoHtml = fotolar.length
    ? `<div class="dekont-foto-alani no-print">
         <div style="font-size:11.5px; font-weight:bold; color:#555; margin-bottom:4px;">📷 Belge fotoğrafları (${fotolar.length}) – büyütmek için tıklayın</div>
         <div style="display:flex; flex-wrap:wrap; gap:6px; justify-content:center;">
           ${fotolar.map((src, i) => `
             <img src="${src}" alt="Belge ${i+1}" style="width:72px; height:54px; object-fit:cover; border-radius:4px; cursor:pointer; border:1px solid #ddd;" onclick="tamEkranFotoAc(this.src, 'Belge_${k.tarih}_${k.id}_${i+1}.jpg')">
           `).join('')}
         </div>
       </div>`
    : '';

  document.getElementById('dekontModalBaslik').innerText = `🧾 ${baslik}`;
  document.getElementById('dekontIcerik').innerHTML = `
    <div class="dekont-kagidi">
      <div class="dekont-baslik-alani">
        <h3>${htmlKacis(baslik)}</h3>
      </div>
      <div class="dekont-satir"><span>Tarih:</span><strong>${tarihTr(k.tarih)}</strong></div>
      <div class="dekont-satir"><span>İşlem Türü:</span><strong>${htmlKacis(k.ad)}</strong></div>
      <div class="dekont-satir"><span>Banka / Hesap:</span><strong>${htmlKacis(bankaMetni)}</strong></div>
      <div class="dekont-satir"><span>Açıklama:</span><strong>${htmlKacis(k.aciklama || '-')}</strong></div>
      <div class="dekont-tutar-kutu">
        <span>TUTAR:</span>
        <span>${paraFormat(k.tutar)}</span>
      </div>
    </div>
    ${fotoHtml}
    <div class="dekont-aksiyonlar no-print" style="display:flex; flex-direction:column; gap:6px;">
      <button type="button" class="aksiyon-btn turuncu" style="width:100%; padding:11px; font-size:14px;" onclick="termalMakbuzYazdir(${k.id})">🔵 Bluetooth Termal Yazdır (MHT-80 / 80mm)</button>
      <div style="display:flex; gap:6px;">
        <button type="button" class="aksiyon-btn" style="flex:1;" onclick="makbuzModuYazdir('80mm')">🧾 80mm Tarayıcı Çıktısı</button>
        <button type="button" class="aksiyon-btn koyu" style="flex:1;" onclick="makbuzModuYazdir('a4')">🖨️ A4 Yazdır / PDF</button>
      </div>
    </div>
  `;
  document.body.classList.add('makbuz-acik');
  document.getElementById('dekontModal').style.display = 'flex';
}
function dekontModalKapat() {
  document.body.classList.remove('makbuz-acik');
  document.getElementById('dekontModal').style.display = 'none';
}

/* ================= İLK AÇILIŞ ================= */
ekraniGuncelle();

function tarihtenSonrakiIslemleriSil(sinirIsoTarih = '2026-11-30', arsiviDeTemizle = false) {
  if (!yetkiVarMi('tumKasaGor') && !yetkiVarMi('baskasiSil')) {
    alert('Toplu silme yetkiniz bulunmuyor.');
    return;
  }

  const oncekiKayitlar = kayitlar.length;
  kayitlar = kayitlar.filter(k => !(k.firmaId === aktifFirmaId && k.tarih > sinirIsoTarih));
  const silinenAktif = oncekiKayitlar - kayitlar.length;

  let silinenArsiv = 0;
  if (arsiviDeTemizle) {
    arsivGunleri.forEach(gun => {
      if (gun.firmaId === aktifFirmaId && Array.isArray(gun.kayitlar)) {
        const once = gun.kayitlar.length;
        gun.kayitlar = gun.kayitlar.filter(k => !(k.tarih > sinirIsoTarih));
        silinenArsiv += (once - gun.kayitlar.length);
      }
    });
  }

  hareketEkle('Tarih Sonrası Toplu Silme', `${tarihTr(sinirIsoTarih)} sonrası ${silinenAktif} aktif, ${silinenArsiv} arşiv kaydı silindi.`);
  hafizayaKaydet();
  ekraniGuncelle();
  alert(`${silinenAktif} aktif işlem silindi${arsiviDeTemizle ? `, ${silinenArsiv} arşiv kaydı temizlendi` : ''}.`);
}
