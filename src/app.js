import './client-bridge.ts';

(function () {
  'use strict';

  var STORAGE_KEY = 'ertukasa_v30_state';

  var DEFAULT_BANKS = [
    'Ziraat Bankası', 'Garanti BBVA', 'İş Bankası', 'Yapı Kredi', 'Akbank',
    'Halkbank', 'VakıfBank', 'QNB Finansbank', 'DenizBank', 'Diğer Banka'
  ];

  var CATEGORIES = [
    { key: 'tahsilat', icon: '', label: 'TAHSİLAT', short: 'TAHSİLAT' },
    { key: 'odeme', icon: '', label: 'ÖDEME', short: 'ÖDEME' },
    { key: 'gider', icon: '', label: 'GİDER', short: 'GİDER' },
    { key: 'banka', icon: '', label: 'BANKA', short: 'BANKA' },
    { key: 'kredi', icon: '', label: 'KREDİ KARTI', short: 'KREDİ K.' },
    { key: 'bakiye', icon: '', label: 'BAKİYE İŞLEMLERİ', short: 'BAKİYE' },
    { key: 'kasa', icon: '', label: 'KASA TRANSFERİ', short: 'KASA TRANSFER', managerOnly: true },
    { key: 'kapanis', icon: '', label: 'KASA KAPANIŞ', short: 'KAPANIŞ' }
  ];

  var KASA_KUPURLER = [
    { deger: 200, key: '200', etiket: '200 TL' },
    { deger: 100, key: '100', etiket: '100 TL' },
    { deger: 50, key: '50', etiket: '50 TL' },
    { deger: 20, key: '20', etiket: '20 TL' },
    { deger: 10, key: '10', etiket: '10 TL' },
    { deger: 5, key: '5', etiket: '5 TL' },
    { deger: 1, key: '1', etiket: '1 TL' },
    { deger: 0.5, key: '0.5', etiket: '0,50 TL' }
  ];

  var OPERATIONS = [
    { id: 'nakit-tahsilat', cat: 'tahsilat', btn: '+ NAKİT', name: 'Nakit Tahsilat', tur: 'gelir', bank: 'hayir', saha: true },
    { id: 'visa-tahsilat', cat: 'tahsilat', btn: '+ VİSA', name: 'Visa Tahsilat', tur: 'gelir', bank: 'evet', saha: true },
    { id: 'cek-tahsilat', cat: 'tahsilat', btn: '+ ÇEK', name: 'Çek Tahsilat', tur: 'gelir', bank: 'opsiyonel', saha: true },
    { id: 'senet-tahsilat', cat: 'tahsilat', btn: '+ SENET', name: 'Senet Tahsilat', tur: 'gelir', bank: 'hayir', saha: true },
    { id: 'bankaya-gelen', cat: 'tahsilat', btn: '+ BANKAYA GELEN', name: 'Bankaya Gelen', tur: 'gelir', bank: 'evet', saha: false },
    { id: 'mail-order-tahsilat', cat: 'tahsilat', btn: '+ MAİL ORDER', name: 'Mail Order Tahsilat', tur: 'gelir', bank: 'evet', saha: false },

    { id: 'nakit-odeme', cat: 'odeme', btn: '- NAKİT', name: 'Nakit Ödeme', tur: 'odeme', bank: 'hayir', saha: false },
    { id: 'visa-odeme', cat: 'odeme', btn: '- VİSA', name: 'Visa Ödeme', tur: 'odeme', bank: 'evet', saha: false },
    { id: 'havale-odeme', cat: 'odeme', btn: '- HAVALE', name: 'Havale Ödeme', tur: 'odeme', bank: 'evet', saha: false },
    { id: 'mail-order-odeme', cat: 'odeme', btn: '- MAİL ORDER', name: 'Mail Order Ödeme', tur: 'odeme', bank: 'evet', saha: false },
    { id: 'cek-senet-odeme', cat: 'odeme', btn: '- ÇEK SENET', name: 'Çek Senet Ödeme', tur: 'odeme', bank: 'evet', saha: false },

    { id: 'nakit-gider', cat: 'gider', btn: '- NAKİT GİDER', name: 'Nakit Gider', tur: 'gider', bank: 'hayir', saha: true },
    { id: 'visa-gider', cat: 'gider', btn: '- VİSA GİDER', name: 'Visa Gider', tur: 'gider', bank: 'evet', saha: true },
    { id: 'banka-gider', cat: 'gider', btn: '- BANKA GİDER', name: 'Banka Gider', tur: 'gider', bank: 'evet', saha: false },
    { id: 'banka-kesintiler', cat: 'gider', btn: '- BANKA KESİNTİLER', name: 'Banka Kesintiler', tur: 'gider', bank: 'evet', saha: false },

    { id: 'bankaya-yatan', cat: 'banka', btn: '⇄ BANKAYA YATAN', name: 'Bankaya Yatan', tur: 'transfer', bank: 'evet', saha: false },
    { id: 'bankadan-cekilen', cat: 'banka', btn: '⇄ BANKADAN ÇEKİLEN', name: 'Bankadan Çekilen', tur: 'transfer', bank: 'evet', saha: false },
    { id: 'banka-transfer', cat: 'banka', btn: '⇄ BANKA TRANSFER', name: 'Banka Transfer', tur: 'transfer', bank: 'cift', saha: false },
    { id: 'pos-tahsilati', cat: 'banka', btn: '⇄ POS TAHSİLATI', name: 'POS Tahsilatı', tur: 'transfer', bank: 'evet', saha: false },
    { id: 'cek-senet-tahsilati', cat: 'banka', btn: '⇄ ÇEK SENET TAHSİLATI', name: 'Çek Senet Tahsilatı', tur: 'transfer', bank: 'evet', saha: false },
    { id: 'cek-senet-odemesi', cat: 'banka', btn: '⇄ ÇEK SENET ÖDEMESİ', name: 'Çek Senet Ödemesi', tur: 'transfer', bank: 'evet', saha: false },
    { id: 'banka-bakiye-duzelt', cat: 'banka', btn: 'BAKİYE DÜZELT', name: 'Banka Bakiye Düzelt', tur: 'transfer', bank: 'evet', saha: false },

    { id: 'kk-nakit-cekim', cat: 'kredi', btn: '+ NAKİT ÇEKİM', name: 'Kart Nakit Çekim', tur: 'kredi', bank: 'evet', saha: false },
    { id: 'kk-nakit-yatirma', cat: 'kredi', btn: '- NAKİT YATIRMA', name: 'Kart Nakit Yatırma', tur: 'kredi', bank: 'evet', saha: false },
    { id: 'kk-kredi-kullanim', cat: 'kredi', btn: '+ KREDİ KULLANIM', name: 'Kart Kredi Kullanım', tur: 'kredi', bank: 'evet', saha: false },
    { id: 'kk-hesaptan-odeme', cat: 'kredi', btn: '- HESAPTAN ÖDEME', name: 'Kart Hesaptan Ödeme', tur: 'kredi', bank: 'evet', saha: false },

    { id: 'satin-alma', cat: 'bakiye', btn: '+ SATIN ALMA', name: 'Satın Alma', tur: 'bakiye', bank: 'hayir', saha: false },
    { id: 'satis', cat: 'bakiye', btn: '- SATIŞ', name: 'Satış', tur: 'bakiye', bank: 'hayir', saha: false },
    { id: 'borc-ekle', cat: 'bakiye', btn: '- BORÇ EKLE', name: 'Borç Ekle', tur: 'bakiye', bank: 'hayir', saha: false },
    { id: 'alacak-ekle', cat: 'bakiye', btn: '+ ALACAK EKLE', name: 'Alacak Ekle', tur: 'bakiye', bank: 'hayir', saha: false },

    { id: 'kasa-transferi', cat: 'kasa', btn: '⇄ KASA TRANSFERİ', name: 'Kasa Transferi', tur: 'transfer', bank: 'kasa', saha: false, managerOnly: true },

    { id: 'kasa-eksigi', cat: 'kapanis', btn: '- KASA EKSİĞİ', name: 'Kasa Eksiği', tur: 'gider', bank: 'hayir', saha: true },
    { id: 'kasa-fazlasi', cat: 'kapanis', btn: '+ KASA FAZLASI', name: 'Kasa Fazlası', tur: 'gelir', bank: 'hayir', saha: true }
  ];

  function bugunIso() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function tarihTr(iso) {
    if (!iso || iso.indexOf('-') === -1) return iso || '';
    var p = iso.split('-');
    return p[2] + '.' + p[1] + '.' + p[0];
  }
  function kayitSaat(k) {
    if (!k) return '';
    var ts = Number(k.id);
    if (!isFinite(ts) || ts < 946684800000 || ts > 4102444800000) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function paraFormat(v) {
    return Number(v || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function safeImgSrc(src) {
    var s = String(src || '').trim();
    return /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s) ? s : '';
  }
  function tutarCanliFormatla(input) {
    var mevcut = input.value;
    var onceki = input.dataset.sonDeger || '';
    var imlecPos = input.selectionStart != null ? input.selectionStart : mevcut.length;

    var oncekiVirgul = (onceki.match(/,/g) || []).length;
    var simdikiVirgul = (mevcut.match(/,/g) || []).length;

    var islenecek = mevcut;
    if (simdikiVirgul > oncekiVirgul && islenecek.indexOf('.') === -1) {
      var sol = islenecek.slice(0, imlecPos);
      var sag = islenecek.slice(imlecPos);
      var sonV = sol.lastIndexOf(',');
      if (sonV !== -1) {
        islenecek = sol.slice(0, sonV) + '.' + sol.slice(sonV + 1) + sag;
      }
    }

    var solAnlamli = 0;
    for (var i = 0; i < imlecPos; i++) {
      if (/[0-9.]/.test(islenecek[i])) solAnlamli++;
    }

    var temiz = islenecek.replace(/,/g, '').replace(/[^0-9.]/g, '');
    var ilkNokta = temiz.indexOf('.');
    if (ilkNokta !== -1) {
      temiz = temiz.slice(0, ilkNokta + 1) + temiz.slice(ilkNokta + 1).replace(/\./g, '');
    }

    var p = temiz.split('.');
    var tam = p[0] || '';
    if (tam.length > 1 && tam.charAt(0) === '0') {
      tam = tam.replace(/^0+/, '') || '0';
    }
    var intP = tam.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    var yeni = p.length > 1 ? (intP || '0') + '.' + p[1].slice(0, 2) : intP;

    input.value = yeni;
    input.dataset.sonDeger = yeni;

    var yeniPos = 0, sayilan = 0;
    while (yeniPos < yeni.length && sayilan < solAnlamli) {
      if (/[0-9.]/.test(yeni[yeniPos])) sayilan++;
      yeniPos++;
    }
    try { input.setSelectionRange(yeniPos, yeniPos); } catch (e) {}
    return yeni;
  }
  function parseTutar(raw) {
    return raw ? parseFloat(String(raw).trim().replace(/,/g, '')) : NaN;
  }
  function numToInput(n) {
    if (isNaN(n)) return '';
    var p = String(n).split('.');
    return p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (p.length > 1 ? '.' + p[1] : '');
  }

  function defaultYetkiAyar() {
    return { yoneticiArama: true, yoneticiBakiye: true, yoneticiOps: {}, sahaOps: {}, silinenKasalar: {}, kisiYetki: {}, cariListesi: [], cariGuncelleme: null, cariBazTs: null, cariBazTarih: null };
  }

  function defaultData() {
    return {
      firmaAd: 'Yaşar Manifatura',
      kutuGoster: false,
      kutuSayisi: 0,
      sonKutuSayisi: 3,
      sifreSor: false,
      yetkiAyar: defaultYetkiAyar(),
      kullanicilar: [
        { id: 'u_admin', ad: 'Yönetici (Tüm Alanlar)', rol: 'yonetici', sifre: '' },
        { id: 'u_saha1', ad: 'Ahmet (Saha)', rol: 'saha', saha: true, sifre: '' }
      ],
      aktifKulId: 'u_admin',
      kasalar: [
        { id: 'ana', ad: 'Ana Kasa', tur: 'ana', aktif: true, yetkiliIds: ['u_admin'] },
        { id: 'kasa_19', ad: 'Kasa 19 (Ahmet)', tur: 'saha', aktif: true, yetkiliIds: ['u_admin', 'u_saha1'] }
      ],
      aktifKasaId: 'ana',
      kayitlar: []
    };
  }

  function normalizeData(rawObj) {
    var def = defaultData();
    var p = Object.assign(def, rawObj || {});
    if (Array.isArray(p.arsiv) && p.arsiv.length) {
      p.arsiv.forEach(function (a) {
        (a.kayitlar || []).forEach(function (k) {
          if (!p.kayitlar.some(function (x) { return x.id === k.id; })) {
            p.kayitlar.push(Object.assign({}, k, { teslimEdildi: true }));
          }
        });
      });
    }
    delete p.arsiv;
    var odemeAdlari = ['Nakit Ödeme', 'Visa Ödeme', 'Havale Ödeme', 'Mail Order Ödeme', 'Çek Senet Ödeme'];
    (p.kayitlar || []).forEach(function (k) {
      if (odemeAdlari.indexOf(k.ad) !== -1) k.tur = 'odeme';
    });
    if (p.kutuSayisi === undefined) p.kutuSayisi = p.kutuGoster ? 3 : 0;
    p.kutuSayisi = Math.max(0, Math.min(3, Number(p.kutuSayisi) || 0));
    p.kutuGoster = p.kutuSayisi > 0;
    if (!(p.sonKutuSayisi >= 1 && p.sonKutuSayisi <= 3)) {
      p.sonKutuSayisi = p.kutuSayisi > 0 ? p.kutuSayisi : 3;
    }
    var ya = Object.assign(defaultYetkiAyar(), p.yetkiAyar || {});
    ya.yoneticiOps = Object.assign({}, ya.yoneticiOps || {});
    ya.sahaOps = Object.assign({}, ya.sahaOps || {});
    ya.silinenKasalar = Object.assign({}, ya.silinenKasalar || {});
    ya.kisiYetki = Object.assign({}, ya.kisiYetki || {});
    ya.cariListesi = Array.isArray(ya.cariListesi) ? ya.cariListesi.map(function (c) {
      var item = { ad: String((c && c.ad) || '').trim(), bakiye: Number(c && c.bakiye) || 0, not: (c && c.not) ? String(c.not).trim() : '' };
      if (c && typeof c.bazTs === 'number' && isFinite(c.bazTs) && c.bazTs > 0) item.bazTs = Math.floor(c.bazTs);
      if (c && typeof c.bazTarih === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.bazTarih.trim())) item.bazTarih = c.bazTarih.trim();
      return item;
    }).filter(function (c) { return Boolean(c.ad); }) : [];
    ya.cariGuncelleme = ya.cariGuncelleme ? String(ya.cariGuncelleme) : null;
    ya.cariBazTs = (typeof ya.cariBazTs === 'number' && isFinite(ya.cariBazTs) && ya.cariBazTs > 0) ? Math.floor(ya.cariBazTs) : null;
    ya.cariBazTarih = (typeof ya.cariBazTarih === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ya.cariBazTarih.trim())) ? ya.cariBazTarih.trim() : null;
    if (ya.kutuGorunurluk && typeof ya.kutuGorunurluk === 'object') {
      ya.kutuGorunurluk = { s: Boolean(ya.kutuGorunurluk.s), m: Boolean(ya.kutuGorunurluk.m), k: Boolean(ya.kutuGorunurluk.k) };
    } else {
      ya.kutuGorunurluk = { s: p.kutuSayisi >= 1, m: p.kutuSayisi >= 2, k: p.kutuSayisi >= 3 };
    }
    if (ya.sonKutuGorunurluk && typeof ya.sonKutuGorunurluk === 'object') {
      ya.sonKutuGorunurluk = { s: Boolean(ya.sonKutuGorunurluk.s), m: Boolean(ya.sonKutuGorunurluk.m), k: Boolean(ya.sonKutuGorunurluk.k) };
    } else {
      var sk = p.sonKutuSayisi || 3;
      ya.sonKutuGorunurluk = { s: sk >= 1, m: sk >= 2, k: sk >= 3 };
    }
    p.kutuSayisi = (ya.kutuGorunurluk.s ? 1 : 0) + (ya.kutuGorunurluk.m ? 1 : 0) + (ya.kutuGorunurluk.k ? 1 : 0);
    p.kutuGoster = p.kutuSayisi > 0;
    p.yetkiAyar = ya;
    cariCacheRev++;
    (p.kullanicilar || []).forEach(function (u) {
      if (u.ozelOps && typeof u.ozelOps === 'object') u.ozelOps = Object.assign({}, u.ozelOps);
    });
    return p;
  }

  function loadData() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      return normalizeData(JSON.parse(raw));
    } catch (e) {
      return defaultData();
    }
  }

  var data = defaultData();
  var cloudUser = null;
  var companySession = null;
  var isProgramOwner = false;
  var companyLicense = null;
  var companySupportAccess = null;
  var cloudCompanies = [];
  var activeCompanyId = null;
  var activeCompanyCode = '';
  var lastSynced = { settings: '', staff: '', registers: '', transactions: '' };

  function buildSettingsPayload() {
    return {
      firmaAd: data.firmaAd,
      kutuSayisi: kutuVarsayilanAdet(),
      sonKutuSayisi: data.sonKutuSayisi || 3,
      sifreSor: !!data.sifreSor,
      yetkiAyar: data.yetkiAyar || defaultYetkiAyar(),
      aktifKulId: data.aktifKulId,
      aktifKasaId: data.aktifKasaId
    };
  }

  function captureSyncSnapshots() {
    lastSynced.settings = JSON.stringify(buildSettingsPayload());
    lastSynced.staff = JSON.stringify((data.kullanicilar || []).map(function (u) { return Object.assign({}, u, { sifre: '' }); }));
    lastSynced.registers = JSON.stringify(data.kasalar || []);
    lastSynced.transactions = JSON.stringify(data.kayitlar || []);
  }

  function renderCompanyOptions() {}

  var OFFLINE_META_KEY = 'ertukasa_offline_meta';
  var offlinePendingCount = 0;
  var offlineSyncing = false;
  var offlineModeRestored = false;
  var offlineNeedsLogin = false;
  var offlineLastErr = '';
  var offlineSnapTimer = null;

  var ErtuOffline = (function () {
    var DB_NAME = 'ertukasa_offline_db';
    var DB_VER = 1;
    var dbPromise = null;
    var memSnaps = {};
    var memQueues = {};

    function openDb() {
      if (dbPromise) return dbPromise;
      if (typeof indexedDB === 'undefined') return Promise.resolve(null);
      dbPromise = new Promise(function (resolve) {
        try {
          var req = indexedDB.open(DB_NAME, DB_VER);
          req.onupgradeneeded = function (e) {
            var db = e.target.result;
            if (!db.objectStoreNames.contains('snapshots')) {
              db.createObjectStore('snapshots', { keyPath: 'companyId' });
            }
            if (!db.objectStoreNames.contains('queue')) {
              db.createObjectStore('queue', { keyPath: 'companyId' });
            }
          };
          req.onsuccess = function (e) { resolve(e.target.result); };
          req.onerror = function () { resolve(null); };
          req.onblocked = function () { resolve(null); };
        } catch (err) {
          resolve(null);
        }
      });
      return dbPromise;
    }

    function idbGet(storeName, key) {
      return openDb().then(function (db) {
        if (!db) return storeName === 'snapshots' ? (memSnaps[key] || null) : (memQueues[key] || null);
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(storeName, 'readonly');
            var req = tx.objectStore(storeName).get(key);
            req.onsuccess = function () { resolve(req.result || null); };
            req.onerror = function () { resolve(null); };
          } catch (e) {
            resolve(null);
          }
        });
      });
    }

    function idbPut(storeName, val) {
      if (storeName === 'snapshots') memSnaps[val.companyId] = val;
      else memQueues[val.companyId] = val;
      return openDb().then(function (db) {
        if (!db) return;
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).put(val);
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { resolve(); };
            tx.onabort = function () { resolve(); };
          } catch (e) {
            resolve();
          }
        });
      });
    }

    function idbDel(storeName, key) {
      if (storeName === 'snapshots') delete memSnaps[key];
      else delete memQueues[key];
      return openDb().then(function (db) {
        if (!db) return;
        return new Promise(function (resolve) {
          try {
            var tx = db.transaction(storeName, 'readwrite');
            tx.objectStore(storeName).delete(key);
            tx.oncomplete = function () { resolve(); };
            tx.onerror = function () { resolve(); };
          } catch (e) {
            resolve();
          }
        });
      });
    }

    function emptyQueue(cid) {
      return {
        companyId: String(cid),
        txUpserts: {},
        txDeletes: [],
        hasSettings: false,
        settings: null,
        hasRegisters: false,
        registers: null,
        hasStaff: false,
        staff: null,
        updatedAt: Date.now()
      };
    }

    return {
      saveSnapshot: function (snap) {
        if (!snap || snap.companyId === null || snap.companyId === undefined) return Promise.resolve();
        var rec = Object.assign({}, snap, { companyId: String(snap.companyId), savedAt: Date.now() });
        return idbPut('snapshots', rec);
      },
      getSnapshot: function (cid) {
        if (cid === null || cid === undefined || cid === '') return Promise.resolve(null);
        return idbGet('snapshots', String(cid));
      },
      getQueue: function (cid) {
        if (cid === null || cid === undefined || cid === '') return Promise.resolve(null);
        return idbGet('queue', String(cid));
      },
      enqueueDelta: function (cid, delta) {
        var key = String(cid);
        return idbGet('queue', key).then(function (existing) {
          var q = existing ? Object.assign({}, emptyQueue(key), existing) : emptyQueue(key);
          q.txUpserts = Object.assign({}, q.txUpserts || {});
          var delSet = {};
          (q.txDeletes || []).forEach(function (id) { delSet[String(id)] = true; });
          if (delta.txDeletes && delta.txDeletes.length) {
            delta.txDeletes.forEach(function (id) {
              var sid = String(id);
              delete q.txUpserts[sid];
              delSet[sid] = true;
            });
          }
          if (delta.txUpserts) {
            Object.keys(delta.txUpserts).forEach(function (sid) {
              delete delSet[sid];
              q.txUpserts[sid] = delta.txUpserts[sid];
            });
          }
          q.txDeletes = Object.keys(delSet);
          if (delta.hasSettings) {
            q.hasSettings = true;
            q.settings = delta.settings;
          }
          if (delta.hasRegisters) {
            q.hasRegisters = true;
            q.registers = delta.registers;
          }
          if (delta.hasStaff) {
            q.hasStaff = true;
            q.staff = delta.staff;
          }
          q.updatedAt = Date.now();
          return idbPut('queue', q).then(function () { return q; });
        });
      },
      clearQueue: function (cid) {
        if (cid === null || cid === undefined || cid === '') return Promise.resolve();
        return idbDel('queue', String(cid));
      },
      clearCompany: function (cid) {
        if (cid === null || cid === undefined || cid === '') return Promise.resolve();
        var key = String(cid);
        return Promise.all([idbDel('snapshots', key), idbDel('queue', key)]);
      }
    };
  })();

  function countQueueOps(q) {
    if (!q) return 0;
    return Object.keys(q.txUpserts || {}).length +
      (Array.isArray(q.txDeletes) ? q.txDeletes.length : 0) +
      (q.hasSettings ? 1 : 0) +
      (q.hasRegisters ? 1 : 0) +
      (q.hasStaff ? 1 : 0);
  }

  function isNetworkError(err) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
    if (!err) return false;
    if (typeof TypeError !== 'undefined' && err instanceof TypeError) return true;
    var msg = String(err.message || err || '');
    return /failed to fetch|networkerror|network request failed|load failed|sunucu hatası \((502|503|504)\)|offline|timed? out/i.test(msg);
  }

  function isAuthExpiredError(err) {
    if (!err) return false;
    var msg = String(err.message || err || '');
    return /oturum|yetkisiz|\(401\)|\(403\)|token/i.test(msg);
  }

  function saveOfflineMeta(cid, mode) {
    try {
      if (!cid) { localStorage.removeItem(OFFLINE_META_KEY); return; }
      localStorage.setItem(OFFLINE_META_KEY, JSON.stringify({ companyId: String(cid), mode: mode || 'company' }));
    } catch (e) {}
  }

  function readOfflineMeta() {
    try {
      var raw = localStorage.getItem(OFFLINE_META_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function buildCompanySnapshotObject() {
    return {
      companyId: activeCompanyId,
      firmaKod: activeCompanyCode || '',
      firmaAd: data.firmaAd,
      lisans: companyLicense || null,
      destekErisim: companySupportAccess || { aktif: false, bitisTarihi: null, verilenKisi: null, destekModu: false },
      kutuSayisi: kutuVarsayilanAdet(),
      sonKutuSayisi: data.sonKutuSayisi || 3,
      kutuGoster: Boolean(kutuVarsayilanAdet() > 0),
      sifreSor: Boolean(data.sifreSor),
      yetkiAyar: data.yetkiAyar || defaultYetkiAyar(),
      aktifKulId: data.aktifKulId,
      aktifKasaId: data.aktifKasaId,
      kullanicilar: (data.kullanicilar || []).map(function (u) {
        return Object.assign({}, u, { sifre: '' });
      }),
      kasalar: data.kasalar || [],
      kayitlar: data.kayitlar || []
    };
  }

  function cacheCurrentSnapshot(immediate) {
    if (!activeCompanyId) return;
    var doSave = function () {
      if (!activeCompanyId) return;
      if (companySupportAccess && companySupportAccess.destekModu) return;
      saveOfflineMeta(activeCompanyId, companySession ? 'company' : 'google');
      ErtuOffline.saveSnapshot({
        companyId: String(activeCompanyId),
        mode: companySession ? 'company' : 'google',
        session: companySession || null,
        companies: cloudCompanies || [],
        isProgramOwner: Boolean(isProgramOwner),
        company: buildCompanySnapshotObject()
      });
    };
    clearTimeout(offlineSnapTimer);
    if (immediate) {
      doSave();
    } else {
      offlineSnapTimer = setTimeout(doSave, 800);
    }
  }

  function computeTxDelta(prevJsonStr, currList) {
    var prevMap = {};
    var prevList = [];
    if (prevJsonStr) {
      try { prevList = JSON.parse(prevJsonStr) || []; } catch (e) { prevList = []; }
    }
    prevList.forEach(function (tx) {
      if (tx && tx.id !== undefined && tx.id !== null) {
        prevMap[String(tx.id)] = JSON.stringify(tx);
      }
    });
    var currIds = {};
    var txUpserts = {};
    var txDeletes = [];
    (currList || []).forEach(function (tx) {
      if (!tx || tx.id === undefined || tx.id === null) return;
      var sid = String(tx.id);
      currIds[sid] = true;
      var str = JSON.stringify(tx);
      if (prevMap[sid] !== str) {
        txUpserts[sid] = tx;
      }
    });
    Object.keys(prevMap).forEach(function (sid) {
      if (!currIds[sid]) txDeletes.push(sid);
    });
    return { txUpserts: txUpserts, txDeletes: txDeletes };
  }

  function mergeQueueOntoCompany(serverCompany, q, isSaha) {
    var mergedKayitlar = Array.isArray(serverCompany && serverCompany.kayitlar)
      ? serverCompany.kayitlar.slice()
      : [];
    var idxById = {};
    mergedKayitlar.forEach(function (tx, i) {
      if (tx && tx.id !== undefined && tx.id !== null) idxById[String(tx.id)] = i;
    });

    var delMap = {};
    ((q && q.txDeletes) || []).forEach(function (id) { delMap[String(id)] = true; });
    if (Object.keys(delMap).length) {
      mergedKayitlar = mergedKayitlar.filter(function (tx) {
        if (!tx || tx.id === undefined || tx.id === null) return true;
        var sid = String(tx.id);
        if (!delMap[sid]) return true;
        if (isSaha && tx.teslimEdildi) return true;
        return false;
      });
      idxById = {};
      mergedKayitlar.forEach(function (tx, i) {
        if (tx && tx.id !== undefined && tx.id !== null) idxById[String(tx.id)] = i;
      });
    }

    var upserts = (q && q.txUpserts) || {};
    Object.keys(upserts).forEach(function (sid) {
      var tx = upserts[sid];
      if (!tx) return;
      if (idxById[sid] !== undefined) {
        var existing = mergedKayitlar[idxById[sid]];
        if (isSaha && existing && existing.teslimEdildi) return;
        mergedKayitlar[idxById[sid]] = tx;
      } else {
        idxById[sid] = mergedKayitlar.length;
        mergedKayitlar.push(tx);
      }
    });

    var mergedPayload = {};
    if (Object.keys(delMap).length || Object.keys(upserts).length) {
      mergedPayload.kayitlar = mergedKayitlar;
    }
    var mergedCompany = Object.assign({}, serverCompany, { kayitlar: mergedKayitlar });
    if (!isSaha && q) {
      if (q.hasSettings && q.settings) {
        Object.assign(mergedPayload, q.settings);
        Object.assign(mergedCompany, q.settings);
      }
      if (q.hasRegisters && Array.isArray(q.registers)) {
        mergedPayload.kasalar = q.registers;
        mergedCompany.kasalar = q.registers;
      }
      if (q.hasStaff && Array.isArray(q.staff)) {
        mergedPayload.kullanicilar = q.staff;
        mergedCompany.kullanicilar = q.staff.map(function (u) {
          return Object.assign({}, u, { sifre: '' });
        });
      }
    }
    return { mergedPayload: mergedPayload, mergedCompany: mergedCompany };
  }

  function renderOfflineBanner() {
    var el = document.getElementById('offlineBanner');
    if (!el) return;
    var online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    if (online && offlinePendingCount === 0 && !offlineSyncing) {
      el.style.display = 'none';
      el.textContent = '';
      el.className = 'offline-banner no-print';
      return;
    }
    el.style.display = 'flex';
    el.textContent = '';
    var msgSpan = document.createElement('span');
    if (offlineSyncing) {
      el.className = 'offline-banner syncing no-print';
      msgSpan.textContent = 'Bağlantı geldi. Bekleyen ' + offlinePendingCount + ' işlem sunucuya yükleniyor...';
      el.appendChild(msgSpan);
      return;
    }
    el.className = 'offline-banner no-print';
    if (!online) {
      msgSpan.textContent = offlinePendingCount > 0
        ? 'İnternet bağlantısı yok. ' + offlinePendingCount + ' işlem bu cihaza kaydedildi; bağlantı gelince otomatik yüklenecek.'
        : 'İnternet bağlantısı yok. Çevrimdışı çalışıyorsunuz; yaptığınız işlemler bağlantı gelince otomatik yüklenecek.';
      el.appendChild(msgSpan);
      return;
    }
    if (offlineNeedsLogin) {
      msgSpan.textContent = 'Bekleyen ' + offlinePendingCount + ' işlem var. Yüklemek için yeniden giriş yapın.';
      el.appendChild(msgSpan);
      return;
    }
    msgSpan.textContent = offlineLastErr
      ? 'Bekleyen ' + offlinePendingCount + ' işlem yüklenemedi (' + offlineLastErr + ').'
      : 'Bekleyen ' + offlinePendingCount + ' işlem yüklenmeyi bekliyor.';
    el.appendChild(msgSpan);
    var retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'offline-banner-btn';
    retryBtn.id = 'offlineRetryBtn';
    retryBtn.textContent = 'Şimdi Yükle';
    retryBtn.addEventListener('click', function () { flushOfflineQueue(false); });
    el.appendChild(retryBtn);
  }

  function loadOfflineQueueCount(cid) {
    return ErtuOffline.getQueue(cid).then(function (q) {
      offlinePendingCount = countQueueOps(q);
      renderOfflineBanner();
      return q;
    });
  }

  function queueOfflineChange(delta, silentToast) {
    if (!activeCompanyId) return Promise.resolve(null);
    return ErtuOffline.enqueueDelta(activeCompanyId, delta).then(function (q) {
      offlinePendingCount = countQueueOps(q);
      offlineLastErr = '';
      cacheCurrentSnapshot(true);
      renderOfflineBanner();
      if (!silentToast) {
        toast('İnternet yok — işlem cihaza kaydedildi, bağlantı gelince otomatik yüklenecek.');
      }
      return null;
    });
  }

  function flushOfflineQueue(sessiz) {
    if (offlineSyncing || !activeCompanyId || !window.ErtuCloud) return Promise.resolve(false);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      renderOfflineBanner();
      if (!sessiz) toast('İnternet bağlantısı yok.');
      return Promise.resolve(false);
    }
    offlineSyncing = true;
    offlineLastErr = '';
    renderOfflineBanner();

    var cid = activeCompanyId;
    var isSaha = Boolean(companySession && companySession.role === 'saha');
    var syncedCount = 0;

    return ErtuOffline.getQueue(cid).then(function (q) {
      var opCount = countQueueOps(q);
      if (!opCount) {
        offlinePendingCount = 0;
        offlineNeedsLogin = false;
        return false;
      }
      offlinePendingCount = opCount;
      syncedCount = opCount;

      var sessionReady = Promise.resolve(true);
      if (offlineModeRestored || (companySession && !window.ErtuCloud.getCompanySession())) {
        sessionReady = window.ErtuCloud.restoreCompanySession().then(function (res) {
          if (!res) {
            offlineNeedsLogin = true;
            return false;
          }
          companySession = res.session;
          if (Array.isArray(res.companies)) cloudCompanies = res.companies;
          offlineModeRestored = false;
          offlineNeedsLogin = false;
          return true;
        });
      }

      return sessionReady.then(function (ok) {
        if (!ok) return false;
        return window.ErtuCloud.loadCompany(Number(cid)).then(function (res) {
          if (!res || !res.company) throw new Error('Sunucu verisi alınamadı.');
          var merged = mergeQueueOntoCompany(res.company, q, isSaha);
          var payloadKeys = Object.keys(merged.mergedPayload);
          var uploadP = payloadKeys.length
            ? window.ErtuCloud.syncState(cid, merged.mergedPayload)
            : Promise.resolve({ ok: true });
          return uploadP.then(function (syncRes) {
            if (syncRes && Array.isArray(syncRes.companies)) {
              cloudCompanies = syncRes.companies;
              renderCompanyOptions();
            }
            return ErtuOffline.clearQueue(cid).then(function () {
              offlinePendingCount = 0;
              offlineModeRestored = false;
              offlineNeedsLogin = false;
              offlineLastErr = '';
              var korunanSekme = ui.sekme;
              var korunanKasa = data.aktifKasaId;
              var korunanForm = {
                kat: ui.kat, opId: ui.opId, tarih: ui.tarih,
                banka: ui.banka, hedefBanka: ui.hedefBanka, kaynakKasa: ui.kaynakKasa,
                hedefKasa: ui.hedefKasa, aciklama: ui.aciklama, aciklamaNot: ui.aciklamaNot,
                tutar: ui.tutar, fotolar: (ui.fotolar || []).slice()
              };
              applyLoadedCompany(merged.mergedCompany, { skipCache: true });
              ui.sekme = korunanSekme;
              ui.kat = korunanForm.kat;
              ui.opId = korunanForm.opId;
              ui.tarih = korunanForm.tarih;
              ui.banka = korunanForm.banka;
              ui.hedefBanka = korunanForm.hedefBanka;
              ui.kaynakKasa = korunanForm.kaynakKasa;
              ui.hedefKasa = korunanForm.hedefKasa;
              ui.aciklama = korunanForm.aciklama;
              ui.aciklamaNot = korunanForm.aciklamaNot || '';
              ui.tutar = korunanForm.tutar;
              ui.fotolar = korunanForm.fotolar;
              if (korunanKasa && erisilebilirKasalar().some(function (x) { return x.id === korunanKasa; })) {
                data.aktifKasaId = korunanKasa;
              }
              cacheCurrentSnapshot(true);
              render();
              toast('İnternet bağlantısı geri geldi. Bekleyen ' + syncedCount + ' işlem yüklendi.');
              return true;
            });
          });
        });
      });
    }).catch(function (err) {
      if (isAuthExpiredError(err)) {
        offlineNeedsLogin = true;
      } else {
        offlineLastErr = isNetworkError(err)
          ? 'bağlantı sorunu'
          : (err && err.message ? err.message : 'yükleme hatası');
      }
      if (!sessiz) {
        toast('Bekleyen işlemler yüklenemedi: ' + (err && err.message ? err.message : 'Bağlantı sorunu'));
      }
      return false;
    }).finally(function () {
      offlineSyncing = false;
      renderOfflineBanner();
    });
  }

  function applyPendingAndSyncAfterLoad(serverCompany) {
    if (!serverCompany || !activeCompanyId) return Promise.resolve();
    return ErtuOffline.getQueue(activeCompanyId).then(function (q) {
      var cnt = countQueueOps(q);
      offlinePendingCount = cnt;
      if (cnt > 0) {
        var isSaha = Boolean(companySession && companySession.role === 'saha');
        var merged = mergeQueueOntoCompany(serverCompany, q, isSaha);
        var korunanSekme = ui.sekme;
        var korunanKasa = data.aktifKasaId;
        applyLoadedCompany(merged.mergedCompany, { skipCache: true });
        ui.sekme = korunanSekme;
        if (korunanKasa && erisilebilirKasalar().some(function (x) { return x.id === korunanKasa; })) {
          data.aktifKasaId = korunanKasa;
        }
        render();
        renderOfflineBanner();
        if (typeof navigator === 'undefined' || navigator.onLine !== false) {
          flushOfflineQueue(true);
        }
      } else {
        offlineLastErr = '';
        offlineNeedsLogin = false;
        cacheCurrentSnapshot(false);
        renderOfflineBanner();
      }
    });
  }

  function tryRestoreOfflineSnapshot(mode, expectedCompanyId, seq) {
    var meta = readOfflineMeta();
    var targetCid = expectedCompanyId || (meta && meta.companyId) || null;
    if (!targetCid) return Promise.resolve(false);
    return ErtuOffline.getSnapshot(targetCid).then(function (snap) {
      if (!snap || !snap.company) return false;
      if (seq !== undefined && seq !== sessionBootSeq) return false;
      if (mode === 'company') {
        if (!snap.session) return false;
        companySession = snap.session;
        cloudCompanies = snap.companies || [];
      } else if (mode === 'google') {
        companySession = null;
        isProgramOwner = Boolean(snap.isProgramOwner);
        cloudCompanies = snap.companies || [];
      }
      offlineModeRestored = true;
      offlineNeedsLogin = false;
      applyLoadedCompany(snap.company, { skipCache: true });
      return loadOfflineQueueCount(activeCompanyId).then(function () {
        showAppScreen();
        render();
        renderOfflineBanner();
        toast('İnternet yok — son kayıtlı verilerle çevrimdışı açıldı.');
        return true;
      });
    }).catch(function () { return false; });
  }

  var SAYFA_BOYUTU = 25;

  var ui = {
    sekme: 'islem',
    kat: 'tahsilat',
    opId: 'nakit-tahsilat',
    tarih: bugunIso(),
    banka: '',
    hedefBanka: '',
    kaynakKasa: 'ana',
    hedefKasa: 'kasa_19',
    aciklama: '',
    aciklamaNot: '',
    tutar: '',
    bakiyeDuzeltKesinti: '',
    fotolar: [],
    fotoYukleniyor: 0,
    hata: '',
    duzId: null,
    seciliKayitId: null,
    mobilOzetAcik: false,
    kasalarAcik: false,
    kasalarKullaniciTercih: null,
    sadeceIslenmeyen: false,
    islemLimit: SAYFA_BOYUTU,
    bilgiAcikGruplar: {},
    bilgiKasa: '',
    bilgiDonem: '',
    bilgiBas: '',
    bilgiBit: '',
    aramaDonem: 'tumu',
    aramaKelime: '',
    aramaBas: '',
    aramaBit: '',
    aramaTur: '',
    aramaKasa: 'hepsi',
    aramaKutu: 'hepsi',
    aramaOzetAcik: false,
    aramaLimit: SAYFA_BOYUTU,
    bakiyeKelime: '',
    bakiyeBas: '',
    bakiyeBit: '',
    bakiyeTur: '',
    bakiyeKasa: 'hepsi',
    bakiyeOzetAcik: false,
    bakiyeLimit: SAYFA_BOYUTU,
    bakiyeSadeceBazSonrasi: false,
    cariKelime: '',
    cariSadeceHareketli: false,
    cariLimit: 50
  };

  function dahaFazlaBarHtml(gosterilen, toplam, tip) {
    if (toplam <= gosterilen) return '';
    var kalan = toplam - gosterilen;
    var eklenecek = Math.min(SAYFA_BOYUTU, kalan);
    return '<div class="daha-fazla-bar">' +
      '<span class="daha-fazla-bilgi">İlk <strong>' + gosterilen + '</strong> / <strong>' + toplam + '</strong> işlem gösteriliyor (kalan: <strong>' + kalan + '</strong>).</span>' +
      '<div class="daha-fazla-butonlar">' +
        '<button type="button" class="aksiyon-btn koyu" data-daha-fazla="' + tip + ':25">Devamını Göster (+' + eklenecek + ')</button>' +
        (kalan > SAYFA_BOYUTU ? '<button type="button" class="aksiyon-btn" data-daha-fazla="' + tip + ':tumu">Tümünü Göster (' + kalan + ')</button>' : '') +
      '</div>' +
    '</div>';
  }

  function resetUiForCompany() {
    var alicilar = transferAlabilirKasalar();
    var hedefDef = alicilar[0] || null;
    var gonderenler = hedefDef ? transferGonderebilirKasalar(hedefDef.id) : [];
    var kaynakDef = gonderenler[0] || null;
    ui.sekme = 'islem';
    ui.duzId = null;
    ui.kasalarKullaniciTercih = null;
    ui.kasalarAcik = masaustuYoneticiKasaVarsayilan();
    ui.aciklama = '';
    ui.aciklamaNot = '';
    ui.tutar = '';
    ui.bakiyeDuzeltKesinti = '';
    ui.banka = '';
    ui.hedefBanka = '';
    ui.fotolar = [];
    ui.fotoYukleniyor = 0;
    ui.hata = '';
    ui.hedefKasa = hedefDef ? hedefDef.id : '';
    ui.kaynakKasa = kaynakDef ? kaynakDef.id : '';
    ui.aramaDonem = 'tumu';
    ui.aramaBas = '';
    ui.aramaBit = '';
    ui.aramaOzetAcik = false;
    ui.aramaKasa = 'hepsi';
    ui.bakiyeKasa = 'hepsi';
    ui.bilgiAcikGruplar = {};
    ui.bilgiKasa = '';
    ui.bilgiDonem = '';
    ui.bilgiBas = '';
    ui.bilgiBit = '';
    ui.islemLimit = SAYFA_BOYUTU;
    ui.aramaLimit = SAYFA_BOYUTU;
    ui.bakiyeLimit = SAYFA_BOYUTU;
    ui.bakiyeSadeceBazSonrasi = false;
    ui.cariKelime = '';
    ui.cariSadeceHareketli = false;
    ui.cariLimit = 50;
  }

  function uiStateStorageKey(cid) {
    return 'ertukasa_ui_view_' + String(cid);
  }

  function saveUiViewState() {
    if (!activeCompanyId) return;
    try {
      sessionStorage.setItem(uiStateStorageKey(activeCompanyId), JSON.stringify({
        sekme: ui.sekme,
        aramaDonem: ui.aramaDonem,
        kat: ui.kat,
        opId: ui.opId,
        aktifKasaId: data.aktifKasaId,
        aktifKulId: !companySession ? data.aktifKulId : null
      }));
    } catch (e) {}
  }

  function clearUiViewState(cid) {
    if (!cid) return;
    try { sessionStorage.removeItem(uiStateStorageKey(cid)); } catch (e) {}
  }

  function restoreUiViewState(cid) {
    if (!cid) return false;
    var raw = null;
    try { raw = sessionStorage.getItem(uiStateStorageKey(cid)); } catch (e) {}
    if (!raw) return false;
    var kasaRestored = false;
    try {
      var st = JSON.parse(raw);
      if (!st || typeof st !== 'object') return false;
      if (!companySession && st.aktifKulId && data.kullanicilar.some(function (u) { return u.id === st.aktifKulId; })) {
        data.aktifKulId = st.aktifKulId;
      }
      if (st.aktifKasaId && erisilebilirKasalar().some(function (r) { return r.id === st.aktifKasaId; })) {
        data.aktifKasaId = st.aktifKasaId;
        kasaRestored = true;
      }
      if (['bilgiler', 'islem', 'arama', 'bakiye', 'cari', 'ayarlar'].indexOf(st.sekme) !== -1) {
        ui.sekme = st.sekme;
      }
      if (['tumu', 'gun', 'hafta', 'ay', 'yil'].indexOf(st.aramaDonem) !== -1) {
        ui.aramaDonem = st.aramaDonem;
        if (ui.aramaDonem !== 'tumu') {
          var ar = donemTarihAraligi(ui.aramaDonem);
          ui.aramaBas = ar.bas;
          ui.aramaBit = ar.bit;
          ui.aramaOzetAcik = true;
        }
      }
      if (st.kat && CATEGORIES.some(function (c) { return c.key === st.kat; })) {
        ui.kat = st.kat;
      }
      if (st.opId && OPERATIONS.some(function (o) { return o.id === st.opId; })) {
        ui.opId = st.opId;
      }
    } catch (e) {}
    return kasaRestored;
  }

  function applyLoadedCompany(companyState, opts) {
    activeCompanyId = companyState.companyId;
    activeCompanyCode = companyState.firmaKod || '';
    companyLicense = companyState.lisans || null;
    companySupportAccess = companyState.destekErisim || { aktif: false, bitisTarihi: null, verilenKisi: null, destekModu: false };
    if (cloudUser && activeCompanyId && !(companySupportAccess && companySupportAccess.destekModu)) {
      try { localStorage.setItem('ertukasa_last_company_' + cloudUser.uid, String(activeCompanyId)); } catch (e) {}
    }
    data = normalizeData(companyState);
    if (!companySession && (aktifKul().rol !== 'yonetici' || !kulAyarlarYetkili())) {
      var yonKul = data.kullanicilar.find(function (u) { return isAnaYonetici(u); }) || data.kullanicilar.find(function (u) { return u.rol === 'yonetici'; });
      if (yonKul) data.aktifKulId = yonKul.id;
    }
    resetUiForCompany();
    var kasaRestored = restoreUiViewState(activeCompanyId);
    if (ui.kasalarKullaniciTercih === null) {
      ui.kasalarAcik = masaustuYoneticiKasaVarsayilan();
    }
    var oncelikId = kulIslemKasaId();
    if (oncelikId !== '__aktif__' && (!kasaRestored || kulIslemKasaKilitli())) {
      var oncelikKasa = erisilebilirKasalar().find(function (r) { return r.id === oncelikId; });
      if (oncelikKasa) {
        data.aktifKasaId = oncelikKasa.id;
      }
    } else if (!erisilebilirKasalar().some(function (r) { return r.id === data.aktifKasaId; })) {
      var ilkEr = erisilebilirKasalar()[0];
      if (ilkEr) data.aktifKasaId = ilkEr.id;
    }
    captureSyncSnapshots();
    if (!(opts && opts.skipCache) && offlinePendingCount === 0) {
      cacheCurrentSnapshot(false);
    }
  }

  function save(forceAll, opts) {
    cariCacheRev++;
    if (!activeCompanyId || !window.ErtuCloud || (!cloudUser && !companySession)) {
      return Promise.resolve(null);
    }
    var silentError = Boolean(opts && opts.silentError);
    var isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    var mustQueue = isOfflineNow || offlinePendingCount > 0 || offlineSyncing || offlineModeRestored;

    if (companySession && companySession.role === 'saha') {
      var tStrOnly = JSON.stringify(data.kayitlar || []);
      if (!forceAll && tStrOnly === lastSynced.transactions) return Promise.resolve(null);
      var prevTxOnly = lastSynced.transactions;
      lastSynced.transactions = tStrOnly;
      if (mustQueue) {
        var sahaDelta = computeTxDelta(prevTxOnly, data.kayitlar);
        var sahaP = queueOfflineChange(sahaDelta, !isOfflineNow && offlinePendingCount > 0);
        if (!isOfflineNow && !offlineSyncing) {
          sahaP.then(function () { flushOfflineQueue(true); });
        }
        return sahaP;
      }
      return window.ErtuCloud.syncState(activeCompanyId, { kayitlar: data.kayitlar }).then(function (res) {
        cacheCurrentSnapshot(false);
        return res;
      }).catch(function (err) {
        if (isNetworkError(err)) {
          var netDelta = computeTxDelta(prevTxOnly, data.kayitlar);
          return queueOfflineChange(netDelta, false);
        }
        if (lastSynced.transactions === tStrOnly) lastSynced.transactions = prevTxOnly;
        if (silentError) throw err;
        toast('Kaydetme hatası: ' + (err && err.message ? err.message : 'Bağlantı sorunu'));
        return null;
      });
    }

    var sObj = buildSettingsPayload();
    var sStr = JSON.stringify(sObj);
    var staffClone = (data.kullanicilar || []).map(function (u) {
      var copy = Object.assign({}, u);
      if (copy.ozelOps && typeof copy.ozelOps === 'object') copy.ozelOps = Object.assign({}, copy.ozelOps);
      return copy;
    });
    var hasPendingPins = staffClone.some(function (u) {
      var sp = typeof u.sifre === 'string' ? u.sifre.trim() : '';
      return Boolean(sp && sp !== '***');
    });
    var maskedStaff = staffClone.map(function (u) { return Object.assign({}, u, { sifre: '' }); });
    var uStr = JSON.stringify(maskedStaff);
    var kStr = JSON.stringify(data.kasalar || []);
    var tStr = JSON.stringify(data.kayitlar || []);

    var settingsChanged = forceAll || sStr !== lastSynced.settings;
    var staffChanged = forceAll || hasPendingPins || uStr !== lastSynced.staff;
    var regsChanged = forceAll || kStr !== lastSynced.registers;
    var txChanged = forceAll || tStr !== lastSynced.transactions;

    var payload = {};
    if (settingsChanged) Object.assign(payload, sObj);
    if (staffChanged) payload.kullanicilar = staffClone;
    if (regsChanged) payload.kasalar = data.kasalar;
    if (txChanged) payload.kayitlar = data.kayitlar;

    if (!Object.keys(payload).length) return Promise.resolve(null);
    if (hasPendingPins && Array.isArray(data.kullanicilar)) {
      data.kullanicilar.forEach(function (u) { u.sifre = ''; });
    }
    var prevSynced = {
      settings: lastSynced.settings,
      staff: lastSynced.staff,
      registers: lastSynced.registers,
      transactions: lastSynced.transactions
    };
    lastSynced.settings = sStr;
    lastSynced.staff = uStr;
    lastSynced.registers = kStr;
    lastSynced.transactions = tStr;

    function buildManagerDelta() {
      var d = txChanged ? computeTxDelta(prevSynced.transactions, data.kayitlar) : { txUpserts: {}, txDeletes: [] };
      if (settingsChanged) { d.hasSettings = true; d.settings = sObj; }
      if (regsChanged) { d.hasRegisters = true; d.registers = data.kasalar; }
      if (staffChanged) { d.hasStaff = true; d.staff = staffClone; }
      return d;
    }

    if (mustQueue) {
      var qP = queueOfflineChange(buildManagerDelta(), !isOfflineNow && offlinePendingCount > 0);
      if (!isOfflineNow && !offlineSyncing) {
        qP.then(function () { flushOfflineQueue(true); });
      }
      return qP;
    }

    return window.ErtuCloud.syncState(activeCompanyId, payload).then(function (res) {
      if (res && Array.isArray(res.companies)) {
        cloudCompanies = res.companies;
        renderCompanyOptions();
      }
      cacheCurrentSnapshot(false);
      return res;
    }).catch(function (err) {
      if (isNetworkError(err)) {
        return queueOfflineChange(buildManagerDelta(), false);
      }
      if (lastSynced.settings === sStr) lastSynced.settings = prevSynced.settings;
      if (lastSynced.staff === uStr) lastSynced.staff = prevSynced.staff;
      if (lastSynced.registers === kStr) lastSynced.registers = prevSynced.registers;
      if (lastSynced.transactions === tStr) lastSynced.transactions = prevSynced.transactions;
      if (silentError) throw err;
      toast('Kaydetme hatası: ' + (err && err.message ? err.message : 'Bağlantı sorunu'));
      return null;
    });
  }

  var toastT = null;
  function toast(msg) {
    var b = document.getElementById('toastBox');
    b.textContent = msg;
    b.style.display = 'block';
    clearTimeout(toastT);
    toastT = setTimeout(function () { b.style.display = 'none'; }, 2600);
  }

  function aktifKul() {
    return data.kullanicilar.find(function (u) { return u.id === data.aktifKulId; }) || data.kullanicilar[0];
  }
  function isYonetici() { return aktifKul().rol === 'yonetici'; }
  function isAnaYonetici(u) { u = u || aktifKul(); return Boolean(u && u.id === 'u_admin'); }
  function masaustuYoneticiKasaVarsayilan() {
    var desktop = typeof window !== 'undefined' && window.innerWidth > 768;
    return Boolean(desktop && isYonetici() && erisilebilirKasalar().length > 1);
  }
  function getKisiYetki(u) {
    u = u || aktifKul();
    if (!u || !data.yetkiAyar || !data.yetkiAyar.kisiYetki) return {};
    return data.yetkiAyar.kisiYetki[u.id] || {};
  }
  function setKisiYetki(u, patch) {
    if (!u) return;
    data.yetkiAyar = data.yetkiAyar || defaultYetkiAyar();
    data.yetkiAyar.kisiYetki = data.yetkiAyar.kisiYetki || {};
    data.yetkiAyar.kisiYetki[u.id] = Object.assign({}, data.yetkiAyar.kisiYetki[u.id] || {}, patch || {});
  }
  function kutuVarsayilan() {
    var ya = data.yetkiAyar || {};
    if (ya.kutuGorunurluk && typeof ya.kutuGorunurluk === 'object') {
      return { s: Boolean(ya.kutuGorunurluk.s), m: Boolean(ya.kutuGorunurluk.m), k: Boolean(ya.kutuGorunurluk.k) };
    }
    var n = Math.max(0, Math.min(3, Number(data.kutuSayisi) || 0));
    return { s: n >= 1, m: n >= 2, k: n >= 3 };
  }
  function kutuVarsayilanAdet() {
    var g = kutuVarsayilan();
    return (g.s ? 1 : 0) + (g.m ? 1 : 0) + (g.k ? 1 : 0);
  }
  function kutuGorunurluk(u) {
    u = u || aktifKul();
    if (u && !isAnaYonetici(u)) {
      var ky = getKisiYetki(u);
      if (ky.kutuYetki && typeof ky.kutuYetki === 'object') {
        return { s: Boolean(ky.kutuYetki.s), m: Boolean(ky.kutuYetki.m), k: Boolean(ky.kutuYetki.k) };
      }
    }
    return kutuVarsayilan();
  }
  function kutuToggleYetkili(col, u) {
    u = u || aktifKul();
    var g = kutuGorunurluk(u);
    if (!g[col]) return false;
    if (u && u.rol === 'yonetici') return true;
    var ky = getKisiYetki(u);
    return Boolean(ky.kutuYetki && ky.kutuYetki[col]);
  }
  function kutuAdet(u) {
    var g = kutuGorunurluk(u);
    return (g.s ? 1 : 0) + (g.m ? 1 : 0) + (g.k ? 1 : 0);
  }
  function kutuGorunurlukAyarla(next) {
    data.yetkiAyar = data.yetkiAyar || defaultYetkiAyar();
    var g = { s: Boolean(next && next.s), m: Boolean(next && next.m), k: Boolean(next && next.k) };
    data.yetkiAyar.kutuGorunurluk = g;
    var say = (g.s ? 1 : 0) + (g.m ? 1 : 0) + (g.k ? 1 : 0);
    data.kutuSayisi = say;
    data.kutuGoster = say > 0;
    if (say > 0) {
      data.sonKutuSayisi = say;
      data.yetkiAyar.sonKutuGorunurluk = { s: g.s, m: g.m, k: g.k };
    }
  }
  function kutuBaslik(g) {
    var adlar = [];
    if (g.s) adlar.push('Siyah');
    if (g.m) adlar.push('Mavi');
    if (g.k) adlar.push('Kırmızı');
    if (adlar.length === 1) return adlar[0];
    if (adlar.length > 1) return adlar.length + ' Kutu';
    return 'Kutu';
  }
  function kutuSecimHtml(attrName, g) {
    var items = [
      { key: 's', label: 'Siyah', on: g.s },
      { key: 'm', label: 'Mavi', on: g.m },
      { key: 'k', label: 'Kırmızı', on: g.k }
    ];
    return '<div class="kutu-secim-grup">' + items.map(function (it) {
      return '<label class="kutu-secim-chip' + (it.on ? ' aktif' : '') + '">' +
        '<input type="checkbox" ' + attrName + '="' + it.key + '"' + (it.on ? ' checked' : '') + '>' +
        '<span class="kutu-renk-nokta ' + it.key + '"></span>' +
        '<span>' + it.label + '</span>' +
      '</label>';
    }).join('') + '</div>';
  }
  function isOpEnabled(rol, opId) {
    var op = OPERATIONS.find(function (o) { return o.id === opId; });
    if (!op) return false;
    var ya = data.yetkiAyar || {};
    if (rol === 'yonetici') {
      var ym = ya.yoneticiOps || {};
      return Object.prototype.hasOwnProperty.call(ym, opId) ? !!ym[opId] : true;
    }
    if (op.managerOnly) return false;
    var sm = ya.sahaOps || {};
    return Object.prototype.hasOwnProperty.call(sm, opId) ? !!sm[opId] : !!op.saha;
  }
  function isKulOpEnabled(u, opId) {
    var op = OPERATIONS.find(function (o) { return o.id === opId; });
    if (!op) return false;
    if (!u || isAnaYonetici(u)) return isOpEnabled('yonetici', opId);
    if (u.ozelOps && Object.prototype.hasOwnProperty.call(u.ozelOps, opId)) {
      return !!u.ozelOps[opId];
    }
    if (u.rol === 'yonetici') return isOpEnabled('yonetici', opId);
    if (op.managerOnly) return false;
    return isOpEnabled('saha', opId);
  }
  function anaKasaIdMi(kasaId) {
    var r = data.kasalar.find(function (x) { return x.id === kasaId; });
    return Boolean(r && (r.tur === 'ana' || r.id === 'ana'));
  }
  function anaKasaYetkili(u) {
    u = u || aktifKul();
    if (!u) return false;
    if (isAnaYonetici(u)) return true;
    if (kulTumKasalarYetkili(u)) return true;
    var ana = anaKasa();
    if (!ana) return false;
    var sabit = kulIslemKasaId(u);
    if (sabit && sabit !== '__aktif__' && sabit === ana.id) return true;
    return Array.isArray(ana.yetkiliIds) && ana.yetkiliIds.indexOf(u.id) !== -1;
  }
  function kulTransferGondermeYetkili(u) {
    u = u || aktifKul();
    if (!u) return false;
    if (isAnaYonetici(u)) return true;
    var ky = getKisiYetki(u);
    if (typeof ky.transferGondermeYetki === 'boolean') return ky.transferGondermeYetki;
    return false;
  }
  function transferCiftiGecerliMi(kaynakId, hedefId, u) {
    u = u || aktifKul();
    if (!u || !kaynakId || !hedefId || kaynakId === hedefId) return false;
    var src = data.kasalar.find(function (x) { return x.aktif && x.id === kaynakId; });
    var dst = data.kasalar.find(function (x) { return x.aktif && x.id === hedefId; });
    if (!src || !dst) return false;
    if (!anaKasaYetkili(u) && (anaKasaIdMi(kaynakId) || anaKasaIdMi(hedefId))) return false;
    var erisIds = erisilebilirKasalarFor(u).map(function (x) { return x.id; });
    if (erisIds.indexOf(hedefId) !== -1) return true;
    if (kulTransferGondermeYetkili(u) && erisIds.indexOf(kaynakId) !== -1) return true;
    return false;
  }
  function transferAlabilirKasalar(u) {
    u = u || aktifKul();
    var eris = erisilebilirKasalarFor(u);
    var anaOk = anaKasaYetkili(u);
    if (!kulTransferGondermeYetkili(u)) {
      return anaOk ? eris : eris.filter(function (x) { return x.tur !== 'ana' && x.id !== 'ana'; });
    }
    if (!eris.length) return [];
    return data.kasalar.filter(function (x) {
      if (!x.aktif) return false;
      if (!anaOk && (x.tur === 'ana' || x.id === 'ana')) return false;
      return eris.some(function (e) {
        if (e.id === x.id) return true;
        if (!anaOk && (e.tur === 'ana' || e.id === 'ana')) return false;
        return true;
      });
    });
  }
  function transferGonderebilirKasalar(aliciId, u) {
    u = u || aktifKul();
    if (!aliciId) return [];
    return data.kasalar.filter(function (x) {
      return transferCiftiGecerliMi(x.id, aliciId, u);
    });
  }
  function transferTumGonderebilirKasalar(u) {
    u = u || aktifKul();
    if (!kulTransferGondermeYetkili(u)) return [];
    var aktifler = data.kasalar.filter(function (x) { return x.aktif; });
    return aktifler.filter(function (src) {
      return aktifler.some(function (dst) { return transferCiftiGecerliMi(src.id, dst.id, u); });
    });
  }
  function transferMumkunMu(u) {
    var alicilar = transferAlabilirKasalar(u);
    return alicilar.some(function (a) { return transferGonderebilirKasalar(a.id, u).length >= 1; });
  }
  function getAvailOps() {
    var kul = aktifKul();
    var duzRec = ui.duzId ? bulKayit(ui.duzId) : null;
    var trfOk = transferMumkunMu(kul);
    return OPERATIONS.filter(function (o) {
      if (o.id === 'kasa-transferi' && !trfOk) return false;
      if (duzRec && (duzRec.ad === o.name || (o.id === 'banka-bakiye-duzelt' && duzRec.ad && duzRec.ad.indexOf('Banka Bakiye Düzelt') === 0))) return true;
      if (duzRec && transferMi(duzRec) && o.id === 'kasa-transferi' && trfOk) return true;
      return isKulOpEnabled(kul, o.id);
    });
  }
  function kulAramaYetkili(u) {
    u = u || aktifKul();
    if (!u) return false;
    if (isAnaYonetici(u)) return true;
    if (typeof u.aramaYetki === 'boolean') return u.aramaYetki;
    var ya = data.yetkiAyar || {};
    return u.rol === 'yonetici' ? ya.yoneticiArama !== false : false;
  }
  function kulBakiyeYetkili(u) {
    u = u || aktifKul();
    if (!u) return false;
    if (isAnaYonetici(u)) return true;
    if (typeof u.bakiyeYetki === 'boolean') return u.bakiyeYetki;
    var ya = data.yetkiAyar || {};
    return u.rol === 'yonetici' ? ya.yoneticiBakiye !== false : false;
  }
  function kulCariYetkili(u) {
    u = u || aktifKul();
    if (!u) return false;
    if (isAnaYonetici(u)) return true;
    var ky = getKisiYetki(u);
    if (typeof ky.cariYetki === 'boolean') return ky.cariYetki;
    return u.rol === 'yonetici';
  }
  function kulAyarlarYetkili(u) {
    u = u || aktifKul();
    if (!u) return false;
    if (isAnaYonetici(u)) return true;
    var ky = getKisiYetki(u);
    if (typeof ky.ayarlarYetki === 'boolean') return ky.ayarlarYetki;
    return u.rol === 'yonetici';
  }
  function kulTumKasalarYetkili(u) {
    u = u || aktifKul();
    if (!u) return false;
    if (isAnaYonetici(u)) return true;
    var ky = getKisiYetki(u);
    if (typeof ky.tumKasalarYetki === 'boolean') return ky.tumKasalarYetki;
    return u.rol === 'yonetici';
  }
  function kulIslemKasaId(u) {
    u = u || aktifKul();
    if (!u) return '__aktif__';
    if (isAnaYonetici(u)) return '__aktif__';
    var ky = getKisiYetki(u);
    if (ky.islemKasaId) return ky.islemKasaId;
    return u.rol === 'yonetici' ? anaKasa().id : '__aktif__';
  }
  function anaKasa() {
    return data.kasalar.find(function (x) { return x.tur === 'ana'; }) || data.kasalar[0];
  }
  function erisilebilirKasalarFor(k) {
    k = k || aktifKul();
    if (!k) return [];
    var tum = kulTumKasalarYetkili(k);
    var sabitId = kulIslemKasaId(k);
    return data.kasalar.filter(function (x) {
      if (!x.aktif) return false;
      if (tum) return true;
      if (sabitId && sabitId !== '__aktif__' && x.id === sabitId) return true;
      return Array.isArray(x.yetkiliIds) && x.yetkiliIds.indexOf(k.id) !== -1;
    });
  }
  function erisilebilirKasalar() {
    return erisilebilirKasalarFor(aktifKul());
  }
  function yetkiliKasaIdleri() {
    return erisilebilirKasalar().map(function (x) { return x.id; });
  }
  function aktifKasa() {
    var list = erisilebilirKasalar();
    if (!list.length) return { id: '__none__', ad: 'Yetkili Kasa Yok', tur: 'saha', aktif: false, yetkiliIds: [] };
    return list.find(function (x) { return x.id === data.aktifKasaId; }) || list[0];
  }
  function kulIslemKasaKilitli(u) {
    u = u || aktifKul();
    if (!u || isAnaYonetici(u)) return false;
    var ky = getKisiYetki(u);
    return Boolean(ky.islemKasaKilit);
  }
  function islemHedefKasa(u) {
    u = u || aktifKul();
    var kid = kulIslemKasaId(u);
    if (kulIslemKasaKilitli(u) && kid && kid !== '__aktif__') {
      var sec = data.kasalar.find(function (x) { return x.aktif && x.id === kid; });
      if (sec) return sec;
    }
    return aktifKasa();
  }
  var cariCacheRev = 1;
  var _cariCacheKey = '';
  var _cariHareketMap = null;
  var _cariByKeyMap = null;
  var _cariByKeyRev = '';

  function normCariKey(ad) {
    return String(ad || '').trim().toLocaleLowerCase('tr');
  }
  function cariListesi() {
    return (data.yetkiAyar && Array.isArray(data.yetkiAyar.cariListesi)) ? data.yetkiAyar.cariListesi : [];
  }
  function cariIndexMap() {
    var list = cariListesi();
    var key = cariCacheRev + ':' + list.length + ':' + (data.yetkiAyar && data.yetkiAyar.cariBazTs || 0);
    if (_cariByKeyMap && _cariByKeyRev === key) return _cariByKeyMap;
    var map = Object.create(null);
    for (var i = 0; i < list.length; i++) {
      var k = normCariKey(list[i].ad);
      if (k && !map[k]) map[k] = list[i];
    }
    _cariByKeyMap = map;
    _cariByKeyRev = key;
    return map;
  }
  function cariBul(ad) {
    var key = normCariKey(ad);
    if (!key) return null;
    return cariIndexMap()[key] || null;
  }
  function cariKismiAra(q, limit) {
    var key = normCariKey(q);
    if (key.length < 3) return [];
    var out = [], list = cariListesi();
    for (var i = 0; i < list.length; i++) {
      if (String(list[i].ad || '').toLocaleLowerCase('tr').indexOf(key) !== -1) {
        out.push(list[i]);
        if (out.length >= (limit || 4)) break;
      }
    }
    return out;
  }
  function cariEtkiIsareti(k) {
    if (!k || k.ad === 'Kasa Kapanış') return 0;
    if (k.tur === 'transfer' || k.tur === 'kredi' || k.tur === 'gider') return 0;
    var s = tersIsaret(k);
    if (s === '+') return 1;
    if (s === '-') return -1;
    return 0;
  }
  function cariHareketSonrasiMi(k, bazTarih, bazTs) {
    if (!bazTarih && !bazTs) return false;
    var kt = String(k.tarih || '');
    if (bazTarih) {
      if (kt < bazTarih) return false;
      if (kt > bazTarih) return true;
      return Number(k.id) > (Number(bazTs) || 0);
    }
    return Number(k.id) > Number(bazTs);
  }
  function birGunOnceIso(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return bugunIso();
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) - 1));
    return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  }
  function cariDevirKaydiMi(k) {
    if (!k || k.tur !== 'bakiye') return false;
    var not = aciklamaAyir(k.aciklama).not || '';
    return not === 'Cari Devir' || not.indexOf('Cari Devir (') === 0;
  }
  function cariDevirYazToplu(entries, mod) {
    // mod: 'ekle' (excel/giris tutarini devir satiri olarak yazar) | 'esitle' (toplam = hedef tutar olacak farki devir satiri olarak yazar)
    if (!entries || !entries.length) return { eklenen: 0, silinen: 0 };
    var targetKeys = Object.create(null);
    for (var i = 0; i < entries.length; i++) {
      var kAd = normCariKey(entries[i].ad);
      if (kAd) targetKeys[kAd] = true;
    }

    var digerToplam = Object.create(null);
    var enErkenTarih = Object.create(null);
    var yeniMevcut = [];
    var silinen = 0;
    var txList = data.kayitlar || [];
    var maxExistingId = 0;

    for (var t = 0; t < txList.length; t++) {
      var rec = txList[t];
      var rid = Number(rec.id) || 0;
      if (rid > maxExistingId) maxExistingId = rid;
      var ck = normCariKey(aciklamaAyir(rec.aciklama).ad);
      if (ck && targetKeys[ck] && cariDevirKaydiMi(rec)) {
        silinen++;
        continue;
      }
      yeniMevcut.push(rec);
      if (ck && targetKeys[ck]) {
        var sign = cariEtkiIsareti(rec);
        if (sign) {
          digerToplam[ck] = (digerToplam[ck] || 0) + (Number(rec.tutar) || 0) * sign;
          var rTar = String(rec.tarih || '');
          if (rTar && (!enErkenTarih[ck] || rTar < enErkenTarih[ck])) {
            enErkenTarih[ck] = rTar;
          }
        }
      }
    }

    var kul = aktifKul();
    var kId = anaKasa().id;
    var baseId = Math.max(Date.now(), maxExistingId + 1);
    var bugun = bugunIso();
    var eklenecek = [];

    for (var j = 0; j < entries.length; j++) {
      var ent = entries[j];
      var ad = String(ent.ad || '').trim();
      var key = normCariKey(ad);
      if (!ad || !key) continue;
      var hedef = Number(ent.tutar) || 0;
      var devirTutar = mod === 'esitle'
        ? Number((hedef - (digerToplam[key] || 0)).toFixed(2))
        : Number(hedef.toFixed(2));
      if (Math.abs(devirTutar) < 0.005) continue;
      var tarih = enErkenTarih[key] ? birGunOnceIso(enErkenTarih[key]) : bugun;
      var notClean = String(ent.not || '').trim();
      var aciklama = ad + ' · Cari Devir' + (notClean ? ' (' + notClean + ')' : '');
      eklenecek.push({
        id: baseId + eklenecek.length,
        kasaId: kId,
        tarih: tarih,
        tur: 'bakiye',
        ad: devirTutar > 0 ? 'Borç Ekle' : 'Alacak Ekle',
        aciklama: aciklama,
        tutar: Number(Math.abs(devirTutar).toFixed(2)),
        fotolar: [],
        kutular: { s: false, m: false, k: false },
        olusturanId: kul.id,
        olusturanAd: kul.ad
      });
    }

    data.kayitlar = eklenecek.length ? eklenecek.concat(yeniMevcut) : yeniMevcut;
    cariCacheRev++;
    return { eklenen: eklenecek.length, silinen: silinen };
  }
  function cariGlobalBaz() {
    var ya = data.yetkiAyar || {};
    return {
      ts: (typeof ya.cariBazTs === 'number' && ya.cariBazTs > 0) ? ya.cariBazTs : null,
      tarih: ya.cariBazTarih || null
    };
  }
  function cariHareketHaritasi() {
    var txList = data.kayitlar || [];
    var cacheKey = cariCacheRev + ':' + txList.length;
    if (_cariHareketMap && _cariCacheKey === cacheKey) return _cariHareketMap;
    var map = Object.create(null);
    for (var i = 0; i < txList.length; i++) {
      var k = txList[i];
      var sign = cariEtkiIsareti(k);
      if (!sign) continue;
      var cAd = aciklamaAyir(k.aciklama).ad;
      var ck = normCariKey(cAd);
      if (!ck) continue;
      var amt = (Number(k.tutar) || 0) * sign;
      var isDevir = cariDevirKaydiMi(k);
      var entry = map[ck];
      if (!entry) {
        map[ck] = {
          toplam: amt,
          devir: isDevir ? amt : 0,
          islem: isDevir ? 0 : amt,
          adet: 1,
          islemAdet: isDevir ? 0 : 1,
          sonTarih: k.tarih || '',
          sonIslem: k.ad || ''
        };
      } else {
        entry.toplam += amt;
        if (isDevir) {
          entry.devir += amt;
        } else {
          entry.islem += amt;
          entry.islemAdet += 1;
        }
        entry.adet += 1;
        if ((k.tarih || '') >= entry.sonTarih) {
          entry.sonTarih = k.tarih || '';
          entry.sonIslem = k.ad || '';
        }
      }
    }
    _cariHareketMap = map;
    _cariCacheKey = cacheKey;
    return map;
  }
  function cariCanliBilgi(c) {
    if (!c) return null;
    var legacyBakiye = Number(c.bakiye) || 0;
    var h = cariHareketHaritasi()[normCariKey(c.ad)];
    var devirDefter = h ? h.devir : 0;
    var islem = h ? h.islem : 0;
    var adet = h ? h.adet : 0;
    var islemAdet = h ? h.islemAdet : 0;
    var devirToplam = Number((devirDefter + legacyBakiye).toFixed(2));
    islem = Number(islem.toFixed(2));
    var guncel = Number((devirToplam + islem).toFixed(2));
    return {
      ad: c.ad,
      not: c.not || '',
      legacyBakiye: legacyBakiye,
      listeBakiye: devirToplam,
      hareket: islem,
      hareketAdet: islemAdet,
      toplamAdet: adet,
      guncelBakiye: guncel,
      sonTarih: h ? h.sonTarih : '',
      sonIslem: h ? h.sonIslem : ''
    };
  }
  function cariBakiyeBilgi(bakiye) {
    var n = Number(bakiye) || 0;
    if (n > 0.005) return { metin: paraFormat(n) + ' Borç', cls: 'borc' };
    if (n < -0.005) return { metin: paraFormat(Math.abs(n)) + ' Alacak', cls: 'alacak' };
    return { metin: '0,00', cls: '' };
  }
  function cariDeltaMetin(delta) {
    var d = Number(delta) || 0;
    if (Math.abs(d) < 0.005) return '0,00';
    return (d > 0 ? '+' : '-') + paraFormat(Math.abs(d));
  }
  function kasaAd(id) {
    var k = data.kasalar.find(function (x) { return x.id === id; });
    if (k) return k.ad;
    var sil = data.yetkiAyar && data.yetkiAyar.silinenKasalar;
    return (sil && sil[id]) ? sil[id] : 'Silinmiş Kasa';
  }
  function transferMi(k) {
    return k.ad === 'Kasa Transferi (Giden)' || k.ad === 'Kasa Transferi (Gelen)';
  }
  function devirKaydiMi(k) {
    return transferMi(k) && Boolean(k.devirId || (k.aciklama || '').indexOf('Kasa devri:') === 0 || (k.aciklama || '').indexOf('Saha teslimi:') === 0);
  }
  function kayitAktifDevirdeMi(k) {
    if (k.devirId) {
      return data.kayitlar.some(function (t) { return transferMi(t) && t.devirId === k.devirId; });
    }
    return data.kayitlar.some(function (t) {
      return t.kasaId === k.kasaId && t.ad === 'Kasa Transferi (Giden)' && devirKaydiMi(t) && Number(t.id) >= Number(k.id);
    });
  }
  function nakitEtkisi(k) {
    if (k.tur === 'bakiye') return 0;
    var t = Number(k.tutar) || 0;
    if (k.ad === 'Nakit Tahsilat' || k.ad === 'Bankadan Çekilen' || k.ad === 'Kart Nakit Çekim' || k.ad === 'Kasa Transferi (Gelen)' || k.ad === 'Kasa Fazlası') return t;
    if (k.ad === 'Nakit Ödeme' || k.ad === 'Nakit Gider' || k.ad === 'Bankaya Yatan' || k.ad === 'Kart Nakit Yatırma' || k.ad === 'Kasa Transferi (Giden)' || k.ad === 'Kasa Eksiği') return -t;
    return 0;
  }
  function kasaNakitBakiye(kasa) {
    return data.kayitlar.reduce(function (s, k) {
      if (k.kasaId !== kasa.id || k.teslimEdildi) return s;
      return s + nakitEtkisi(k);
    }, 0);
  }
  function krediKartiBorcEtkisi(k) {
    var t = Number(k.tutar) || 0;
    if (
      k.ad === 'Kart Nakit Çekim' ||
      k.ad === 'Kart Kredi Kullanım' ||
      k.ad === 'Visa Ödeme' ||
      k.ad === 'Visa Gider'
    ) {
      return t;
    }
    if (
      k.ad === 'Kart Nakit Yatırma' ||
      k.ad === 'Kart Hesaptan Ödeme' ||
      k.ad === 'Visa Kart Ödemesi'
    ) {
      return -t;
    }
    return 0;
  }
  function bankaHesaplananBakiye(bankaAdi, haricId) {
    if (!bankaAdi) return 0;
    return data.kayitlar.reduce(function (sum, k) {
      if (haricId && k.id === haricId) return sum;
      var t = Number(k.tutar) || 0;
      if (k.ad === 'Banka Transfer') {
        if (k.banka === bankaAdi) sum -= t;
        if (k.hedefBanka === bankaAdi) sum += t;
        return sum;
      }
      if (k.banka !== bankaAdi) return sum;
      if (k.ad === 'Bankaya Gelen' || k.ad === 'Bankaya Yatan' || k.ad === 'POS Tahsilatı' || k.ad === 'Çek Senet Tahsilatı' || k.ad === 'Kart Kredi Kullanım' || k.ad === 'Banka Bakiye Düzelt (+)') {
        return sum + t;
      }
      if (k.ad === 'Havale Ödeme' || k.ad === 'Banka Gider' || k.ad === 'Banka Kesintiler' || k.ad === 'Bankadan Çekilen' || k.ad === 'Visa Kart Ödemesi' || k.ad === 'Kart Hesaptan Ödeme' || k.ad === 'Çek Senet Ödemesi' || k.ad === 'Banka Bakiye Düzelt (-)') {
        return sum - t;
      }
      return sum;
    }, 0);
  }
  function isBilgiMobil() {
    return typeof window !== 'undefined' && window.innerWidth <= 720;
  }
  function donemTarihAraligi(donem) {
    if (!donem || donem === 'tumu') return { bas: '', bit: '' };
    var today = bugunIso();
    if (donem === 'gun') return { bas: today, bit: today };
    var y = today.slice(0, 4), m = today.slice(5, 7);
    if (donem === 'ay') {
      return { bas: y + '-' + m + '-01', bit: today };
    }
    if (donem === 'yil') return { bas: y + '-01-01', bit: today };
    var d = new Date(today + 'T12:00:00');
    var diffMon = (d.getDay() + 6) % 7;
    var mon = new Date(d); mon.setDate(d.getDate() - diffMon);
    var fmt = function (x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    return { bas: fmt(mon), bit: today };
  }
  function donemIcindeMi(tarihIso, donem) {
    if (!tarihIso) return false;
    if (donem === 'tumu') return true;
    var ar = donemTarihAraligi(donem);
    return (!ar.bas || tarihIso >= ar.bas) && (!ar.bit || tarihIso <= ar.bit);
  }
  function kasaDonemOzet(kasa, donem) {
    var nakit = 0, odeme = 0, gider = 0, visa = 0, cek = 0, senet = 0;
    var nakitList = [], odemeList = [], giderList = [], visaList = [], cekList = [], senetList = [];
    data.kayitlar.forEach(function (k) {
      if (k.kasaId !== kasa.id || k.teslimEdildi || !donemIcindeMi(k.tarih, donem)) return;
      var t = Number(k.tutar) || 0;
      if (k.ad === 'Nakit Tahsilat') { nakit += t; nakitList.push(k); }
      if (k.tur === 'odeme') { odeme += t; odemeList.push(k); }
      if (k.tur === 'gider') { gider += t; giderList.push(k); }
      if (k.ad === 'Visa Tahsilat') { visa += t; visaList.push(k); }
      if (k.ad === 'Çek Tahsilat') { cek += t; cekList.push(k); }
      if (k.ad === 'Senet Tahsilat') { senet += t; senetList.push(k); }
    });
    return { nakit: nakit, odeme: odeme, gider: gider, visa: visa, cek: cek, senet: senet, nakitList: nakitList, odemeList: odemeList, giderList: giderList, visaList: visaList, cekList: cekList, senetList: senetList };
  }

  function normalIsaret(k) {
    if (k.ad === 'Kasa Kapanış') return '•';
    if (k.tur === 'gelir') return '+';
    if (k.tur === 'gider' || k.tur === 'odeme') return '-';
    if (k.tur === 'transfer' || k.tur === 'kredi') return '⇄';
    return ['Satın Alma', 'Devir', 'Alacak Ekle'].indexOf(k.ad) !== -1 ? '+' : '-';
  }
  function tersIsaret(k) {
    var s = normalIsaret(k);
    return s === '+' ? '-' : (s === '-' ? '+' : '⇄');
  }
  function kayitYetkili(k) {
    var erisIds = yetkiliKasaIdleri();
    if (k.teslimEdildi && !isYonetici()) return false;
    if (isYonetici()) return kulTumKasalarYetkili() || erisIds.indexOf(k.kasaId) !== -1;
    return Boolean(erisIds.indexOf(k.kasaId) !== -1 && k.olusturanId === aktifKul().id && (!transferMi(k) || isKulOpEnabled(aktifKul(), 'kasa-transferi')));
  }

  function aciklamaAyir(raw) {
    var s = String(raw || '').trim();
    if (!s || s === '-') return { ad: '', not: '' };
    var idx = s.indexOf(' · ');
    if (idx === -1) return { ad: s, not: '' };
    return { ad: s.slice(0, idx).trim(), not: s.slice(idx + 3).trim() };
  }
  function aciklamaBirlestir(ad, not) {
    var a = String(ad || '').trim();
    var n = String(not || '').trim();
    if (a && n) return a + ' · ' + n;
    return a || n || '';
  }

  function oneriler(metaDahil) {
    var freq = {}, labelMap = {}, tumK = kulTumKasalarYetkili(), erisIds = yetkiliKasaIdleri();
    var ekle = function (s, weight) {
      var t = String(s || '').trim();
      if (!t || t === '-') return;
      var norm = t.toLocaleLowerCase('tr');
      if (!labelMap[norm]) labelMap[norm] = t;
      freq[norm] = (freq[norm] || 0) + (weight || 1);
    };
    data.kayitlar.forEach(function (k) {
      if (!tumK && erisIds.indexOf(k.kasaId) === -1) return;
      var temizAd = aciklamaAyir(k.aciklama).ad;
      ekle(metaDahil ? k.aciklama : temizAd, 2);
      if (metaDahil) {
        if (temizAd && temizAd !== k.aciklama) ekle(temizAd, 1);
        if (k.banka) ekle(k.banka, 1);
        if (k.olusturanAd) ekle(k.olusturanAd, 1);
      }
    });
    cariListesi().forEach(function (c) {
      ekle(c.ad, 3);
    });
    return Object.keys(freq)
      .sort(function (a, b) { return freq[b] - freq[a] || labelMap[a].localeCompare(labelMap[b], 'tr'); })
      .map(function (k) { return labelMap[k]; });
  }

  function cariOneriItemHtml(s) {
    var c = cariBul(s);
    if (!c) return '<span>' + esc(s) + '</span>';
    var cb = cariCanliBilgi(c);
    var bi = cariBakiyeBilgi(cb.guncelBakiye);
    return '<span style="overflow:hidden; text-overflow:ellipsis;">' + esc(s) + '</span><span class="ac-bakiye-pill ' + bi.cls + '">' + esc(bi.metin) + '</span>';
  }

  function baglaAutocomplete(inpId, ulId, list, onChange, onEnter, opts) {
    var inp = document.getElementById(inpId);
    var ul = document.getElementById(ulId);
    if (!inp || !ul) return;
    var idx = -1, eslesen = [], lastPickTs = 0, lastTouchTs = 0;
    var blurTimer = null, touchActive = false, touchMoved = false;
    var touchStartX = 0, touchStartY = 0, tapLi = null, openedAt = 0;

    function gizle() {
      ul.style.display = 'none';
      idx = -1;
    }
    function ciz() {
      var q = inp.value.trim().toLocaleLowerCase('tr');
      if (q.length < 3) { gizle(); eslesen = []; return; }
      eslesen = list.filter(function (s) {
        var l = s.toLocaleLowerCase('tr');
        return l.indexOf(q) !== -1 && l !== q;
      }).slice(0, 10);
      if (!eslesen.length) { gizle(); return; }
      var headerHtml = '<li class="ac-baslik" role="presentation"><span>Kayıtlı İsimler</span><button type="button" class="ac-kapat-btn">Kapat</button></li>';
      ul.innerHTML = headerHtml + eslesen.map(function (s, i) {
        var inner = (opts && opts.renderItem) ? opts.renderItem(s) : esc(s);
        return '<li class="ac-item' + (i === idx ? ' aktif' : '') + '" data-i="' + i + '">' + inner + '</li>';
      }).join('');
      if (ul.style.display !== 'block') openedAt = Date.now();
      ul.style.display = 'block';
    }
    function sec(val) {
      lastPickTs = Date.now();
      inp.value = val;
      gizle();
      onChange(val, true);
    }
    function iptalBlurTimer() {
      if (blurTimer) { clearTimeout(blurTimer); blurTimer = null; }
    }
    function planlaBlurGizle() {
      iptalBlurTimer();
      blurTimer = setTimeout(function () {
        if (!touchActive && document.activeElement !== inp) gizle();
      }, 220);
    }
    inp.addEventListener('focus', function () {
      iptalBlurTimer();
      ciz();
    });
    inp.addEventListener('blur', planlaBlurGizle);
    inp.addEventListener('input', function () { idx = -1; onChange(inp.value, false); ciz(); });
    inp.addEventListener('keydown', function (ev) {
      if (ul.style.display === 'block' && eslesen.length) {
        if (ev.key === 'ArrowDown') { ev.preventDefault(); idx = (idx + 1) % eslesen.length; ciz(); return; }
        if (ev.key === 'ArrowUp') { ev.preventDefault(); idx = idx <= 0 ? eslesen.length - 1 : idx - 1; ciz(); return; }
        if (ev.key === 'Enter' && idx >= 0) { ev.preventDefault(); sec(eslesen[idx]); return; }
        if (ev.key === 'Escape') { gizle(); return; }
      }
      if (ev.key === 'Enter' && onEnter) { ev.preventDefault(); onEnter(); }
    });

    ul.addEventListener('touchstart', function (ev) {
      if (!ev.touches || ev.touches.length !== 1) return;
      iptalBlurTimer();
      touchActive = true;
      touchMoved = false;
      lastTouchTs = Date.now();
      touchStartX = ev.touches[0].clientX;
      touchStartY = ev.touches[0].clientY;
      tapLi = ev.target.closest('li[data-i]');
    }, { passive: true });
    ul.addEventListener('touchmove', function (ev) {
      if (!touchActive || !ev.touches || !ev.touches.length) return;
      var dx = Math.abs(ev.touches[0].clientX - touchStartX);
      var dy = Math.abs(ev.touches[0].clientY - touchStartY);
      if (dx > 8 || dy > 8) {
        touchMoved = true;
        tapLi = null;
      }
    }, { passive: true });
    ul.addEventListener('touchcancel', function () {
      touchActive = false;
      touchMoved = false;
      tapLi = null;
    });
    ul.addEventListener('touchend', function (ev) {
      lastTouchTs = Date.now();
      var wasMoved = touchMoved;
      var startedLi = tapLi;
      touchActive = false;
      touchMoved = false;
      tapLi = null;
      if (wasMoved) return;
      if (ev.target.closest('.ac-kapat-btn')) {
        if (ev.cancelable) ev.preventDefault();
        gizle();
        return;
      }
      var endLi = ev.target.closest('li[data-i]');
      if (!endLi || endLi !== startedLi) return;
      if (Date.now() - openedAt < 180) return;
      if (ev.cancelable) ev.preventDefault();
      var val = eslesen[Number(endLi.getAttribute('data-i'))];
      if (val !== undefined) sec(val);
    });
    ul.addEventListener('mousedown', function (ev) {
      if (ev.button !== 0) return;
      if (ev.target.closest('li[data-i]') || ev.target.closest('.ac-kapat-btn')) {
        ev.preventDefault();
      }
    });
    ul.addEventListener('click', function (ev) {
      if (Date.now() - lastTouchTs < 600) return;
      if (Date.now() - lastPickTs < 400) return;
      if (ev.target.closest('.ac-kapat-btn')) {
        ev.preventDefault();
        gizle();
        return;
      }
      var li = ev.target.closest('li[data-i]');
      if (!li) return;
      var val = eslesen[Number(li.getAttribute('data-i'))];
      if (val !== undefined) sec(val);
    });
  }

  function tabloHtml(kayitlar, opts) {
    opts = opts || {};
    var ters = !!opts.ters;
    var kasaRozet = !!opts.kasaRozet;
    var bos = opts.bos || 'Gösterilecek kayıt yok.';
    var kGor = kutuGorunurluk();
    var kAdet = (kGor.s ? 1 : 0) + (kGor.m ? 1 : 0) + (kGor.k ? 1 : 0);
    var kutuAcik = kAdet > 0;
    var yon = isYonetici();

    if (!kayitlar.length) {
      return '<div style="text-align:center; color:#888; padding:26px; background:#faf7f2; border:1px solid #d6cbb9; border-radius:8px;">' + esc(bos) + '</div>';
    }

    function meta(k) {
      var s = ters ? tersIsaret(k) : normalIsaret(k);
      var et = 'etiket-gelir', tu = 'tutar-gelir';
      if (k.ad === 'Kasa Kapanış') { et = 'etiket-kapanis-not'; tu = 'tutar-kapanis-not'; }
      else if (k.tur === 'bakiye' && !ters) { et = 'etiket-bakiye'; tu = 'tutar-bakiye'; }
      else if (k.tur === 'kredi') { et = 'etiket-kredi'; tu = 'tutar-kredi'; }
      else if (k.tur === 'odeme' && !ters) { et = 'etiket-odeme'; tu = 'tutar-odeme'; }
      else if (s === '-') { et = 'etiket-gider'; tu = 'tutar-gider'; }
      else if (s === '⇄') { et = 'etiket-transfer'; tu = 'tutar-transfer'; }

      var bankaHtml = '';
      if (k.ad === 'Kasa Transferi (Giden)') bankaHtml = '<span class="banka-rozet kasa-trf-rozet">' + esc(kasaAd(k.kasaId)) + ' ➔ ' + esc(kasaAd(k.hedefKasa)) + '</span>';
      else if (k.ad === 'Kasa Transferi (Gelen)') bankaHtml = '<span class="banka-rozet kasa-trf-rozet">' + esc(kasaAd(k.kaynakKasa)) + ' ➔ ' + esc(kasaAd(k.kasaId)) + '</span>';
      else if (k.banka && k.hedefBanka) bankaHtml = '<span class="banka-rozet">' + esc(k.banka) + ' ➔ ' + esc(k.hedefBanka) + '</span>';
      else if (k.banka) bankaHtml = '<span class="banka-rozet">' + esc(k.banka) + '</span>';
      return { s: s, et: et, tu: tu, bankaHtml: bankaHtml };
    }

    function kutular(k) {
      var b = k.kutular || { s: false, m: false, k: false };
      var disS = kutuToggleYetkili('s') ? '' : ' disabled';
      var disM = kutuToggleYetkili('m') ? '' : ' disabled';
      var disK = kutuToggleYetkili('k') ? '' : ' disabled';
      var html = '<span class="uc-kutu-grup">';
      if (kGor.s) html += '<button type="button" class="renk-kutu kutu-siyah' + (b.s ? ' secili' : '') + '"' + disS + ' data-kutu="' + k.id + ':s" title="Siyah Kutu (Takip)">' + (b.s ? '✓' : '') + '</button>';
      if (kGor.m) html += '<button type="button" class="renk-kutu kutu-mavi' + (b.m ? ' secili' : '') + '"' + disM + ' data-kutu="' + k.id + ':m" title="Mavi Kutu">' + (b.m ? '✓' : '') + '</button>';
      if (kGor.k) html += '<button type="button" class="renk-kutu kutu-kirmizi' + (b.k ? ' secili' : '') + '"' + disK + ' data-kutu="' + k.id + ':k" title="Kırmızı Kutu">' + (b.k ? '✓' : '') + '</button>';
      return html + '</span>';
    }

    var gunSonuData = opts.gunSonuData || null;
    var toplamKolon = 5 + (kutuAcik ? 1 : 0);

    var trs = kayitlar.map(function (k, idx) {
      var m = meta(k);
      var islendi = kGor.s && k.kutular && k.kutular.s;
      var yetkili = kayitYetkili(k);
      var secili = ui.seciliKayitId === k.id;
      var fotoBtn = (k.fotolar && k.fotolar.length) ? '<button type="button" class="foto-rozet-btn" data-makbuz="' + k.id + '">' + k.fotolar.length + ' Fotoğraf</button>' : '';
      var devirRoz = (kasaRozet && k.teslimEdildi && !transferMi(k)) ? '<span class="kasa-rozet" style="background:#e8f2fd; color:#1558a8; border-color:#b7d4ef;">Devredildi</span>' : '';
      var saat = kayitSaat(k);
      var saatHtml = saat ? '<div style="font-size:11px; color:#5a7593; font-weight:600; margin-top:2px;" title="Kayıt saati: ' + saat + '">' + saat + '</div>' : '';
      var gunSonuUst = '';
      if (gunSonuData && (idx === 0 || kayitlar[idx - 1].tarih !== k.tarih)) {
        var gsVal = gunSonuNakitBul(gunSonuData, k.tarih);
        var gsCls = gsVal < -0.004 ? ' negatif' : '';
        var gsKasalarHtml = gunSonuKasaChipleriHtml(gunSonuData, k.tarih);
        gunSonuUst = '<tr class="gun-sonu-satir"><td colspan="' + toplamKolon + '">' +
          '<div class="gun-sonu-satir-ic">' +
            '<span>Not · Gün bitiminde kasa nakit (' + tarihTr(k.tarih) + ' · ' + esc(gunSonuData.kasaEtiket) + ')</span>' +
            '<span class="gun-sonu-not-tutar' + gsCls + '">' + paraFormat(gsVal) + '</span>' +
          '</div>' +
          gsKasalarHtml +
        '</td></tr>';
      }
      var rowHtml = gunSonuUst + '<tr class="kayit-satir' + (islendi ? ' islendi-satir' : '') + (secili ? ' secili-satir' : '') + '" data-satir-id="' + k.id + '">' +
        '<td style="white-space:nowrap;">' + tarihTr(k.tarih) + saatHtml + '</td>' +
        '<td><span class="etiket ' + m.et + '">' + esc(k.ad) + '</span>' + (kasaRozet ? '<span class="kasa-rozet">' + esc(kasaAd(k.kasaId)) + '</span>' : '') + devirRoz + '</td>' +
        '<td><span class="acan-rozet">' + esc(k.olusturanAd) + '</span>' + m.bankaHtml + '<span class="aciklama-metin">' + esc(k.aciklama || '-') + '</span>' + fotoBtn + '</td>' +
        '<td class="' + m.tu + '">' + m.s + ' ' + paraFormat(k.tutar) + '</td>' +
        (kutuAcik ? '<td style="text-align:center;">' + kutular(k) + '</td>' : '') +
        '<td style="text-align:center; white-space:nowrap;">' +
          '<span class="satir-ipucu" title="İşlem butonlarını açmak için satıra tıklayın">···</span>' +
          '<span class="satir-aksiyon-grup">' +
            '<button type="button" class="islem-btn dekont-btn" data-makbuz="' + k.id + '" title="Makbuz & Yazdır">Makbuz</button>' +
            (yetkili && k.ad !== 'Kasa Kapanış' ? '<button type="button" class="islem-btn duzenle-btn" data-duz="' + k.id + '" title="Düzenle">Düzenle</button>' : '') +
            (yetkili ? '<button type="button" class="islem-btn sil-btn" data-sil="' + k.id + '" title="Sil">Sil</button>' : '') +
          '</span>' +
        '</td>' +
      '</tr>';
      return rowHtml;
    }).join('');

    var mob = kayitlar.map(function (k, idx) {
      var m = meta(k);
      var yetkili = kayitYetkili(k);
      var seciliM = ui.seciliKayitId === k.id;
      var devirRozM = (kasaRozet && k.teslimEdildi && !transferMi(k)) ? '<span class="kasa-rozet" style="background:#e8f2fd; color:#1558a8; border-color:#b7d4ef;">Devredildi</span>' : '';
      var saatM = kayitSaat(k);
      var gunSonuUstM = '';
      if (gunSonuData && (idx === 0 || kayitlar[idx - 1].tarih !== k.tarih)) {
        var gsValM = gunSonuNakitBul(gunSonuData, k.tarih);
        var gsClsM = gsValM < -0.004 ? ' negatif' : '';
        var gsKasalarMHtml = gunSonuKasaChipleriHtml(gunSonuData, k.tarih);
        gunSonuUstM = '<div class="gun-sonu-kart">' +
          '<div class="gun-sonu-satir-ic">' +
            '<span>Not · Gün bitimi kasa nakit (' + tarihTr(k.tarih) + ')</span>' +
            '<span class="gun-sonu-not-tutar' + gsClsM + '">' + paraFormat(gsValM) + '</span>' +
          '</div>' +
          gsKasalarMHtml +
        '</div>';
      }
      var fotoBtnM = (k.fotolar && k.fotolar.length) ? '<button type="button" class="foto-rozet-btn" data-makbuz="' + k.id + '">' + k.fotolar.length + ' Fotoğraf</button>' : '';
      var cardHtml = gunSonuUstM + '<div class="mobil-kart' + (seciliM ? ' secili-kart' : '') + '" data-satir-id="' + k.id + '">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">' +
          '<div><span style="font-size:11.5px; color:#4f6a87; font-weight:bold;">' + tarihTr(k.tarih) + (saatM ? ' ' + saatM : '') + '</span> <span class="etiket ' + m.et + '">' + esc(k.ad) + '</span>' + (kasaRozet ? '<span class="kasa-rozet">' + esc(kasaAd(k.kasaId)) + '</span>' : '') + devirRozM + '</div>' +
          '<div class="' + m.tu + '" style="font-size:15px;">' + m.s + ' ' + paraFormat(k.tutar) + '</div>' +
        '</div>' +
        '<div style="font-size:13.5px;"><span class="acan-rozet">' + esc(k.olusturanAd) + '</span>' + m.bankaHtml + '<span class="aciklama-metin">' + esc(k.aciklama || '-') + '</span>' + fotoBtnM + '</div>' +
        '<div class="mobil-kart-aksiyon">' +
          '<div><button type="button" class="islem-btn dekont-btn" data-makbuz="' + k.id + '">Makbuz</button>' +
            (yetkili ? (k.ad !== 'Kasa Kapanış' ? '<button type="button" class="islem-btn duzenle-btn" data-duz="' + k.id + '">Düzenle</button>' : '') + '<button type="button" class="islem-btn sil-btn" data-sil="' + k.id + '">Sil</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
      return cardHtml;
    }).join('');

    var kutuW = kAdet === 1 ? 52 : (kAdet === 2 ? 74 : 95);
    return '<div class="tablo-sarmal"><table><thead><tr>' +
      '<th style="width:105px;">Tarih / Saat</th><th style="width:285px; min-width:265px;">İşlem Türü</th><th>Açıklama</th><th style="text-align:right; width:145px;">Tutar</th>' +
      (kutuAcik ? '<th style="width:' + kutuW + 'px; text-align:center;">' + kutuBaslik(kGor) + '</th>' : '') +
      '<th style="width:185px; text-align:center;">İşlem</th>' +
      '</tr></thead><tbody>' + trs + '</tbody>' + (opts.tfoot || '') + '</table></div>' +
      '<div class="mobil-liste">' + mob + '</div>';
  }

  function renderTop() {
    var destekModu = Boolean(companySupportAccess && companySupportAccess.destekModu);
    document.getElementById('headerBrand').textContent = data.firmaAd + (destekModu ? ' · [Destek Modu]' : '');
    var ddBtn = document.getElementById('destekDonBtn');
    if (ddBtn) {
      ddBtn.style.display = (destekModu && cloudCompanies.length) ? 'inline-block' : 'none';
    }

    var sekmeler = [
      { key: 'bilgiler', label: '<span class="kat-uzun">BİLGİLER</span><span class="kat-kisa">BİLGİ</span>' },
      { key: 'islem', label: '<span class="kat-uzun">İŞLEM YAP</span><span class="kat-kisa">İŞLEM</span>' }
    ];
    if (kulAramaYetkili()) sekmeler.push({ key: 'arama', label: '<span class="kat-uzun">KAYITLAR</span><span class="kat-kisa">KAYIT</span>' });
    if (kulBakiyeYetkili()) sekmeler.push({ key: 'bakiye', label: '<span class="kat-uzun">BAKİYE</span><span class="kat-kisa">BAKİYE</span>' });
    if (kulCariYetkili()) sekmeler.push({ key: 'cari', label: '<span class="kat-uzun">CARİ LİSTESİ</span><span class="kat-kisa">CARİ</span>' });
    if (kulAyarlarYetkili()) sekmeler.push({ key: 'ayarlar', label: '<span class="kat-uzun">AYARLAR</span><span class="kat-kisa">AYAR</span>' });

    document.getElementById('sekmeCubugu').innerHTML = sekmeler.map(function (s) {
      return '<button type="button" class="sekme-btn' + (ui.sekme === s.key ? ' aktif' : '') + '" data-sekme="' + s.key + '">' + s.label + '</button>';
    }).join('');

    var kasaEl = document.getElementById('kasaCubugu');
    if (ui.sekme !== 'islem') {
      kasaEl.style.display = 'none';
      kasaEl.innerHTML = '';
      return;
    }
    kasaEl.style.display = 'flex';

    var ks = aktifKasa();
    var eris = erisilebilirKasalar();
    var devirHedefler = transferAlabilirKasalar().filter(function (x) { return x.id !== ks.id; });
    var gosterilenKasalar = ui.kasalarAcik
      ? eris.filter(function (k) { return k.tur === 'ana' || k.id === ks.id || Math.abs(kasaNakitBakiye(k)) >= 0.005; })
      : (ks.id !== '__none__' ? [ks] : []);
    var devirBtnHtml = (isKulOpEnabled(aktifKul(), 'kasa-transferi') && ks.tur === 'saha' && devirHedefler.length > 0)
      ? '<button type="button" class="teslim-al-btn" id="teslimBtn">Kasayı Devret &amp; Boşalt</button>'
      : '';
    var kHtml = '<div class="kasa-butonlar-scroll">' + (gosterilenKasalar.length ? gosterilenKasalar.map(function (k) {
      return '<button type="button" class="kasa-btn' + (k.tur === 'saha' ? ' saha' : '') + (k.id === ks.id ? ' aktif' : '') + '" data-kasa="' + esc(k.id) + '">' +
        esc(k.ad) + '<span class="kasa-bakiye">' + paraFormat(kasaNakitBakiye(k)) + '</span></button>';
    }).join('') : '<span style="font-size:12px; color:#8c3b39; font-weight:bold;">Yetkili kasa yok</span>') +
    devirBtnHtml +
    (ui.kasalarAcik && gosterilenKasalar.length <= 1 ? '<span style="font-size:11.5px; color:#776a5a; padding:0 4px;">Bakiyesi olan başka kasa yok</span>' : '') +
    '</div>';

    var kasaToggleHtml = eris.length > 1
      ? '<button type="button" class="kasalar-toggle-btn' + (ui.kasalarAcik ? ' acik' : '') + '" id="kasalarToggleBtn">' +
          (ui.kasalarAcik ? 'Kasaları Gizle ▾' : 'Kasaları Göster ▸') + '</button>'
      : '';

    kasaEl.innerHTML = kHtml +
      '<div class="kasa-sag-bilgi">' + kasaToggleHtml + '</div>';
  }

  function cariIpucuHtml(val) {
    var list = cariListesi();
    if (!list.length) return '';
    var exact = cariBul(val);
    if (exact) {
      var cb = cariCanliBilgi(exact);
      var bi = cariBakiyeBilgi(cb.guncelBakiye);
      var altParts = [];
      if (Math.abs(cb.listeBakiye) > 0.004) altParts.push('Devir: ' + paraFormat(cb.listeBakiye));
      if (cb.hareketAdet > 0) altParts.push('İşlem: ' + cariDeltaMetin(cb.hareket) + ' (' + cb.hareketAdet + ')');
      var altInfo = altParts.length > 1
        ? '<span style="font-size:11.5px; color:#36506b;">(' + esc(altParts.join(' · ')) + ')</span>'
        : '';
      return '<div class="cari-bakiye-ipucu">' +
        '<span><strong>' + esc(exact.ad) + '</strong> · Güncel Bakiye:</span>' +
        '<span class="ac-bakiye-pill ' + bi.cls + '" style="font-size:12.5px;">' + esc(bi.metin) + '</span>' +
        altInfo +
        (exact.not ? '<span style="font-size:11.5px; color:#47627e;">(' + esc(exact.not) + ')</span>' : '') +
      '</div>';
    }
    var eslesen = cariKismiAra(val, 4);
    if (!eslesen.length) return '';
    return '<div class="cari-bakiye-ipucu">' +
      '<span style="font-size:12px; color:#36506b; font-weight:600;">Listedeki Eşleşmeler:</span>' +
      eslesen.map(function (c) {
        var cb = cariCanliBilgi(c);
        var bi = cariBakiyeBilgi(cb.guncelBakiye);
        return '<button type="button" class="cari-oneri-chip" data-cari-sec="' + esc(c.ad) + '">' + esc(c.ad) + ' <span class="ac-bakiye-pill ' + bi.cls + '">' + esc(bi.metin) + '</span></button>';
      }).join('') +
    '</div>';
  }

  function kkStorageKey(kasaId, tarihIso) {
    return 'ertukasa_kk_' + String(activeCompanyId || '0') + '_' + String(kasaId || 'ana') + '_' + String(tarihIso || bugunIso());
  }

  function kkKayitOku(kasaId, tarihIso) {
    var bos = { sayim: {}, not: '', closedAt: '', closedBy: '', closedSayim: null, closedKasa: null, closedFark: null };
    try {
      var raw = localStorage.getItem(kkStorageKey(kasaId, tarihIso));
      if (!raw) return bos;
      var p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return bos;
      return Object.assign({}, bos, p, { sayim: (p.sayim && typeof p.sayim === 'object') ? p.sayim : {} });
    } catch (e) {
      return bos;
    }
  }

  function kkKayitYaz(kasaId, tarihIso, obj) {
    try {
      localStorage.setItem(kkStorageKey(kasaId, tarihIso), JSON.stringify(obj));
    } catch (e) {}
  }

  function kkKupurAdetOku(sayimObj, key) {
    var raw = sayimObj && sayimObj[key] != null ? String(sayimObj[key]).trim() : '';
    if (!raw) return 0;
    var n = parseInt(raw.replace(/[^0-9]/g, ''), 10);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function kapanisAdTemiz(ad) {
    return String(ad || '').replace(/\s*\([^)]*\)/g, '').trim();
  }

  function kapanisVerisiHesapla(ks, tarihIso) {
    var targetKasa = ks || aktifKasa();
    var targetTarih = tarihIso || ui.tarih || bugunIso();
    var st = kkKayitOku(targetKasa.id, targetTarih);
    var oncekiDevir = 0;
    var gunGiris = 0;
    var gunCikis = 0;
    var hareketler = [];
    var digerHareketler = [];

    if (targetKasa && targetKasa.id && targetKasa.id !== '__none__') {
      data.kayitlar.forEach(function (k) {
        if (k.kasaId !== targetKasa.id || k.teslimEdildi) return;
        var ne = nakitEtkisi(k);
        if (ne === 0) {
          if (k.tarih === targetTarih && k.ad !== 'Kasa Kapanış') digerHareketler.push(k);
          return;
        }
        if (k.tarih < targetTarih) {
          oncekiDevir += ne;
        } else if (k.tarih === targetTarih) {
          if (ne > 0) gunGiris += ne;
          else gunCikis += Math.abs(ne);
          hareketler.push(k);
        }
      });
    }
    hareketler.sort(function (a, b) { return a.id - b.id; });
    digerHareketler.sort(function (a, b) { return a.id - b.id; });

    var opCatMap = {};
    OPERATIONS.forEach(function (o) { opCatMap[o.name] = o.cat; });
    var digerKatSira = ['visa', 'mail_order', 'senet', 'cek', 'cek_senet', 'banka', 'kredi', 'bakiye', 'kasa', 'tahsilat', 'odeme', 'gider', 'kapanis', 'diger'];
    var digerKatAd = {
      visa: 'VİSA',
      mail_order: 'MAİL ORDER',
      senet: 'SENET',
      cek: 'ÇEK',
      cek_senet: 'ÇEK / SENET',
      banka: 'BANKA İŞLEMLERİ',
      kredi: 'KREDİ KARTI',
      bakiye: 'BAKİYE',
      kasa: 'KASA TRANSFERİ',
      tahsilat: 'DİĞER TAHSİLATLAR',
      odeme: 'DİĞER ÖDEMELER',
      gider: 'DİĞER GİDERLER',
      kapanis: 'KASA KAPANIŞ',
      diger: 'DİĞER'
    };
    var digerMap = {};
    digerHareketler.forEach(function (k) {
      var adL = String(k.ad || '').toLocaleLowerCase('tr');
      var baseCat = opCatMap[k.ad] || '';
      var cat = '';
      if (adL.indexOf('mail order') !== -1 || adL.indexOf('mailorder') !== -1) {
        cat = 'mail_order';
      } else if (adL.indexOf('visa') !== -1) {
        cat = 'visa';
      } else if (adL.indexOf('çek') !== -1 && adL.indexOf('senet') !== -1) {
        cat = 'cek_senet';
      } else if (adL.indexOf('senet') !== -1) {
        cat = 'senet';
      } else if (adL.indexOf('çek') !== -1) {
        cat = 'cek';
      } else if (baseCat === 'banka' || adL.indexOf('banka') !== -1 || adL.indexOf('havale') !== -1 || adL.indexOf('eft') !== -1 || adL.indexOf('pos') !== -1) {
        cat = 'banka';
      } else if (baseCat) {
        cat = baseCat;
      } else {
        if (k.ad === 'Kasa Transferi') cat = 'kasa';
        else if (k.tur === 'gelir') cat = 'tahsilat';
        else if (k.tur === 'odeme') cat = 'odeme';
        else if (k.tur === 'gider') cat = 'gider';
        else if (k.tur === 'kredi') cat = 'kredi';
        else if (k.tur === 'bakiye') cat = 'bakiye';
        else cat = 'diger';
      }
      if (!digerMap[cat]) digerMap[cat] = [];
      digerMap[cat].push(k);
    });
    var digerGruplar = [];
    digerKatSira.forEach(function (cat) {
      var list = digerMap[cat];
      if (!list || !list.length) return;
      var toplam = 0;
      var rows = list.map(function (k, idx) {
        var tutar = Number((Number(k.tutar) || 0).toFixed(2));
        toplam += tutar;
        var banka = k.hedefBanka ? ((k.banka || '') + ' -> ' + k.hedefBanka) : (k.banka || '-');
        var rawAcik = String(k.aciklama || '').trim();
        var temizAcik = (!rawAcik || rawAcik === '-' || rawAcik.toLocaleLowerCase('tr') === String(k.ad || '').trim().toLocaleLowerCase('tr')) ? '-' : rawAcik;
        return {
          sira: idx + 1,
          saat: kayitSaat(k) || '',
          islemTuru: k.ad || '',
          banka: banka,
          aciklama: temizAcik,
          tutar: tutar,
          yon: normalIsaret(k),
          kaydeden: kapanisAdTemiz(k.olusturanAd)
        };
      });
      digerGruplar.push({
        key: cat,
        baslik: digerKatAd[cat] || 'DİĞER',
        toplam: Number(toplam.toFixed(2)),
        rows: rows
      });
    });

    var kasaTutar = Number((oncekiDevir + gunGiris - gunCikis).toFixed(2));

    var sayimToplam = 0;
    var sayimGirildi = false;
    var dokum = KASA_KUPURLER.map(function (kp) {
      var adet = kkKupurAdetOku(st.sayim, kp.key);
      if (st.sayim && st.sayim[kp.key] !== undefined && String(st.sayim[kp.key]).trim() !== '') {
        sayimGirildi = true;
      }
      var tutar = Number((adet * kp.deger).toFixed(2));
      sayimToplam += tutar;
      return { key: kp.key, etiket: kp.etiket, birim: kp.deger, adet: adet, tutar: tutar };
    });
    sayimToplam = Number(sayimToplam.toFixed(2));
    var fark = Number((sayimToplam - kasaTutar).toFixed(2));
    var durumCls = '';
    var durumBaslik = '';
    var durumAlt = '';
    var durumExcel = '';

    if (!sayimGirildi && Math.abs(kasaTutar) > 0.004) {
      durumCls = '';
      durumBaslik = 'Sayım Bekleniyor';
      durumAlt = 'Aşağıdaki kutucuklara para adetlerini girin';
      durumExcel = 'Sayım Girilmedi';
    } else if (Math.abs(fark) < 0.005) {
      durumCls = 'mutabik';
      durumBaslik = 'Kasa Mutabık';
      durumAlt = 'Fark: 0,00';
      durumExcel = 'Kasa Mutabık';
    } else if (fark < 0) {
      durumCls = 'eksik';
      durumBaslik = 'Kasa Eksiği: ' + paraFormat(Math.abs(fark));
      durumAlt = 'Sayım sistem tutarından eksik';
      durumExcel = 'Kasa Eksiği (' + paraFormat(Math.abs(fark)) + ')';
    } else {
      durumCls = 'fazla';
      durumBaslik = 'Kasa Fazlası: ' + paraFormat(fark);
      durumAlt = 'Sayım sistem tutarından fazla';
      durumExcel = 'Kasa Fazlası (' + paraFormat(fark) + ')';
    }

    var kapanisBilgi = '';
    if (st.closedAt) {
      kapanisBilgi = 'Kapatıldı: ' + st.closedAt + (st.closedBy ? ' · ' + st.closedBy : '');
    }

    return {
      ks: targetKasa, tarih: targetTarih, st: st,
      oncekiDevir: Number(oncekiDevir.toFixed(2)),
      gunGiris: Number(gunGiris.toFixed(2)),
      gunCikis: Number(gunCikis.toFixed(2)),
      kasaTutar: kasaTutar,
      sayimToplam: sayimToplam,
      sayimGirildi: sayimGirildi,
      fark: fark,
      durumCls: durumCls,
      durumBaslik: durumBaslik,
      durumAlt: durumAlt,
      durumExcel: durumExcel,
      dokum: dokum,
      hareketler: hareketler,
      digerHareketler: digerHareketler,
      digerGruplar: digerGruplar,
      kapanisBilgi: kapanisBilgi
    };
  }

  function kasaKapanisPanelHtml(ks) {
    var v = kapanisVerisiHesapla(ks, ui.tarih || bugunIso());
    var eksikDisabled = (!v.sayimGirildi || v.fark >= -0.004 || !ks || ks.id === '__none__');
    var fazlaDisabled = (!v.sayimGirildi || v.fark <= 0.004 || !ks || ks.id === '__none__');
    var kapatDisabled = (!ks || ks.id === '__none__');
    var rowsHtml = v.dokum.map(function (d) {
      var valStr = v.st.sayim && v.st.sayim[d.key] != null ? String(v.st.sayim[d.key]) : '';
      return '<div class="kk-sayim-satir">' +
        '<span class="kk-kupur-etiket">' + esc(d.etiket) + '</span>' +
        '<input type="number" class="kk-kupur-inp" data-kupur="' + esc(d.key) + '" min="0" step="1" inputmode="numeric" placeholder="0" value="' + esc(valStr) + '">' +
        '<span class="kk-kupur-tutar' + (d.tutar > 0 ? '' : ' sifir') + '" data-kupur-tutar="' + esc(d.key) + '">' + paraFormat(d.tutar) + '</span>' +
      '</div>';
    }).join('');

    return '<div class="adim2-kutu tema-kapanis">' +
      '<div class="adim2-ust">' +
        '<span class="form-etiket" style="margin:0;">2. Kasa Kapanış &amp; Nakit Para Sayımı (Sadece Nakit)</span>' +
        '<span class="secili-islem-rozet">' + esc(ks.ad || 'Kasa') + '</span>' +
      '</div>' +
      '<div class="kk-ust-kontroller">' +
        '<input type="date" id="kkTarih" value="' + esc(v.tarih) + '">' +
        '<input type="text" id="kkNot" placeholder="Kapanış notu (opsiyonel)..." value="' + esc(v.st.not || '') + '">' +
      '</div>' +
      (v.kapanisBilgi ? '<div class="kk-kapali-bilgi" id="kkKapaliBilgi">' + esc(v.kapanisBilgi) + '</div>' : '<div class="kk-kapali-bilgi" id="kkKapaliBilgi" style="display:none;"></div>') +
      '<div class="kk-aksiyon-bar">' +
        '<button type="button" class="kk-btn eksik" id="kkEksikBtn"' + (eksikDisabled ? ' disabled' : '') + '>Kasa Eksiğini İşle</button>' +
        '<button type="button" class="kk-btn fazla" id="kkFazlaBtn"' + (fazlaDisabled ? ' disabled' : '') + '>Kasa Fazlasını İşle</button>' +
        '<button type="button" class="kk-btn kapat" id="kkKapatBtn"' + (kapatDisabled ? ' disabled' : '') + '>Kasayı Kapat</button>' +
      '</div>' +
      '<div class="kk-rapor-bar">' +
        '<span style="font-size:12px; color:#47627e; font-weight:600;">Önceki: ' + paraFormat(v.oncekiDevir) + ' · Giriş: +' + paraFormat(v.gunGiris) + ' · Çıkış: -' + paraFormat(v.gunCikis) + '</span>' +
        '<div class="kk-rapor-bar-sag">' +
          '<button type="button" class="aksiyon-btn" id="kkSifirlaBtn" style="padding:5px 10px; font-size:12px;">Sayımı Sıfırla</button>' +
          '<button type="button" class="aksiyon-btn excel-btn" id="kkExcelBtn" style="padding:5px 10px; font-size:12px;">Excel İndir</button>' +
          '<button type="button" class="aksiyon-btn koyu" id="kkPrintBtn" style="padding:5px 10px; font-size:12px;">A4 / PDF Yazdır</button>' +
        '</div>' +
      '</div>' +
      '<div class="kk-ozet-satir">' +
        '<div class="kk-ozet-kutu"><span>Sayım Toplamı</span><strong id="kkSayimToplam">' + paraFormat(v.sayimToplam) + '</strong><div class="kk-ozet-alt">Fiziksel sayılan nakit</div></div>' +
        '<div class="kk-ozet-kutu"><span>Kasa Tutarı (Sistem)</span><strong id="kkKasaTutar">' + paraFormat(v.kasaTutar) + '</strong><div class="kk-ozet-alt">' + tarihTr(v.tarih) + ' · ' + esc(ks.ad || '') + '</div></div>' +
        '<div class="kk-ozet-kutu ' + v.durumCls + '" id="kkDurumKutu"><span>Durum / Fark</span><strong id="kkDurumText">' + esc(v.durumBaslik) + '</strong><div class="kk-ozet-alt" id="kkDurumAlt">' + esc(v.durumAlt) + '</div></div>' +
      '</div>' +
      '<div class="kk-sayim-baslik">Nakit Para Sayımı (Adet Girin)</div>' +
      '<div class="kk-sayim-grid">' + rowsHtml + '</div>' +
    '</div>';
  }

  function kapanisExcelIndir(ks, tarihIso) {
    var v = kapanisVerisiHesapla(ks, tarihIso);
    var nowStr = new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    var kul = aktifKul();
    function kapanisNakitAciklama(k) {
      var parcalar = [];
      if (k.ad === 'Kasa Transferi (Giden)' && k.hedefKasa) parcalar.push(kasaAd(k.kasaId) + ' -> ' + kasaAd(k.hedefKasa));
      else if (k.ad === 'Kasa Transferi (Gelen)' && k.kaynakKasa) parcalar.push(kasaAd(k.kaynakKasa) + ' -> ' + kasaAd(k.kasaId));
      else if (k.banka && k.hedefBanka) parcalar.push(k.banka + ' -> ' + k.hedefBanka);
      else if (k.banka) parcalar.push(k.banka);
      var raw = String(k.aciklama || '').trim();
      if (raw && raw !== '-' && raw.toLocaleLowerCase('tr') !== String(k.ad || '').trim().toLocaleLowerCase('tr')) {
        parcalar.push(raw);
      }
      return parcalar.length ? parcalar.join(' · ') : '-';
    }
    var hareketRows = v.hareketler.map(function (k, idx) {
      var ne = nakitEtkisi(k);
      var t = Number((Math.abs(ne)).toFixed(2));
      return {
        sira: idx + 1,
        saat: kayitSaat(k) || '',
        islemTuru: k.ad || '',
        aciklama: kapanisNakitAciklama(k),
        giris: ne > 0 ? t : null,
        cikis: ne < 0 ? t : null,
        kaydeden: kapanisAdTemiz(k.olusturanAd)
      };
    });
    var safeFirma = (data.firmaAd || 'ErtuKasa').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28) || 'ErtuKasa';
    var safeKasa = (v.ks.ad || 'Kasa').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'Kasa';
    var fileName = safeFirma + '_KasaKapanis_' + safeKasa + '_' + v.tarih + '.xlsx';

    if (window.ErtuCloud && typeof window.ErtuCloud.exportExcelKapanis === 'function') {
      try {
        window.ErtuCloud.exportExcelKapanis({
          fileName: fileName,
          firmaAd: data.firmaAd || 'ErtuKasa',
          kasaAd: v.ks.ad || 'Kasa',
          tarihEtiket: tarihTr(v.tarih),
          olusturmaZamani: nowStr,
          sorumluAd: kul ? kapanisAdTemiz(kul.ad) : '',
          durumEtiket: v.durumExcel,
          not: v.st.not || '',
          oncekiDevir: v.oncekiDevir,
          gunGiris: v.gunGiris,
          gunCikis: v.gunCikis,
          kasaTutar: v.kasaTutar,
          sayimToplam: v.sayimToplam,
          fark: v.fark,
          kapanisBilgi: v.kapanisBilgi,
          hareketRows: hareketRows,
          digerGruplar: v.digerGruplar.map(function (g) {
            return {
              baslik: g.baslik,
              toplam: g.toplam,
              rows: g.rows
            };
          }),
          paraDokumRows: v.dokum.filter(function (d) { return d.adet > 0 && d.tutar > 0; }).map(function (d) {
            return { etiket: d.etiket, birim: d.birim, adet: d.adet, tutar: d.tutar };
          })
        });
        toast('Kasa kapanış raporu Excel (.xlsx) olarak indirildi.');
        return;
      } catch (e) {}
    }

    var dokumDoluCsv = v.dokum.filter(function (d) { return d.adet > 0 && d.tutar > 0; });
    var csvRows = [
      ['Kasa Kapanış Raporu', v.ks.ad || '', tarihTr(v.tarih)],
      ['Önceki Devir', 'Gün İçi Giriş', 'Gün İçi Çıkış', 'Kasa Tutarı', 'Sayım Toplamı', 'Fark', 'Durum'],
      [v.oncekiDevir.toFixed(2).replace('.', ','), v.gunGiris.toFixed(2).replace('.', ','), v.gunCikis.toFixed(2).replace('.', ','), v.kasaTutar.toFixed(2).replace('.', ','), v.sayimToplam.toFixed(2).replace('.', ','), v.fark.toFixed(2).replace('.', ','), v.durumExcel],
      [],
      ['Saat', 'İşlem Türü', 'Açıklama', 'Giriş', 'Çıkış', 'Kaydeden']
    ].concat(hareketRows.map(function (r) {
      return [r.saat, r.islemTuru, r.aciklama, r.giris != null ? r.giris.toFixed(2).replace('.', ',') : '', r.cikis != null ? r.cikis.toFixed(2).replace('.', ',') : '', r.kaydeden];
    })).concat([
      [],
      ['NAKİT PARA DÖKÜMÜ'],
      ['Para Birimi', 'Adet', 'Tutar']
    ]).concat(dokumDoluCsv.length ? dokumDoluCsv.map(function (d) {
      return [d.etiket, d.adet, d.tutar.toFixed(2).replace('.', ',')];
    }) : [['Girilen para dökümü yok', '', '']]).concat([
      ['TOPLAM SAYIM', '', v.sayimToplam.toFixed(2).replace('.', ',')]
    ]);
    if (v.digerGruplar.length) {
      csvRows.push([]);
      csvRows.push(['DİĞER İŞLEMLER (NAKİT DIŞI — GRUP BAZLI)']);
      v.digerGruplar.forEach(function (g) {
        csvRows.push([g.baslik + ' (' + g.rows.length + ' işlem)', '', '', '', g.toplam.toFixed(2).replace('.', ','), '']);
        csvRows.push(['Saat', 'İşlem Türü', 'Banka / Açıklama', 'Yön', 'Tutar', 'Kaydeden']);
        g.rows.forEach(function (dr) {
          var desc = dr.banka && dr.banka !== '-'
            ? (dr.aciklama && dr.aciklama !== '-' ? (dr.banka + ' · ' + dr.aciklama) : dr.banka)
            : (dr.aciklama || '-');
          csvRows.push([dr.saat, dr.islemTuru, desc, dr.yon, dr.tutar.toFixed(2).replace('.', ','), dr.kaydeden]);
        });
      });
    }
    var csv = '\uFEFF' + csvRows.map(function (row) {
      return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';');
    }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = fileName.replace(/\.xlsx$/i, '.csv');
    a.click();
    toast('Kasa kapanış raporu CSV olarak indirildi.');
  }

  function kapanisA4YazdirAc(ks, tarihIso) {
    var v = kapanisVerisiHesapla(ks, tarihIso);
    var nowStr = new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    var kul = aktifKul();
    function kapanisNakitAciklamaA4(k) {
      var parcalar = [];
      if (k.ad === 'Kasa Transferi (Giden)' && k.hedefKasa) parcalar.push(kasaAd(k.kasaId) + ' -> ' + kasaAd(k.hedefKasa));
      else if (k.ad === 'Kasa Transferi (Gelen)' && k.kaynakKasa) parcalar.push(kasaAd(k.kaynakKasa) + ' -> ' + kasaAd(k.kasaId));
      else if (k.banka && k.hedefBanka) parcalar.push(k.banka + ' -> ' + k.hedefBanka);
      else if (k.banka) parcalar.push(k.banka);
      var raw = String(k.aciklama || '').trim();
      if (raw && raw !== '-' && raw.toLocaleLowerCase('tr') !== String(k.ad || '').trim().toLocaleLowerCase('tr')) {
        parcalar.push(raw);
      }
      return parcalar.length ? parcalar.join(' · ') : '-';
    }

    var hareketHtml = v.hareketler.length ? v.hareketler.map(function (k, idx) {
      var ne = nakitEtkisi(k);
      var t = Math.abs(ne);
      var saat = kayitSaat(k);
      var aciklamaTxt = kapanisNakitAciklamaA4(k);
      return '<tr>' +
        '<td class="ort">' + (idx + 1) + '</td>' +
        '<td>' + esc(saat || '-') + '</td>' +
        '<td title="' + esc(k.ad || '') + '">' + esc(k.ad || '') + '</td>' +
        '<td title="' + esc(aciklamaTxt) + '">' + esc(aciklamaTxt) + '</td>' +
        '<td class="sag" style="color:' + (ne > 0 ? '#0f5132' : '#94a3b8') + ';">' + (ne > 0 ? paraFormat(t) : '-') + '</td>' +
        '<td class="sag" style="color:' + (ne < 0 ? '#842029' : '#94a3b8') + ';">' + (ne < 0 ? paraFormat(t) : '-') + '</td>' +
        '<td title="' + esc(kapanisAdTemiz(k.olusturanAd)) + '">' + esc(kapanisAdTemiz(k.olusturanAd)) + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="7" class="ort" style="padding:8px; color:#64748b;">Bu tarihte nakit hareketi bulunmuyor.</td></tr>';

    var digerGruplarHtml = v.digerGruplar.length ? (
      '<div class="a4-bolum-baslik"><span>Diğer İşlemler (Nakit Dışı — Grup Bazlı)</span><span>' + v.digerHareketler.length + ' işlem</span></div>' +
      v.digerGruplar.map(function (g) {
        var rowsHtml = g.rows.map(function (dr) {
          var desc = dr.banka && dr.banka !== '-'
            ? (dr.aciklama && dr.aciklama !== '-' ? (dr.banka + ' · ' + dr.aciklama) : dr.banka)
            : (dr.aciklama || '-');
          var yonRenk = dr.yon === '+' ? '#0f5132' : (dr.yon === '-' ? '#842029' : '#1e3a8a');
          return '<tr>' +
            '<td class="ort">' + dr.sira + '</td>' +
            '<td>' + esc(dr.saat || '-') + '</td>' +
            '<td title="' + esc(dr.islemTuru) + '">' + esc(dr.islemTuru) + '</td>' +
            '<td title="' + esc(desc) + '">' + esc(desc) + '</td>' +
            '<td class="ort" style="font-weight:700; color:' + yonRenk + ';">' + esc(dr.yon) + '</td>' +
            '<td class="sag" style="color:' + yonRenk + ';">' + paraFormat(dr.tutar) + '</td>' +
            '<td title="' + esc(dr.kaydeden) + '">' + esc(dr.kaydeden) + '</td>' +
          '</tr>';
        }).join('');
        return '<div class="a4-diger-grup">' +
          '<div class="a4-diger-grup-baslik"><span>' + esc(g.baslik) + ' (' + g.rows.length + ' işlem)</span><span>Toplam: ' + paraFormat(g.toplam) + '</span></div>' +
          '<table class="a4-rapor-tablo a4-tek-satir">' +
            '<colgroup><col style="width:4%;"><col style="width:6.5%;"><col style="width:15.5%;"><col style="width:47%;"><col style="width:4.5%;"><col style="width:12.5%;"><col style="width:10%;"></colgroup>' +
            '<thead><tr><th class="ort">#</th><th>Saat</th><th>İşlem Türü</th><th>Banka / Açıklama</th><th class="ort">Yön</th><th class="sag">Tutar</th><th>Kaydeden</th></tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>';
      }).join('')
    ) : '';

    var dokumDolu = v.dokum.filter(function (d) { return d.adet > 0 && d.tutar > 0; });
    var dokumSatirHtml = dokumDolu.length
      ? dokumDolu.map(function (d) {
          return '<span class="a4-dokum-chip">' + esc(d.etiket) + ' × ' + d.adet + ' = ' + paraFormat(d.tutar) + '</span>';
        }).join('')
      : '<span class="a4-dokum-chip" style="color:#64748b;">Girilen para dökümü yok.</span>';

    showModal(
      '<div class="a4-mini-aksiyon no-print">' +
        '<button type="button" class="aksiyon-btn koyu" id="kkModalYazdirBtn">Yazdır / PDF</button>' +
        '<button type="button" class="kapat-btn" id="mKapat">Kapat</button>' +
      '</div>' +
      '<div class="a4-rapor-onizleme-sarmal">' +
        '<div class="a4-rapor-kagidi">' +
          '<div class="a4-rapor-ust">' +
            '<div>' +
              '<div class="a4-rapor-firma">' + esc(data.firmaAd || 'ErtuKasa') + '</div>' +
              '<div class="a4-rapor-baslik">Kasa Kapanış Raporu</div>' +
            '</div>' +
            '<div class="a4-rapor-meta">' +
              '<div><strong>Kasa:</strong> ' + esc(v.ks.ad || '') + '</div>' +
              '<div><strong>Tarih:</strong> ' + tarihTr(v.tarih) + '</div>' +
              '<div><strong>Rapor Tarihi:</strong> ' + esc(nowStr) + '</div>' +
              '<div><strong>Sorumlu:</strong> ' + esc(kul ? kapanisAdTemiz(kul.ad) : '') + '</div>' +
            '</div>' +
          '</div>' +
          (v.st.not ? '<div class="a4-rapor-filtre-not"><strong>Kapanış Notu:</strong> ' + esc(v.st.not) + '</div>' : '') +
          '<div class="a4-kapanis-ozet-grid">' +
            '<div class="a4-kapanis-ozet-kutu"><span>Önceki<br>Devir</span><strong>' + paraFormat(v.oncekiDevir) + '</strong></div>' +
            '<div class="a4-kapanis-ozet-kutu"><span>Gün İçi<br>Giriş (+)</span><strong>' + paraFormat(v.gunGiris) + '</strong></div>' +
            '<div class="a4-kapanis-ozet-kutu"><span>Gün İçi<br>Çıkış (-)</span><strong>' + paraFormat(v.gunCikis) + '</strong></div>' +
            '<div class="a4-kapanis-ozet-kutu"><span>Nakit Döküm<br>Tutarı</span><strong>' + paraFormat(v.sayimToplam) + '</strong></div>' +
            '<div class="a4-kapanis-ozet-kutu net"><span>Kasa Tutarı<br>(Sistem)</span><strong>' + paraFormat(v.kasaTutar) + '</strong></div>' +
            '<div class="a4-kapanis-ozet-kutu net"><span>Durum</span><strong>' + esc(v.durumExcel) + '</strong></div>' +
          '</div>' +
          '<div class="a4-bolum-baslik"><span>Kasa Nakit Hareketleri</span><span>' + v.hareketler.length + ' işlem</span></div>' +
          '<table class="a4-rapor-tablo a4-tek-satir">' +
            '<colgroup><col style="width:4%;"><col style="width:6.5%;"><col style="width:15%;"><col style="width:43.5%;"><col style="width:10.5%;"><col style="width:10.5%;"><col style="width:10%;"></colgroup>' +
            '<thead><tr>' +
              '<th class="ort">#</th><th>Saat</th><th>İşlem Türü</th><th>Açıklama</th><th class="sag">Giriş (+)</th><th class="sag">Çıkış (-)</th><th>Kaydeden</th>' +
            '</tr></thead>' +
            '<tbody>' +
              hareketHtml +
              '<tr class="a4-toplam-satir">' +
                '<td colspan="4" class="sag">GÜNÜN NAKİT TOPLAMI (' + v.hareketler.length + ' işlem)</td>' +
                '<td class="sag">' + paraFormat(v.gunGiris) + '</td>' +
                '<td class="sag">' + paraFormat(v.gunCikis) + '</td>' +
                '<td></td>' +
              '</tr>' +
            '</tbody>' +
          '</table>' +
          '<div class="a4-para-dokum-kutu">' +
            '<div class="a4-para-dokum-baslik">Nakit Para Dökümü</div>' +
            '<div class="a4-dokum-satir">' + dokumSatirHtml + '</div>' +
            '<div class="a4-dokum-ozet">' +
              '<span>Sayım Toplamı: ' + paraFormat(v.sayimToplam) + '</span>' +
              '<span>Kasa Tutarı: ' + paraFormat(v.kasaTutar) + '</span>' +
              '<span>Fark: ' + paraFormat(v.fark) + '</span>' +
              '<span>Durum: ' + esc(v.durumExcel) + '</span>' +
            '</div>' +
          '</div>' +
          digerGruplarHtml +
          '<div class="a4-rapor-alt">' +
            '<div class="a4-rapor-bilgi-not">ErtuKasa · ' + esc(data.firmaAd || '') + ' · ' + esc(nowStr) + '</div>' +
            '<div style="display:flex; gap:24px;">' +
              '<div class="a4-imza-kutu"><div class="a4-imza-cizgi"></div><div>Sayımı Yapan</div></div>' +
              '<div class="a4-imza-kutu"><div class="a4-imza-cizgi"></div><div>Teslim Alan / Onay</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>',
      false
    );

    document.body.classList.remove('yazdir-80mm', 'yazdir-58mm', 'yazdir-a4', 'makbuz-acik');
    document.body.classList.add('yazdir-rapor-a4');
    setPrintPageRule('@page { size: A4 portrait; margin: 10mm; }');

    document.getElementById('mKapat').onclick = closeModal;
    document.getElementById('kkModalYazdirBtn').onclick = function () {
      document.body.classList.remove('yazdir-80mm', 'yazdir-58mm', 'yazdir-a4', 'makbuz-acik');
      document.body.classList.add('yazdir-rapor-a4');
      setPrintPageRule('@page { size: A4 portrait; margin: 10mm; }');
      window.print();
    };
  }

  function bindKasaKapanisEvents() {
    var panel = document.getElementById('kasaKapanisPanel');
    if (!panel) return;
    var ks = aktifKasa();

    function guncelleCanli() {
      var v = kapanisVerisiHesapla(ks, ui.tarih || bugunIso());
      v.dokum.forEach(function (d) {
        var el = panel.querySelector('[data-kupur-tutar="' + d.key + '"]');
        if (!el) return;
        el.textContent = paraFormat(d.tutar);
        el.className = 'kk-kupur-tutar' + (d.tutar > 0 ? '' : ' sifir');
      });
      var topEl = document.getElementById('kkSayimToplam');
      if (topEl) topEl.textContent = paraFormat(v.sayimToplam);
      var ktEl = document.getElementById('kkKasaTutar');
      if (ktEl) ktEl.textContent = paraFormat(v.kasaTutar);
      var dkEl = document.getElementById('kkDurumKutu');
      if (dkEl) dkEl.className = 'kk-ozet-kutu ' + v.durumCls;
      var dtEl = document.getElementById('kkDurumText');
      if (dtEl) dtEl.textContent = v.durumBaslik;
      var daEl = document.getElementById('kkDurumAlt');
      if (daEl) daEl.textContent = v.durumAlt;

      var eksikBtn = document.getElementById('kkEksikBtn');
      if (eksikBtn) eksikBtn.disabled = (!v.sayimGirildi || v.fark >= -0.004 || !ks || ks.id === '__none__');
      var fazlaBtn = document.getElementById('kkFazlaBtn');
      if (fazlaBtn) fazlaBtn.disabled = (!v.sayimGirildi || v.fark <= 0.004 || !ks || ks.id === '__none__');
    }

    var kkTarih = document.getElementById('kkTarih');
    if (kkTarih) kkTarih.onchange = function () {
      ui.tarih = kkTarih.value || bugunIso();
      render();
    };
    var kkNot = document.getElementById('kkNot');
    if (kkNot) kkNot.oninput = function () {
      var st = kkKayitOku(ks.id, ui.tarih || bugunIso());
      st.not = kkNot.value;
      kkKayitYaz(ks.id, ui.tarih || bugunIso(), st);
    };

    panel.querySelectorAll('[data-kupur]').forEach(function (inp) {
      inp.oninput = function () {
        var key = inp.getAttribute('data-kupur');
        var clean = String(inp.value || '').replace(/[^0-9]/g, '');
        if (clean !== inp.value && inp.value !== '') inp.value = clean;
        var st = kkKayitOku(ks.id, ui.tarih || bugunIso());
        st.sayim = st.sayim || {};
        st.sayim[key] = clean;
        kkKayitYaz(ks.id, ui.tarih || bugunIso(), st);
        guncelleCanli();
      };
    });

    function farkIsle(eksikMi) {
      var v = kapanisVerisiHesapla(ks, ui.tarih || bugunIso());
      var tutar = Number(Math.abs(v.fark).toFixed(2));
      if (!v.sayimGirildi || tutar < 0.01) { toast('İşlenecek fark bulunmuyor.'); return; }
      if (eksikMi && v.fark >= 0) return;
      if (!eksikMi && v.fark <= 0) return;
      var ad = eksikMi ? 'Kasa Eksiği' : 'Kasa Fazlası';
      var mesaj = tarihTr(v.tarih) + ' · ' + ks.ad + ' için ' + paraFormat(tutar) + ' tutarında nakit "' + ad + '" kaydı eklensin mi? (Sayım: ' + paraFormat(v.sayimToplam) + ' / Sistem: ' + paraFormat(v.kasaTutar) + ')';
      showConfirm(ad + ' İşle', mesaj, ad + ' Kaydet', function () {
        var kul = aktifKul();
        var notTxt = (v.st.not || '').trim();
        var aciklama = (notTxt ? notTxt + ' · ' : '') + 'Nakit sayım farkı (Sayım: ' + paraFormat(v.sayimToplam) + ' / Sistem: ' + paraFormat(v.kasaTutar) + ')';
        data.kayitlar.unshift({
          id: Date.now(),
          kasaId: ks.id,
          tarih: v.tarih,
          tur: eksikMi ? 'gider' : 'gelir',
          ad: ad,
          banka: '',
          aciklama: aciklama,
          tutar: tutar,
          fotolar: [],
          kutular: { s: false, m: false, k: false },
          olusturanId: kul.id,
          olusturanAd: kul.ad
        });
        save();
        render();
        toast(ad + ' (' + paraFormat(tutar) + ') işlendi. Kasa Mutabık.');
      });
    }

    var eksikBtn = document.getElementById('kkEksikBtn');
    if (eksikBtn) eksikBtn.onclick = function () { farkIsle(true); };
    var fazlaBtn = document.getElementById('kkFazlaBtn');
    if (fazlaBtn) fazlaBtn.onclick = function () { farkIsle(false); };

    var kapatBtn = document.getElementById('kkKapatBtn');
    if (kapatBtn) kapatBtn.onclick = function () {
      var v = kapanisVerisiHesapla(ks, ui.tarih || bugunIso());
      var uyari = (!v.sayimGirildi && Math.abs(v.kasaTutar) > 0.004)
        ? 'Henüz nakit para sayımı girmediniz. Yine de kasayı kapatmak istiyor musunuz?'
        : (Math.abs(v.fark) >= 0.005
            ? 'Kasada ' + paraFormat(Math.abs(v.fark)) + ' ' + (v.fark < 0 ? 'eksik' : 'fazla') + ' görünüyor. Farkı işlemeden kapatmak istiyor musunuz?'
            : tarihTr(v.tarih) + ' · ' + ks.ad + ' kasa mutabık (' + paraFormat(v.sayimToplam) + '). Kasa kapatılsın ve rapor açılsın mı?');
      showConfirm('Kasayı Kapat', uyari, 'Kasayı Kapat', function () {
        var kul = aktifKul();
        var st = kkKayitOku(ks.id, v.tarih);
        st.closedAt = new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        st.closedBy = kul ? kul.ad : '';
        st.closedSayim = v.sayimToplam;
        st.closedKasa = v.kasaTutar;
        st.closedFark = v.fark;
        kkKayitYaz(ks.id, v.tarih, st);
        var dokumOzetParca = v.dokum.filter(function (d) { return d.adet > 0 && d.tutar > 0; }).map(function (d) {
          return d.etiket + '×' + d.adet;
        }).join(', ');
        var notParca = (st.not || '').trim();
        var kapanisAcikParcalar = [
          v.durumExcel,
          'Sayım: ' + paraFormat(v.sayimToplam) + ' / Sistem: ' + paraFormat(v.kasaTutar)
        ];
        if (dokumOzetParca) kapanisAcikParcalar.push('Döküm: ' + dokumOzetParca);
        if (notParca) kapanisAcikParcalar.push('Not: ' + notParca);
        data.kayitlar.unshift({
          id: Date.now(),
          kasaId: ks.id,
          tarih: v.tarih,
          tur: 'transfer',
          ad: 'Kasa Kapanış',
          banka: '',
          aciklama: kapanisAcikParcalar.join(' · '),
          tutar: Number(v.sayimToplam.toFixed(2)),
          fotolar: [],
          kutular: { s: false, m: false, k: false },
          olusturanId: kul.id,
          olusturanAd: kul.ad
        });
        save();
        render();
        toast(ks.ad + ' kapatıldı ve Kayıtlar\'a not düşüldü (' + tarihTr(v.tarih) + ').');
        kapanisA4YazdirAc(ks, v.tarih);
      });
    };

    var sifirlaBtn = document.getElementById('kkSifirlaBtn');
    if (sifirlaBtn) sifirlaBtn.onclick = function () {
      var st = kkKayitOku(ks.id, ui.tarih || bugunIso());
      st.sayim = {};
      kkKayitYaz(ks.id, ui.tarih || bugunIso(), st);
      panel.querySelectorAll('[data-kupur]').forEach(function (inp) { inp.value = ''; });
      guncelleCanli();
      toast('Para sayımı sıfırlandı.');
    };
    var excelBtn = document.getElementById('kkExcelBtn');
    if (excelBtn) excelBtn.onclick = function () { kapanisExcelIndir(ks, ui.tarih || bugunIso()); };
    var printBtn = document.getElementById('kkPrintBtn');
    if (printBtn) printBtn.onclick = function () { kapanisA4YazdirAc(ks, ui.tarih || bugunIso()); };
  }

  function renderIslem() {
    var ks = aktifKasa();
    var yon = isYonetici();
    var kGor = kutuGorunurluk();
    var kAdet = (kGor.s ? 1 : 0) + (kGor.m ? 1 : 0) + (kGor.k ? 1 : 0);
    var kutuAcik = kAdet > 0;

    // İşlem Formu
    var availOps = getAvailOps();
    var availCats = CATEGORIES.filter(function (c) {
      return availOps.some(function (o) { return o.cat === c.key; });
    });

    var formHtml = '';
    if (!availOps.length) {
      formHtml = '<div class="form-kutu"><div class="duzenle-uyari" style="margin:0;">Bu kullanıcı rolü için aktif işlem türü bulunmuyor. Yönetici, Ayarlar &gt; Sekme &amp; İşlem Yetkileri bölümünden istediğiniz işlemleri açabilir.</div></div>';
    } else {
      if (!availCats.some(function (c) { return c.key === ui.kat; })) ui.kat = availCats[0].key;
      var catOps = availOps.filter(function (o) { return o.cat === ui.kat; });
      var curOp = availOps.find(function (o) { return o.id === ui.opId; }) || catOps[0];
      ui.opId = curOp.id;

      var catHtml = availCats.map(function (c) {
        return '<button type="button" class="grup-baslik grup-' + c.key + (ui.kat === c.key ? ' acik' : '') + '" data-kat="' + c.key + '"><span class="kat-uzun">' + c.label + '</span><span class="kat-kisa">' + c.short + '</span></button>';
      }).join('');

      var subHtml = catOps.map(function (o) {
        return '<button type="button" class="kalem-btn tema-' + o.cat + (curOp.id === o.id ? ' aktif' : '') + '" data-op="' + o.id + '">' + o.btn + '</button>';
      }).join('');

      var duzeltMod = curOp.id === 'banka-bakiye-duzelt';
      var bankaOpt = DEFAULT_BANKS.map(function (b) {
        var lbl = duzeltMod ? (b + ' (' + paraFormat(bankaHesaplananBakiye(b, ui.duzId || null)) + ')') : b;
        return '<option value="' + esc(b) + '">' + esc(lbl) + '</option>';
      }).join('');
      var hesapHtml = '';
      if (curOp.bank === 'kasa') {
        var trfGonderOk = kulTransferGondermeYetkili();
        var erisKasaIds = erisilebilirKasalar().map(function (r) { return r.id; });
        var aliciKasalar = transferAlabilirKasalar();
        var gonderenSecenekKasalar = trfGonderOk
          ? transferTumGonderebilirKasalar()
          : (ui.hedefKasa ? transferGonderebilirKasalar(ui.hedefKasa) : []);
        if (!aliciKasalar.some(function (r) { return r.id === ui.hedefKasa; })) {
          var pref = trfGonderOk
            ? (aliciKasalar.find(function (r) { return r.id !== ks.id; }) || aliciKasalar[0])
            : (aliciKasalar.find(function (r) { return r.id === ks.id; }) || aliciKasalar[0]);
          ui.hedefKasa = pref ? pref.id : '';
        }
        if (!transferCiftiGecerliMi(ui.kaynakKasa, ui.hedefKasa)) {
          var uyumluGonderenler = ui.hedefKasa ? transferGonderebilirKasalar(ui.hedefKasa) : [];
          if (uyumluGonderenler.length) {
            ui.kaynakKasa = (trfGonderOk && uyumluGonderenler.some(function (r) { return r.id === ks.id; }))
              ? ks.id
              : uyumluGonderenler[0].id;
          } else {
            ui.kaynakKasa = '';
          }
        }
        if (!trfGonderOk) {
          gonderenSecenekKasalar = ui.hedefKasa ? transferGonderebilirKasalar(ui.hedefKasa) : [];
        }
        hesapHtml =
          '<select id="fKaynakKasa" class="kaynak-kasa" title="Gönderen Kasa">' +
            gonderenSecenekKasalar.map(function (r) {
              var bakiyeGoster = kulTumKasalarYetkili() || erisKasaIds.indexOf(r.id) !== -1;
              return '<option value="' + esc(r.id) + '"' + (ui.kaynakKasa === r.id ? ' selected' : '') + '>Gönderen: ' + esc(r.ad) + (bakiyeGoster ? ' (' + paraFormat(kasaNakitBakiye(r)) + ')' : '') + '</option>';
            }).join('') +
          '</select>' +
          '<select id="fHedefKasa" class="hedef-banka" title="Alıcı Kasa">' +
            aliciKasalar.map(function (r) { return '<option value="' + esc(r.id) + '"' + (ui.hedefKasa === r.id ? ' selected' : '') + '>Alıcı: ' + esc(r.ad) + '</option>'; }).join('') +
          '</select>';
      } else {
        var ilk = curOp.bank === 'hayir' ? '-- Kasa (Nakit) --' : (curOp.bank === 'opsiyonel' ? '-- Portföy / Elden --' : (curOp.bank === 'cift' ? '-- Çıkan Banka --' : (curOp.cat === 'kredi' ? '-- Kart / Banka Seçiniz --' : '-- Banka Seçiniz --')));
        hesapHtml = '<select id="fBanka" class="' + (curOp.bank !== 'hayir' ? 'aktif-banka' : '') + '"' + (curOp.bank === 'hayir' ? ' disabled' : '') + '><option value="">' + ilk + '</option>' + bankaOpt + '</select>';
        if (curOp.bank === 'cift') {
          hesapHtml += '<select id="fHedefBanka" class="hedef-banka"><option value="">-- Hedef Banka --</option>' + bankaOpt + '</select>';
        }
      }

      var fotoThumbs = ui.fotolar.map(function (src, i) {
        var guvSrc = safeImgSrc(src);
        if (!guvSrc) return '';
        return '<span class="foto-thumb-wrap"><img src="' + esc(guvSrc) + '" alt="Eklenen fotoğraf ' + (i + 1) + '" class="foto-thumb" data-zoom="' + esc(guvSrc) + '"><button type="button" class="foto-sil-x" data-rmf="' + i + '" aria-label="Fotoğrafı kaldır">×</button></span>';
      }).join('');
      var fotoOnizlemeHtml = (fotoThumbs || ui.fotoYukleniyor > 0) ? (
        '<div class="foto-onizleme-satir">' +
          '<span class="foto-onizleme-baslik">' +
            (ui.fotoYukleniyor > 0 ? 'Fotoğraf hazırlanıyor...' : ('Eklenen Fotoğraflar (' + ui.fotolar.length + '/10) · Büyütmek için dokunun')) +
          '</span>' +
          '<div class="foto-onizleme-liste">' + fotoThumbs + '</div>' +
        '</div>'
      ) : '';

      var duzBanner = ui.duzId ? '<div class="duzenle-uyari"><span>DÜZENLEME MODU: #' + ui.duzId + ' kaydını güncelliyorsunuz.</span><button type="button" id="duzIptalBtn" style="background:#fff; border:1px solid #93b8df; border-radius:5px; padding:4px 10px; cursor:pointer; font-weight:600; color:#1558a8;">İptal Et</button></div>' : '';
      var yetkiYokUyari = (ks.id === '__none__')
        ? '<div class="duzenle-uyari" style="background:#fdf3f2; color:#b92b27; border-color:#ecc6c5;">Henüz size atanmış aktif bir kasa yok. Yöneticinizden Ayarlar &gt; Kasaları Yönet kısmından kasa yetkisi isteyin.</div>'
        : '';
      var hedefIslem = islemHedefKasa();
      var kasaSabitUyari = (!ui.duzId && curOp.bank !== 'kasa' && kulIslemKasaKilitli() && hedefIslem && hedefIslem.id !== '__none__' && hedefIslem.id !== ks.id)
        ? '<div style="margin-bottom:8px; padding:6px 10px; background:#e8f2fd; border:1px solid #b7d4ef; border-radius:6px; font-size:12px; color:#1558a8; font-weight:600;">İşlem yetkiniz gereği bu kayıt <strong>' + esc(hedefIslem.ad) + '</strong> kasasına işlenecektir.</div>'
        : '';
      var transferKuralUyari = (curOp.bank === 'kasa')
        ? '<div style="margin-bottom:8px; padding:6px 10px; background:#eef5fc; border:1px solid #bfd7ef; border-radius:6px; font-size:12px; color:#1558a8; font-weight:600;">' +
            (kulTransferGondermeYetkili()
              ? 'Yetkili olduğunuz kasadan <strong>diğer kasalara transfer gönderebilir</strong> veya diğer kasalardan yetkili kasanıza transfer alabilirsiniz.'
              : 'Kasa transferini yalnızca <strong>Alıcı Kasa</strong> başlatabilir.') +
            (!anaKasaYetkili() ? ' (Ana Kasa yetkiniz olmadığı için Ana Kasa ile transfer yapılamaz.)' : '') +
          '</div>'
        : '';
      var krediAciklamaMap = {
        'kk-nakit-cekim': 'Nakit avans çekimi: Kredi kartı borcu artar, kasa nakdi artar.',
        'kk-nakit-yatirma': 'Kasadan karta nakit yatırma: Kredi kartı borcu azalır, kasa nakdi azalır.',
        'kk-kredi-kullanim': 'Kredi kartından kredi kullanımı: Kredi kartı borcu artar, seçili banka hesabı artar.',
        'kk-hesaptan-odeme': 'Banka hesabından kart ödemesi: Kredi kartı borcu azalır, seçili banka hesabı azalır.',
        'visa-odeme': 'Visa ödemesi: Seçili bankanın kredi kartı borcu artar.',
        'visa-gider': 'Visa gider: Seçili bankanın kredi kartı borcu artar.'
      };
      var krediEtkiUyari = krediAciklamaMap[curOp.id]
        ? '<div class="kredi-etki-uyari">' + esc(krediAciklamaMap[curOp.id]) + '</div>'
        : '';
      var cariBilgiHtml = '<div id="fCariBakiyeBilgi">' + cariIpucuHtml(ui.aciklama) + '</div>';

      formHtml = (ui.kat === 'kapanis' && !ui.duzId)
        ? (
          '<div class="form-kutu">' +
            yetkiYokUyari +
            '<div class="form-etiket">1. İşlem Türünü Seçin</div>' +
            '<div class="islem-gruplari-grid">' + catHtml + '</div>' +
            '<div id="kasaKapanisPanel">' + kasaKapanisPanelHtml(ks) + '</div>' +
          '</div>'
        )
        : (
          '<form id="islemForm" autocomplete="off" class="form-kutu' + (ui.duzId ? ' duzenleme-modu' : '') + '">' +
            duzBanner + yetkiYokUyari +
            '<div class="form-etiket">1. İşlem Türünü Seçin</div>' +
            '<div class="islem-gruplari-grid">' + catHtml + '</div>' +
            '<div class="kalem-butonlari">' + subHtml + '</div>' +
            '<div class="adim2-kutu tema-' + curOp.cat + '">' +
              '<div class="adim2-ust">' +
                '<span class="form-etiket" style="margin:0;">' + (duzeltMod ? '2. Tarih, Banka ve Güncel Banka Bakiyesini Girin' : '2. Tarih, Banka, Açıklama ve Tutar Girin') + '</span>' +
                '<span class="secili-islem-rozet">' + esc(curOp.name) + '</span>' +
              '</div>' +
              kasaSabitUyari + transferKuralUyari + krediEtkiUyari +
              '<div class="giris-satiri">' +
                '<div class="tarih-banka-grup">' +
                  '<input type="date" id="fTarih" value="' + esc(ui.tarih) + '">' +
                  hesapHtml +
                '</div>' +
                '<div class="ac-wrap"><input type="text" id="fAciklama" value="' + esc(ui.aciklama) + '" autocomplete="off" placeholder="' + (duzeltMod ? 'İsim / Banka notu (opsiyonel)...' : 'İsim / Cari (min 3 harf)...') + '"><ul id="fAciklamaAc" class="ac-list" style="display:none;"></ul></div>' +
                '<input type="text" id="fAciklamaNot" class="aciklama-not-inp" value="' + esc(ui.aciklamaNot || '') + '" autocomplete="off" placeholder="' + (duzeltMod ? 'Ek açıklama (opsiyonel)...' : 'Açıklama / Not (opsiyonel)...') + '">' +
                '<input type="text" id="fTutar" style="width:' + (duzeltMod ? '175px' : '135px') + '; font-weight:bold; text-align:right;" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" value="' + esc(ui.tutar) + '" placeholder="' + (duzeltMod ? 'Güncel Bakiye' : 'Tutar') + '">' +
                '<div class="satir-ici-makbuz">' +
                  '<label class="foto-sec-btn" title="Kamera">' + (ui.fotolar.length ? ('Kamera (' + ui.fotolar.length + '/10)') : 'Kamera') + '<input type="file" id="fCamInp" accept="image/*" capture="environment" style="display:none;"></label>' +
                  '<label class="foto-sec-btn yesil" title="Dekont Seç">Dekont<input type="file" id="fGalInp" accept="image/*" multiple style="display:none;"></label>' +
                '</div>' +
                '<div class="form-aksiyon-grup">' +
                  '<button type="submit" class="kaydet-btn">' + (ui.duzId ? 'GÜNCELLE' : 'KAYDET') + '</button>' +
                  '<button type="button" class="kaydet-yazdir-btn" id="kaydetYazdirBtn" title="Kaydet ve Yazdır">Yazdır</button>' +
                '</div>' +
              '</div>' +
              fotoOnizlemeHtml +
              cariBilgiHtml +
              (duzeltMod ? '<div id="bakiyeDuzeltPanel" class="bakiye-duzelt-panel">' + bakiyeDuzeltPanelHtml() + '</div>' : '') +
              (ui.hata ? '<div style="margin-top:8px; font-size:12.5px; font-weight:600; color:#b92b27;">' + esc(ui.hata) + '</div>' : '') +
            '</div>' +
          '</form>'
        );
    }

    var todayIso = bugunIso();
    var liste = data.kayitlar.filter(function (k) {
      if (k.kasaId !== ks.id || k.teslimEdildi) return false;
      if (ks.tur === 'ana' && k.tarih !== todayIso) return false;
      if (!yon && !kulTumKasalarYetkili() && k.olusturanId !== aktifKul().id) return false;
      if (kGor.s && ui.sadeceIslenmeyen && k.kutular && k.kutular.s) return false;
      return true;
    });

    var devirGeriBanner = '';
    var devredilenTum = [];
    if (yon && ks.tur === 'saha') {
      devredilenTum = data.kayitlar.filter(function (k) {
        return k.kasaId === ks.id && k.teslimEdildi && !transferMi(k);
      });
      var geriAlinabilir = devredilenTum.filter(function (k) { return !kayitAktifDevirdeMi(k); });
      if (geriAlinabilir.length) {
        var geriNakit = geriAlinabilir.reduce(function (s, k) { return s + nakitEtkisi(k); }, 0);
        if (Math.abs(geriNakit) > 0.001) {
          devirGeriBanner = '<div class="ana-kasa-uyari" style="background:#eef5fc; color:#0e2239; border-color:#b7d4ef; margin-top:8px;">' +
            '<span>Bu kasada devir kaydı silinmiş <strong>' + geriAlinabilir.length + ' adet</strong> işlem (' + paraFormat(geriNakit) + ') bulunuyor.</span>' +
            '<button type="button" id="devirGeriAlBtn" style="background:#1565c0; color:#fff; border:none; border-radius:6px; padding:5px 11px; cursor:pointer; font-weight:bold;">İşlemleri Kasaya Geri Getir</button>' +
          '</div>';
        }
      }
    }

    var kutuKontrolHtml = (kutuAcik && (kGor.s || isYonetici()))
      ? ('<span class="islemler-kutu-kontroller">' +
          (kGor.s ? '<button type="button" id="filtreBtn" class="' + (ui.sadeceIslenmeyen ? 'filtre-aktif' : '') + '">' + (ui.sadeceIslenmeyen ? 'Tümünü Göster' : 'Sadece İşlenmeyenler') + '</button>' : '') +
          (isYonetici() ? '<button type="button" id="kutuAcKapatBtn" class="aktif-btn">' + kutuBaslik(kGor) + ': Açık (Gizle)</button>' : '') +
        '</span>')
      : '';

    var listeBar =
      '<div class="islemler-ust-bar">' +
        '<strong style="font-size:13.5px;">' + esc(ks.ad) + (ks.tur === 'ana' ? ' · Bugünün İşlemleri' : ' İşlemleri') + ' (' + liste.length + ')</strong>' +
        '<div style="display:flex; gap:6px; flex-wrap:wrap;">' +
          (isKulOpEnabled(aktifKul(), 'kasa-transferi') && ks.tur === 'saha' && devredilenTum.length ? '<button type="button" id="devredilenGorBtn">Devredilenler (' + devredilenTum.length + ')</button>' : '') +
          kutuKontrolHtml +
        '</div>' +
      '</div>';

    var gosterilenIslem = liste.slice(0, ui.islemLimit || SAYFA_BOYUTU);
    return formHtml + devirGeriBanner + listeBar + tabloHtml(gosterilenIslem, {
      bos: ks.tur === 'ana' ? 'Bugün için henüz işlem bulunmuyor. Geçmiş günleri Kayıtlar sekmesinde görebilirsiniz.' : 'Bu kasada henüz aktif işlem yok.'
    }) + dahaFazlaBarHtml(gosterilenIslem.length, liste.length, 'islem');
  }

  function bilgiVeriHesapla() {
    var eris = erisilebilirKasalar();
    var erisIds = eris.map(function (r) { return r.id; });
    var mobilMi = isBilgiMobil();
    var donem = ui.bilgiDonem || (mobilMi ? 'gun' : 'aktif');
    if (mobilMi && donem === 'aktif') {
      donem = 'gun';
      ui.bilgiDonem = 'gun';
    }
    var aralik = donemTarihAraligi(donem === 'aktif' || donem === 'aralik' ? 'tumu' : donem);
    if (donem === 'aralik') {
      aralik = { bas: ui.bilgiBas || '', bit: ui.bilgiBit || '' };
    }
    var donemEtiketMap = {
      aktif: 'Aktif Dönem (Devir Sonrası)',
      gun: 'Gün',
      hafta: 'Hafta (Pzt - Bugün)',
      ay: 'Ay (Ay Başı - Bugün)',
      yil: 'Yıl (Yıl Başı - Bugün)',
      aralik: (aralik.bas || aralik.bit) ? ((aralik.bas ? tarihTr(aralik.bas) : '...') + ' - ' + (aralik.bit ? tarihTr(aralik.bit) : '...')) : 'Tarih'
    };
    var donemEtiket = donemEtiketMap[donem] || 'Gün';

    // Seçilen dönemde işlemi olan kasaları tespit et
    var kasaAktifMap = {};
    data.kayitlar.forEach(function (k) {
      if (erisIds.indexOf(k.kasaId) === -1) return;
      if (donem === 'aktif') {
        if (k.teslimEdildi) return;
      } else {
        if (aralik.bas && k.tarih < aralik.bas) return;
        if (aralik.bit && k.tarih > aralik.bit) return;
      }
      var hasVal = Math.abs(Number(k.tutar) || 0) >= 0.005 ||
        Math.abs(nakitEtkisi(k)) >= 0.005 ||
        Math.abs(krediKartiBorcEtkisi(k)) >= 0.005;
      if (hasVal) kasaAktifMap[k.kasaId] = true;
    });

    var gosterilenKasalar = eris.filter(function (r) { return !!kasaAktifMap[r.id]; });
    var gosterilenIds = gosterilenKasalar.map(function (r) { return r.id; });
    var coklu = gosterilenKasalar.length > 1;
    var secKasa = ui.bilgiKasa;
    if (!gosterilenKasalar.length) {
      secKasa = '__none_period__';
    } else if (secKasa === 'hepsi') {
      if (!coklu) secKasa = gosterilenKasalar[0].id;
    } else if (!secKasa || gosterilenIds.indexOf(secKasa) === -1) {
      var akt = aktifKasa();
      if (akt && akt.id !== '__none__' && gosterilenIds.indexOf(akt.id) !== -1) {
        secKasa = akt.id;
      } else {
        secKasa = coklu ? 'hepsi' : gosterilenKasalar[0].id;
      }
    }
    if (gosterilenKasalar.length) {
      ui.bilgiKasa = secKasa;
    }

    var hedefIds = secKasa === 'hepsi' ? gosterilenIds : (secKasa === '__none_period__' || secKasa === '__none__' ? [] : [secKasa]);
    var seciliAd = secKasa === 'hepsi' ? 'Bütün Kasalar' : (secKasa === '__none_period__' ? 'İşlem Yok' : kasaAd(secKasa));

    var nakitList = [];
    var aktifNakitList = [];
    var kasaNakit = 0;
    var aktifKasaNakit = 0;
    var krediList = [];
    var krediBorc = 0;
    var krediBorcAktif = 0;
    var krediBankaMap = {};
    var krediOpMap = {};
    var gruplar = {
      tahsilat: { key: 'tahsilat', label: 'TAHSİLAT', top: 0, adet: 0, opMap: {}, sira: OPERATIONS.filter(function (o) { return o.cat === 'tahsilat'; }).map(function (o) { return o.name; }) },
      gider: { key: 'gider', label: 'GİDER', top: 0, adet: 0, opMap: {}, sira: OPERATIONS.filter(function (o) { return o.cat === 'gider'; }).map(function (o) { return o.name; }) },
      odeme: { key: 'odeme', label: 'ÖDEME', top: 0, adet: 0, opMap: {}, sira: OPERATIONS.filter(function (o) { return o.cat === 'odeme'; }).map(function (o) { return o.name; }) }
    };
    ['tahsilat', 'gider', 'odeme'].forEach(function (gk) {
      gruplar[gk].sira.forEach(function (opAd) {
        gruplar[gk].opMap[opAd] = { ad: opAd, top: 0, adet: 0 };
      });
    });

    var krediOpSira = [
      'Kart Nakit Çekim',
      'Kart Nakit Yatırma',
      'Kart Kredi Kullanım',
      'Kart Hesaptan Ödeme',
      'Visa Ödeme',
      'Visa Gider'
    ];
    krediOpSira.forEach(function (opAd) {
      krediOpMap[opAd] = { ad: opAd, etki: 0, adet: 0 };
    });

    data.kayitlar.forEach(function (k) {
      if (hedefIds.indexOf(k.kasaId) === -1) return;
      var neAktif = nakitEtkisi(k);
      if (!k.teslimEdildi && neAktif !== 0) {
        aktifKasaNakit += neAktif;
        aktifNakitList.push(k);
      }
      var kkEtki = krediKartiBorcEtkisi(k);
      if (kkEtki !== 0) {
        krediBorcAktif += kkEtki;
        if (donem === 'aktif' || ((!aralik.bas || k.tarih >= aralik.bas) && (!aralik.bit || k.tarih <= aralik.bit))) {
          krediBorc += kkEtki;
          krediList.push(k);
          var kkOpAd = k.ad || 'Diğer';
          if (!krediOpMap[kkOpAd]) krediOpMap[kkOpAd] = { ad: kkOpAd, etki: 0, adet: 0 };
          krediOpMap[kkOpAd].etki += kkEtki;
          krediOpMap[kkOpAd].adet += 1;
          var bkAd = k.banka || 'Banka Belirtilmemiş';
          if (!krediBankaMap[bkAd]) krediBankaMap[bkAd] = { ad: bkAd, borc: 0, list: [] };
          krediBankaMap[bkAd].borc += kkEtki;
          krediBankaMap[bkAd].list.push(k);
        }
      }
      if (donem === 'aktif') {
        if (k.teslimEdildi) return;
      } else {
        if (aralik.bas && k.tarih < aralik.bas) return;
        if (aralik.bit && k.tarih > aralik.bit) return;
      }
      var ne = nakitEtkisi(k);
      if (ne !== 0) {
        kasaNakit += ne;
        nakitList.push(k);
      }
      var tut = Number(k.tutar) || 0;
      var gKey = k.tur === 'gelir' ? 'tahsilat' : (k.tur === 'gider' ? 'gider' : (k.tur === 'odeme' ? 'odeme' : ''));
      if (gKey && gruplar[gKey]) {
        var g = gruplar[gKey];
        var ad = k.ad || 'Diğer';
        if (!g.opMap[ad]) g.opMap[ad] = { ad: ad, top: 0, adet: 0 };
        g.opMap[ad].top += tut;
        g.opMap[ad].adet += 1;
        g.top += tut;
        g.adet += 1;
      }
    });

    var krediBankalar = Object.keys(krediBankaMap).map(function (bn) { return krediBankaMap[bn]; }).sort(function (a, b) {
      return Math.abs(b.borc) - Math.abs(a.borc);
    });
    var krediOpList = Object.keys(krediOpMap).map(function (opAd) { return krediOpMap[opAd]; }).filter(function (it) {
      return krediOpSira.indexOf(it.ad) !== -1 || it.adet > 0;
    }).sort(function (a, b) {
      var ia = krediOpSira.indexOf(a.ad);
      var ib = krediOpSira.indexOf(b.ad);
      if (ia === -1 && ib === -1) return a.ad.localeCompare(b.ad, 'tr');
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    return {
      eris: eris,
      gosterilenKasalar: gosterilenKasalar,
      coklu: coklu,
      mobilMi: mobilMi,
      secKasa: secKasa,
      seciliAd: seciliAd,
      donem: donem,
      donemEtiket: donemEtiket,
      aralik: aralik,
      kasaNakit: kasaNakit,
      aktifKasaNakit: aktifKasaNakit,
      nakitList: nakitList,
      aktifNakitList: aktifNakitList,
      gruplar: gruplar,
      krediBorc: krediBorc,
      krediBorcAktif: krediBorcAktif,
      krediList: krediList,
      krediBankalar: krediBankalar,
      krediBankaMap: krediBankaMap,
      krediOpList: krediOpList
    };
  }

  function bilgiPanelHtml(v) {
    v = v || bilgiVeriHesapla();
    if (!v.eris.length) {
      return '<div class="bilgi-panel"><div style="font-size:13.5px; color:#b42b27; font-weight:600;">Henüz size atanmış aktif bir kasa bulunmuyor.</div></div>';
    }
    var acikMap = ui.bilgiAcikGruplar || {};

    var tumDonemler = [
      { key: 'aktif', label: 'Aktif Dönem' },
      { key: 'gun', label: 'Gün' },
      { key: 'hafta', label: 'Hafta' },
      { key: 'ay', label: 'Ay' },
      { key: 'yil', label: 'Yıl' },
      { key: 'aralik', label: 'Tarih' }
    ];
    var donemler = v.mobilMi
      ? tumDonemler.filter(function (d) { return d.key !== 'aktif'; })
      : tumDonemler;
    var donemBtns = donemler.map(function (d) {
      return '<button type="button" class="bilgi-btn donem' + (v.donem === d.key ? ' aktif' : '') + '" data-bilgi-donem="' + d.key + '">' + d.label + '</button>';
    }).join('');
    var tarihHtml = v.donem === 'aralik'
      ? '<span class="bilgi-tarih-wrap"><input type="date" id="bilgiBasInp" value="' + esc(v.aralik.bas || '') + '"><span>-</span><input type="date" id="bilgiBitInp" value="' + esc(v.aralik.bit || '') + '"></span>'
      : '';

    var kasaBtns = '';
    if (v.gosterilenKasalar.length) {
      if (v.coklu) {
        kasaBtns += '<button type="button" class="bilgi-btn' + (v.secKasa === 'hepsi' ? ' aktif' : '') + '" data-bilgi-kasa="hepsi">Bütün Kasalar</button>';
      }
      v.gosterilenKasalar.forEach(function (r) {
        kasaBtns += '<button type="button" class="bilgi-btn' + (v.secKasa === r.id ? ' aktif' : '') + '" data-bilgi-kasa="' + esc(r.id) + '">' + esc(r.ad) + '</button>';
      });
    }

    if (!v.gosterilenKasalar.length) {
      return '<div class="bilgi-panel">' +
        '<div class="bilgi-bar donem-bar-oz">' + donemBtns + tarihHtml + '</div>' +
        '<div class="bilgi-akordeon-bos">Bu dönemde işlem yapılan kasa bulunmuyor.</div>' +
      '</div>';
    }

    var heroBaslik = 'Kasada Kalan Nakit';
    var heroAlt = v.seciliAd + ' · Güncel kasa nakit durumu' + (v.donem !== 'aktif' ? (' · ' + v.donemEtiket + ' net: ' + paraFormat(v.kasaNakit)) : '');

    function grupAkordeonHtml(gKey, valCls) {
      var g = v.gruplar[gKey];
      var keys = Object.keys(g.opMap).sort(function (a, b) {
        var ia = g.sira.indexOf(a);
        var ib = g.sira.indexOf(b);
        if (ia === -1 && ib === -1) return a.localeCompare(b, 'tr');
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
      var doluKeys = keys.filter(function (opAd) {
        return Math.abs(g.opMap[opAd].top) >= 0.005;
      });
      if (Math.abs(g.top) < 0.005 && !doluKeys.length) return '';
      var acik = !!acikMap[gKey];
      var icerikHtml = '';
      if (acik) {
        icerikHtml = '<div class="bilgi-akordeon-icerik">' +
          doluKeys.map(function (opAd) {
            var it = g.opMap[opAd];
            return '<div class="bilgi-akordeon-satir">' +
              '<span><span class="bilgi-akordeon-satir-ad">' + esc(it.ad) + '</span><span class="bilgi-akordeon-satir-adet">(' + it.adet + ')</span></span>' +
              '<span class="bilgi-akordeon-satir-tutar ' + valCls + '">' + paraFormat(it.top) + '</span>' +
            '</div>';
          }).join('') +
        '</div>';
      }
      return '<div class="bilgi-akordeon-kart tip-' + gKey + (acik ? ' acik' : '') + '">' +
        '<button type="button" class="bilgi-akordeon-bas" data-bilgi-grup="' + gKey + '" aria-expanded="' + (acik ? 'true' : 'false') + '">' +
          '<span class="bilgi-akordeon-sol">' +
            '<span class="bilgi-akordeon-ad">' + esc(g.label) + '</span>' +
            '<span class="bilgi-akordeon-alt">' + g.adet + ' işlem · ' + (acik ? 'Kapatmak için tıklayın' : 'Detay için tıklayın') + '</span>' +
          '</span>' +
          '<span class="bilgi-akordeon-sag">' +
            '<span class="bilgi-akordeon-deger">' + paraFormat(g.top) + '</span>' +
            '<span class="bilgi-akordeon-ok">' + (acik ? '▾' : '▸') + '</span>' +
          '</span>' +
        '</button>' +
        icerikHtml +
      '</div>';
    }

    var doluKrediOps = v.krediOpList.filter(function (it) {
      return Math.abs(it.etki) >= 0.005;
    });
    var doluKrediBankalar = v.krediBankalar.filter(function (b) {
      return Math.abs(b.borc) >= 0.005;
    });
    var krediAkordeonHtml = '';
    if (Math.abs(v.krediBorc) >= 0.005 || doluKrediOps.length || doluKrediBankalar.length) {
      var krediAcik = !!acikMap.kredi;
      var krediAlt = v.donem === 'aktif'
        ? (v.krediList.length + ' hareket · ' + (krediAcik ? 'Kapatmak için tıklayın' : 'Detay için tıklayın'))
        : (v.donemEtiket + ' net · Güncel borç: ' + paraFormat(v.krediBorcAktif) + ' · ' + (krediAcik ? 'Kapat' : 'Detay'));
      var krediDegerTxt = (v.krediBorc < -0.004 ? '- ' : '') + paraFormat(Math.abs(v.krediBorc));
      var krediIcerik = '';
      if (krediAcik) {
        var opSatirlar = doluKrediOps.length ? (
          '<div class="bilgi-akordeon-alt-baslik">İşlem Türlerine Göre (+ borç artar, - borç azalır)</div>' +
          doluKrediOps.map(function (it) {
            var s = it.etki > 0.004 ? '+ ' : '- ';
            var cls = it.etki > 0.004 ? 'eksi' : 'arti';
            return '<div class="bilgi-akordeon-satir">' +
              '<span><span class="bilgi-akordeon-satir-ad">' + esc(it.ad) + '</span><span class="bilgi-akordeon-satir-adet">(' + it.adet + ')</span></span>' +
              '<span class="bilgi-akordeon-satir-tutar ' + cls + '">' + s + paraFormat(Math.abs(it.etki)) + '</span>' +
            '</div>';
          }).join('')
        ) : '';
        var bankaSatirlar = doluKrediBankalar.length ? (
          '<div class="bilgi-akordeon-alt-baslik">Banka Bazında Kart Borcu</div>' +
          doluKrediBankalar.map(function (b) {
            var s = b.borc < -0.004 ? '- ' : '';
            var cls = b.borc < 0 ? 'arti' : 'eksi';
            return '<div class="bilgi-akordeon-satir">' +
              '<span><span class="bilgi-akordeon-satir-ad">' + esc(b.ad) + '</span><span class="bilgi-akordeon-satir-adet">(' + b.list.length + ')</span></span>' +
              '<span class="bilgi-akordeon-satir-tutar ' + cls + '">' + s + paraFormat(Math.abs(b.borc)) + '</span>' +
            '</div>';
          }).join('')
        ) : '';
        krediIcerik = '<div class="bilgi-akordeon-icerik">' + (opSatirlar + bankaSatirlar) + '</div>';
      }
      krediAkordeonHtml = '<div class="bilgi-akordeon-kart tip-kredi' + (krediAcik ? ' acik' : '') + '">' +
        '<button type="button" class="bilgi-akordeon-bas" data-bilgi-grup="kredi" aria-expanded="' + (krediAcik ? 'true' : 'false') + '">' +
          '<span class="bilgi-akordeon-sol">' +
            '<span class="bilgi-akordeon-ad">KREDİ KARTLARI</span>' +
            '<span class="bilgi-akordeon-alt">' + esc(krediAlt) + '</span>' +
          '</span>' +
          '<span class="bilgi-akordeon-sag">' +
            '<span class="bilgi-akordeon-deger' + (v.krediBorc < -0.004 ? ' alacak' : '') + '">' + krediDegerTxt + '</span>' +
            '<span class="bilgi-akordeon-ok">' + (krediAcik ? '▾' : '▸') + '</span>' +
          '</span>' +
        '</button>' +
        krediIcerik +
      '</div>';
    }

    var akordeonlarHtml = grupAkordeonHtml('tahsilat', 'arti') +
      grupAkordeonHtml('gider', 'eksi') +
      grupAkordeonHtml('odeme', 'eksi') +
      krediAkordeonHtml;

    return '<div class="bilgi-panel">' +
      '<div class="bilgi-bar donem-bar-oz">' + donemBtns + tarihHtml + '</div>' +
      (kasaBtns ? '<div class="bilgi-bar">' + kasaBtns + '</div>' : '') +
      '<button type="button" class="bilgi-hero-kart' + (v.aktifKasaNakit < -0.004 ? ' negatif' : '') + '" data-bilgi-detay="__nakit__">' +
        '<div>' +
          '<div class="bilgi-hero-baslik">' + heroBaslik + '</div>' +
          '<div class="bilgi-hero-alt">' + esc(heroAlt) + ' · Detay için tıklayın</div>' +
        '</div>' +
        '<div class="bilgi-hero-deger">' + paraFormat(v.aktifKasaNakit) + '</div>' +
      '</button>' +
      (akordeonlarHtml ? '<div class="bilgi-akordeon-list">' + akordeonlarHtml + '</div>' : '') +
    '</div>';
  }

  function renderBilgiler() {
    var v = bilgiVeriHesapla();
    return bilgiPanelHtml(v);
  }

  function bilgiDetayModalAc(key) {
    var v = bilgiVeriHesapla();
    var alt = v.seciliAd + ' · ' + v.donemEtiket;
    if (key === '__nakit__') {
      var listeNakit = v.aktifNakitList || v.nakitList;
      var rows = listeNakit.slice().sort(function (a, b) {
        return b.tarih > a.tarih ? 1 : b.tarih < a.tarih ? -1 : b.id - a.id;
      }).map(function (k) {
        var ne = nakitEtkisi(k);
        var cls = ne >= 0 ? 'tutar-gelir' : 'tutar-gider';
        var s = ne >= 0 ? '+' : '-';
        var saat = kayitSaat(k);
        return '<tr><td>' + tarihTr(k.tarih) + (saat ? '<div class="kayit-saat">' + saat + '</div>' : '') + '</td>' +
          '<td><strong>' + esc(k.ad) + '</strong>' + (v.secKasa === 'hepsi' ? '<div style="font-size:11px; color:#54708f;">' + esc(kasaAd(k.kasaId)) + '</div>' : '') + '</td>' +
          '<td>' + esc(k.aciklama || '-') + '</td>' +
          '<td class="' + cls + '">' + s + ' ' + paraFormat(Math.abs(ne)) + '</td></tr>';
      }).join('') || '<tr><td colspan="4" style="text-align:center; color:#888;">Kayıt yok.</td></tr>';
      showModal(
        '<div class="modal-ust"><h2>Kasada Kalan Nakit Dökümü (' + esc(v.seciliAd) + ')</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        '<div class="tablo-sarmal" style="display:block;"><table><thead><tr><th>Tarih / Saat</th><th>İşlem</th><th>Açıklama</th><th style="text-align:right;">Nakit Etkisi</th></tr></thead><tbody>' + rows + '</tbody>' +
        '<tfoot class="arama-tfoot"><tr><td colspan="3" style="text-align:right;">NET TOPLAM (' + listeNakit.length + ' kayıt):</td><td style="text-align:right;">' + paraFormat(v.aktifKasaNakit) + '</td></tr></tfoot></table></div>'
      );
      document.getElementById('mKapat').onclick = closeModal;
      return;
    }
    if (key === '__kredi__' || key.indexOf('__kredi_banka__:') === 0) {
      var bankaSec = key.indexOf('__kredi_banka__:') === 0 ? key.slice('__kredi_banka__:'.length) : '';
      var kkList = bankaSec
        ? ((v.krediBankaMap[bankaSec] && v.krediBankaMap[bankaSec].list) || [])
        : v.krediList;
      var kkTop = bankaSec
        ? ((v.krediBankaMap[bankaSec] && v.krediBankaMap[bankaSec].borc) || 0)
        : v.krediBorc;
      var kkRows = kkList.slice().sort(function (a, b) {
        return b.tarih > a.tarih ? 1 : b.tarih < a.tarih ? -1 : b.id - a.id;
      }).map(function (k) {
        var ke = krediKartiBorcEtkisi(k);
        var cls = ke >= 0 ? 'tutar-gider' : 'tutar-gelir';
        var s = ke >= 0 ? '+ ' : '- ';
        var saat = kayitSaat(k);
        return '<tr><td>' + tarihTr(k.tarih) + (saat ? '<div class="kayit-saat">' + saat + '</div>' : '') + '</td>' +
          '<td><strong>' + esc(k.ad) + '</strong>' + (k.banka ? '<div style="font-size:11px; color:#3c3489; font-weight:600;">' + esc(k.banka) + '</div>' : '') + (v.secKasa === 'hepsi' ? '<div style="font-size:11px; color:#54708f;">' + esc(kasaAd(k.kasaId)) + '</div>' : '') + '</td>' +
          '<td>' + esc(k.aciklama || '-') + '</td>' +
          '<td class="' + cls + '">' + s + paraFormat(Math.abs(ke)) + '</td></tr>';
      }).join('') || '<tr><td colspan="4" style="text-align:center; color:#888;">Kredi kartı hareketi yok.</td></tr>';
      var baslik = bankaSec ? (bankaSec + ' · Kredi Kartı Dökümü') : 'Kredi Kartları Toplam Borç Dökümü';
      showModal(
        '<div class="modal-ust"><h2>' + esc(baslik) + ' (' + esc(alt) + ')</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        '<div style="font-size:12px; color:#47627e; margin-bottom:8px;"><strong>+</strong> işareti kredi kartı borcunu artırır (Nakit Çekim, Kredi Kullanım, Visa Ödeme, Visa Gider); <strong>-</strong> işareti borcu azaltır (Nakit Yatırma, Hesaptan Ödeme).</div>' +
        '<div class="tablo-sarmal" style="display:block;"><table><thead><tr><th>Tarih / Saat</th><th>İşlem / Kart</th><th>Açıklama</th><th style="text-align:right;">Borç Etkisi</th></tr></thead><tbody>' + kkRows + '</tbody>' +
        '<tfoot class="arama-tfoot"><tr><td colspan="3" style="text-align:right;">NET KART BORCU (' + kkList.length + ' kayıt):</td><td style="text-align:right;">' + ((kkTop < -0.004 ? '- ' : '') + paraFormat(Math.abs(kkTop))) + '</td></tr></tfoot></table></div>'
      );
      document.getElementById('mKapat').onclick = closeModal;
      return;
    }
    var item = v.kalemMap && v.kalemMap[key];
    if (!item) return;
    var tip = item.tip === 'gider' ? 'gider' : 'gelir';
    renderOzetDetayModal({ baslik: item.label + ' Dökümü', list: item.list, top: item.top }, alt, tip);
  }

  function gunSonuNakitHesapla(havuz, kasaFilter, kasaEtiket) {
    var gunDelta = {};
    var kasaGunDelta = {};
    havuz.forEach(function (k) {
      if (kasaFilter !== 'hepsi' && k.kasaId !== kasaFilter) return;
      var ne = nakitEtkisi(k);
      if (ne === 0 || !k.tarih) return;
      gunDelta[k.tarih] = (gunDelta[k.tarih] || 0) + ne;
      if (kasaFilter === 'hepsi' && k.kasaId) {
        if (!kasaGunDelta[k.kasaId]) kasaGunDelta[k.kasaId] = {};
        kasaGunDelta[k.kasaId][k.tarih] = (kasaGunDelta[k.kasaId][k.tarih] || 0) + ne;
      }
    });
    var gunler = Object.keys(gunDelta).sort();
    var map = {};
    var toplam = 0;
    gunler.forEach(function (g) {
      toplam += gunDelta[g];
      map[g] = toplam;
    });
    var kasaSeri = [];
    if (kasaFilter === 'hepsi') {
      Object.keys(kasaGunDelta).forEach(function (kid) {
        var kgd = kasaGunDelta[kid];
        var kGunler = Object.keys(kgd).sort();
        var kMap = {};
        var kTop = 0;
        kGunler.forEach(function (g) {
          kTop += kgd[g];
          kMap[g] = kTop;
        });
        kasaSeri.push({ id: kid, ad: kasaAd(kid), gunler: kGunler, map: kMap });
      });
      kasaSeri.sort(function (a, b) {
        var ia = (data.kasalar || []).findIndex(function (r) { return r.id === a.id; });
        var ib = (data.kasalar || []).findIndex(function (r) { return r.id === b.id; });
        if (ia === -1 && ib === -1) return a.ad.localeCompare(b.ad, 'tr');
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });
    }
    return { gunler: gunler, map: map, kasaEtiket: kasaEtiket, kasaFilter: kasaFilter, kasaSeri: kasaSeri };
  }

  function gunSonuNakitBul(dataObj, tarihIso) {
    if (!dataObj || !tarihIso) return 0;
    if (Object.prototype.hasOwnProperty.call(dataObj.map, tarihIso)) {
      return dataObj.map[tarihIso];
    }
    var son = 0;
    for (var i = 0; i < dataObj.gunler.length; i++) {
      var g = dataObj.gunler[i];
      if (g <= tarihIso) son = dataObj.map[g];
      else break;
    }
    return son;
  }

  function gunSonuKasaChipleriHtml(dataObj, tarihIso) {
    if (!dataObj || dataObj.kasaFilter !== 'hepsi' || !dataObj.kasaSeri || !dataObj.kasaSeri.length) return '';
    var chipler = [];
    dataObj.kasaSeri.forEach(function (ks) {
      var val = gunSonuNakitBul(ks, tarihIso);
      if (Math.abs(val) < 0.005) return;
      var cls = val < -0.004 ? ' negatif' : '';
      chipler.push('<span class="gun-sonu-kasa-chip' + cls + '">' + esc(ks.ad) + ': <strong>' + paraFormat(val) + '</strong></span>');
    });
    if (!chipler.length) return '';
    return '<div class="gun-sonu-kasalar">' + chipler.join('') + '</div>';
  }

  function hesaplaAramaVerisi(bakiyeMi) {
    var tumKasa = kulTumKasalarYetkili();
    var erisIds = yetkiliKasaIdleri();
    var havuz = data.kayitlar.filter(function (k) {
      return tumKasa || erisIds.indexOf(k.kasaId) !== -1;
    }).sort(function (a, b) {
      return b.tarih > a.tarih ? 1 : b.tarih < a.tarih ? -1 : b.id - a.id;
    });

    var kel = bakiyeMi ? ui.bakiyeKelime : ui.aramaKelime;
    var bas = bakiyeMi ? ui.bakiyeBas : ui.aramaBas;
    var bit = bakiyeMi ? ui.bakiyeBit : ui.aramaBit;
    var tur = bakiyeMi ? ui.bakiyeTur : ui.aramaTur;
    var kasa = bakiyeMi ? ui.bakiyeKasa : ui.aramaKasa;
    var kutuF = ui.aramaKutu;
    var ozetAcik = bakiyeMi ? ui.bakiyeOzetAcik : ui.aramaOzetAcik;
    if (!tumKasa && kasa !== 'hepsi' && erisIds.indexOf(kasa) === -1) kasa = 'hepsi';

    var kGor = kutuGorunurluk();
    var kAdet = (kGor.s ? 1 : 0) + (kGor.m ? 1 : 0) + (kGor.k ? 1 : 0);
    var kutuAcik = kAdet > 0;
    var kelimeler = kel.trim().toLocaleLowerCase('tr').split(/\s+/).filter(Boolean);
    var gBaz = cariGlobalBaz();
    var bazSonrasiMod = Boolean(bakiyeMi && ui.bakiyeSadeceBazSonrasi && (gBaz.tarih || gBaz.ts));
    var eslesen = havuz.filter(function (k) {
      if (bakiyeMi && !tur && k.tur === 'transfer') return false;
      if (bazSonrasiMod && !cariHareketSonrasiMi(k, gBaz.tarih, gBaz.ts)) return false;
      if (kasa !== 'hepsi' && k.kasaId !== kasa) return false;
      if (tur && k.ad !== tur) return false;
      if (bas && k.tarih < bas) return false;
      if (bit && k.tarih > bit) return false;
      if (!bakiyeMi && kutuAcik && kutuF !== 'hepsi') {
        var b = k.kutular || { s: false, m: false, k: false };
        if (kutuF === 's_bos' && b.s) return false;
        if (kutuF === 's_dolu' && !b.s) return false;
        if (kutuF === 'm_bos' && b.m) return false;
        if (kutuF === 'm_dolu' && !b.m) return false;
        if (kutuF === 'k_bos' && b.k) return false;
        if (kutuF === 'k_dolu' && !b.k) return false;
      }
      if (kelimeler.length) {
        var metin = [k.id, k.tarih, tarihTr(k.tarih), kayitSaat(k), k.ad, kasaAd(k.kasaId), k.banka || '', k.hedefBanka || '', k.aciklama || '', k.olusturanAd || '', k.tutar].join(' ').toLocaleLowerCase('tr');
        return kelimeler.every(function (w) { return metin.indexOf(w) !== -1; });
      }
      return true;
    });

    var arti = 0, eksi = 0, gruplar = {};
    var donNakit = 0, donOdeme = 0, donGider = 0, donVisa = 0, donCek = 0, donSenet = 0;
    var donList = { nakit: [], odeme: [], gider: [], visa: [], cek: [], senet: [] };
    eslesen.forEach(function (k) {
      var s = bakiyeMi ? tersIsaret(k) : normalIsaret(k);
      var t = Number(k.tutar) || 0;
      if (s === '+') arti += t; else if (s === '-') eksi += t;
      if (!gruplar[k.ad]) gruplar[k.ad] = { top: 0, s: s, say: 0 };
      gruplar[k.ad].top += t;
      gruplar[k.ad].say += 1;
      if (!bakiyeMi) {
        if (k.ad === 'Nakit Tahsilat') { donNakit += t; donList.nakit.push(k); }
        if (k.tur === 'odeme') { donOdeme += t; donList.odeme.push(k); }
        if (k.tur === 'gider') { donGider += t; donList.gider.push(k); }
        if (k.ad === 'Visa Tahsilat') { donVisa += t; donList.visa.push(k); }
        if (k.ad === 'Çek Tahsilat') { donCek += t; donList.cek.push(k); }
        if (k.ad === 'Senet Tahsilat') { donSenet += t; donList.senet.push(k); }
      }
    });
    var net = arti - eksi;
    var netS = net > 0 ? '+' : (net < 0 ? '-' : '');
    var kasaEtiket = kasa === 'hepsi' ? (tumKasa ? 'Tüm Kasalar' : 'Yetkili Kasalar') : kasaAd(kasa);

    return {
      tumKasa: tumKasa, havuz: havuz, eslesen: eslesen,
      kel: kel, bas: bas, bit: bit, tur: tur, kasa: kasa, kasaEtiket: kasaEtiket,
      kutuF: kutuF, kAdet: kAdet, kGor: kGor, kutuAcik: kutuAcik, ozetAcik: ozetAcik,
      arti: arti, eksi: eksi, net: net, netS: netS, gruplar: gruplar,
      donNakit: donNakit, donOdeme: donOdeme, donGider: donGider,
      donVisa: donVisa, donCek: donCek, donSenet: donSenet, donList: donList
    };
  }

  function aramaTarihEtiket(bas, bit) {
    if (bas && bit) return bas === bit ? tarihTr(bas) : (tarihTr(bas) + ' - ' + tarihTr(bit));
    if (bas) return tarihTr(bas) + ' ve sonrası';
    if (bit) return tarihTr(bit) + ' ve öncesi';
    return 'Tüm Tarihler';
  }

  function aramaFiltreNot(v) {
    var parcalar = [];
    if (v.tur) parcalar.push('Tür: ' + v.tur);
    if (v.kel && v.kel.trim()) parcalar.push('Arama: ' + v.kel.trim());
    if (!v.kutuAcik) return parcalar.join(' · ');
    var kutuMap = {
      s_bos: 'Siyah Boş', s_dolu: 'Siyah İşaretli',
      m_bos: 'Mavi Boş', m_dolu: 'Mavi İşaretli',
      k_bos: 'Kırmızı Boş', k_dolu: 'Kırmızı İşaretli'
    };
    if (v.kutuF && v.kutuF !== 'hepsi' && kutuMap[v.kutuF]) parcalar.push('Kutu: ' + kutuMap[v.kutuF]);
    return parcalar.join(' · ');
  }

  function aramaDosyaTarihEki(bas, bit) {
    if (bas && bit) return bas === bit ? bas : (bas + '_' + bit);
    if (bas) return bas + '_sonrasi';
    if (bit) return bit + '_oncesi';
    return bugunIso();
  }

  function kayitlarExcelIndir() {
    var v = hesaplaAramaVerisi(false);
    if (!v.eslesen.length) {
      toast('Excel olarak indirilecek kayıt bulunamadı.');
      return;
    }
    var gunSonuData = gunSonuNakitHesapla(v.havuz, v.kasa, v.kasaEtiket);
    var notTarih = v.bit || v.eslesen[0].tarih || bugunIso();
    var notBakiye = gunSonuNakitBul(gunSonuData, notTarih);
    var kasaBakiyeRows = [];
    if (gunSonuData && gunSonuData.kasaFilter === 'hepsi' && gunSonuData.kasaSeri) {
      gunSonuData.kasaSeri.forEach(function (ks) {
        var val = gunSonuNakitBul(ks, notTarih);
        if (Math.abs(val) >= 0.005) kasaBakiyeRows.push({ kasa: ks.ad, bakiye: Number(val.toFixed(2)) });
      });
    }

    var rows = v.eslesen.map(function (k, idx) {
      var s = normalIsaret(k);
      var t = Number((Number(k.tutar) || 0).toFixed(2));
      var b = k.kutular || { s: false, m: false, k: false };
      return {
        sira: idx + 1,
        tarih: tarihTr(k.tarih),
        saat: kayitSaat(k) || '',
        kasa: kasaAd(k.kasaId),
        islemTuru: k.ad || '',
        banka: k.hedefBanka ? ((k.banka || '') + ' -> ' + k.hedefBanka) : (k.banka || '-'),
        aciklama: k.aciklama || '-',
        giris: s === '+' ? t : null,
        cikis: s === '-' ? t : null,
        net: s === '+' ? t : (s === '-' ? -t : t),
        kaydeden: k.olusturanAd || '',
        durum: k.teslimEdildi ? 'Devredildi' : 'Aktif',
        kutuS: (v.kGor && v.kGor.s) ? (b.s ? 'İşaretli' : 'Boş') : '',
        kutuM: (v.kGor && v.kGor.m) ? (b.m ? 'İşaretli' : 'Boş') : '',
        kutuK: (v.kGor && v.kGor.k) ? (b.k ? 'İşaretli' : 'Boş') : ''
      };
    });

    var ozetRows = Object.keys(v.gruplar).sort(function (a, b) {
      return a.localeCompare(b, 'tr');
    }).map(function (ad) {
      var g = v.gruplar[ad];
      return { islemTuru: ad, adet: g.say, yon: g.s || '', toplam: Number(g.top.toFixed(2)) };
    });

    var tarihEtiket = aramaTarihEtiket(v.bas, v.bit);
    var filtreNot = aramaFiltreNot(v);
    var nowStr = new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    var safeFirma = (data.firmaAd || 'ErtuKasa').replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32) || 'ErtuKasa';
    var fileName = safeFirma + '_Kayitlar_' + aramaDosyaTarihEki(v.bas, v.bit) + '.xlsx';

    if (window.ErtuCloud && typeof window.ErtuCloud.exportExcelKayitlar === 'function') {
      try {
        window.ErtuCloud.exportExcelKayitlar({
          fileName: fileName,
          firmaAd: data.firmaAd || 'ErtuKasa',
          tarihEtiket: tarihEtiket,
          kasaEtiket: v.kasaEtiket,
          filtreNot: filtreNot,
          olusturmaZamani: nowStr,
          kutuAcik: v.kutuAcik,
          toplamGiris: Number(v.arti.toFixed(2)),
          toplamCikis: Number(v.eksi.toFixed(2)),
          netToplam: Number(v.net.toFixed(2)),
          gunSonuTarih: tarihTr(notTarih),
          gunSonuNakit: Number(notBakiye.toFixed(2)),
          rows: rows,
          ozetRows: ozetRows,
          kasaBakiyeRows: kasaBakiyeRows
        });
        toast(rows.length + ' kayıt Excel (.xlsx) olarak indirildi.');
        return;
      } catch (e) {}
    }

    var csvHeaders = ['Sıra', 'Tarih', 'Saat', 'Kasa', 'İşlem Türü', 'Banka / Hedef', 'Açıklama', 'Giriş (+)', 'Çıkış (-)', 'Net Tutar', 'Kaydeden', 'Durum'];
    var csvRows = [csvHeaders].concat(rows.map(function (r) {
      return [
        r.sira, r.tarih, r.saat, r.kasa, r.islemTuru, r.banka, r.aciklama,
        r.giris != null ? r.giris.toFixed(2).replace('.', ',') : '',
        r.cikis != null ? r.cikis.toFixed(2).replace('.', ',') : '',
        r.net.toFixed(2).replace('.', ','),
        r.kaydeden, r.durum
      ];
    }));
    var csv = '\uFEFF' + csvRows.map(function (row) {
      return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';');
    }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = fileName.replace(/\.xlsx$/i, '.csv');
    a.click();
    toast(rows.length + ' kayıt CSV olarak indirildi.');
  }

  function bakiyeExcelModalAc() {
    var kul = aktifKul();
    var hk = islemHedefKasa();
    var varsayilanKasaId = (hk && hk.id !== '__none__') ? hk.id : anaKasa().id;
    var tumKasaList = data.kasalar.filter(function (x) { return x.aktif; });
    if (!tumKasaList.length) tumKasaList = data.kasalar.slice();

    var state = {
      mode: 'satis',
      fallbackOp: 'Satış',
      kasaId: varsayilanKasaId,
      defaultDate: bugunIso(),
      skipDuplicates: true,
      autoAddCari: true,
      sheet: null,
      colMap: null,
      parsed: [],
      skipped: 0,
      dupCount: 0,
      importing: false,
      errMsg: ''
    };

    function mevcutKayitImzaSeti() {
      var set = Object.create(null);
      var tx = data.kayitlar || [];
      for (var i = 0; i < tx.length; i++) {
        var k = tx[i];
        var sig = String(k.tarih || '') + '|' + String(k.ad || '') + '|' + normCariKey(k.aciklama) + '|' + (Number(k.tutar) || 0).toFixed(2);
        set[sig] = true;
      }
      return set;
    }

    function yenidenParseEt() {
      if (!state.sheet || !window.ErtuCloud || !window.ErtuCloud.parseBakiyeSheetRows) {
        state.parsed = [];
        state.skipped = 0;
        state.dupCount = 0;
        return;
      }
      var res = window.ErtuCloud.parseBakiyeSheetRows(state.sheet, {
        mode: state.mode,
        defaultDate: state.defaultDate || bugunIso(),
        fallbackOp: state.fallbackOp,
        colMap: state.colMap
      });
      var existingSet = mevcutKayitImzaSeti();
      var seenInFile = Object.create(null);
      var dupCount = 0;
      for (var i = 0; i < res.rows.length; i++) {
        var r = res.rows[i];
        var sig = r.tarih + '|' + r.ad + '|' + normCariKey(r.aciklama) + '|' + r.tutar.toFixed(2);
        r._dup = Boolean(existingSet[sig] || seenInFile[sig]);
        seenInFile[sig] = true;
        if (r._dup) dupCount++;
      }
      state.parsed = res.rows;
      state.skipped = res.skipped;
      state.dupCount = dupCount;
    }

    function sutunSelectHtml(id, label, selectedIdx, optional) {
      var hdrs = (state.sheet && state.sheet.headers) ? state.sheet.headers : [];
      var opts = (optional ? '<option value="-1"' + (selectedIdx < 0 ? ' selected' : '') + '>(Yok)</option>' : '') +
        hdrs.map(function (h, idx) {
          return '<option value="' + idx + '"' + (idx === selectedIdx ? ' selected' : '') + '>' + esc(h) + '</option>';
        }).join('');
      return '<div><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '">' + opts + '</select></div>';
    }

    function ciz(keepScroll) {
      var aktifSatirlar = state.skipDuplicates
        ? state.parsed.filter(function (r) { return !r._dup; })
        : state.parsed;
      var topSatis = 0, topAlis = 0, topDiger = 0, bazSonrasiAdet = 0;
      var gBaz = cariGlobalBaz();
      var bazTar = gBaz.tarih || '';
      var satisAdet = 0, alisAdet = 0;
      for (var i = 0; i < aktifSatirlar.length; i++) {
        var r = aktifSatirlar[i];
        if (r.ad === 'Satış') { topSatis += r.tutar; satisAdet++; }
        else if (r.ad === 'Satın Alma') { topAlis += r.tutar; alisAdet++; }
        else topDiger += r.tutar;
        if (!bazTar || r.tarih >= bazTar) bazSonrasiAdet++;
      }
      var kasaOpts = tumKasaList.map(function (ks) {
        return '<option value="' + esc(ks.id) + '"' + (ks.id === state.kasaId ? ' selected' : '') + '>' + esc(ks.ad) + '</option>';
      }).join('');

      var mapHtml = state.sheet ? (
        '<div class="excel-map-grid">' +
          sutunSelectHtml('bxMapDate', 'Tarih Sütunu', state.colMap.dateCol, true) +
          sutunSelectHtml('bxMapName', 'Cari / Müşteri', state.colMap.nameCol, false) +
          sutunSelectHtml('bxMapAmt', 'Tutar Sütunu', state.colMap.amountCol, state.colMap.debitCol >= 0 || state.colMap.creditCol >= 0) +
          sutunSelectHtml('bxMapType', 'Tür Sütunu', state.colMap.typeCol, true) +
          sutunSelectHtml('bxMapDesc', 'Belge No / Not', state.colMap.descCol, true) +
        '</div>'
      ) : '';

      var previewHtml = '';
      if (state.sheet) {
        var onizleme = state.parsed.slice(0, 10);
        previewHtml =
          '<div class="excel-ozet-satir">' +
            '<span class="arama-kalem-rozet genel-toplam">Eklenecek: ' + aktifSatirlar.length + ' kayıt</span>' +
            (satisAdet ? '<span class="arama-kalem-rozet" style="border-color:#f0c9a3; color:#9c4a00; background:#fff4ec;">Satış (' + satisAdet + '): ' + paraFormat(topSatis) + '</span>' : '') +
            (alisAdet ? '<span class="arama-kalem-rozet gelir">Satın Alma (' + alisAdet + '): ' + paraFormat(topAlis) + '</span>' : '') +
            (topDiger > 0 ? '<span class="arama-kalem-rozet">Diğer: ' + paraFormat(topDiger) + '</span>' : '') +
            (state.dupCount ? '<span class="cari-baz-bilgi">Mükerrer: <strong>' + state.dupCount + '</strong></span>' : '') +
            (state.skipped ? '<span class="cari-baz-bilgi">Atlanan boş/toplam: <strong>' + state.skipped + '</strong></span>' : '') +
          '</div>' +
          (bazTar ? '<div style="font-size:11.5px; color:#36506b; margin-bottom:8px;">Aktif cari baz tarihi: <strong>' + esc(tarihTr(bazTar)) + '</strong> · İçeri aktarılacak kayıtlardan <strong>' + bazSonrasiAdet + '</strong> tanesi güncel cari bakiyelere doğrudan işlenecek.</div>' : '') +
          '<div class="excel-secenek-satir">' +
            '<label><input type="checkbox" id="bxSkipDup"' + (state.skipDuplicates ? ' checked' : '') + '> Aynı (mükerrer) kayıtları atla</label>' +
            '<label><input type="checkbox" id="bxAutoCari"' + (state.autoAddCari ? ' checked' : '') + '> Listede olmayan carileri Cari Listesine ekle (baz: 0,00)</label>' +
          '</div>' +
          (onizleme.length ? (
            '<div class="excel-onizleme-wrap"><table><thead><tr><th style="width:88px;">Tarih</th><th style="width:98px;">İşlem</th><th>Cari / Açıklama</th><th style="text-align:right; width:115px;">Tutar</th><th style="width:76px;">Durum</th></tr></thead><tbody>' +
              onizleme.map(function (r) {
                var turCls = r.ad === 'Satış' || r.ad === 'Borç Ekle' ? 'borc' : 'alacak';
                return '<tr class="' + (r._dup && state.skipDuplicates ? 'mukerrer' : '') + '">' +
                  '<td>' + esc(tarihTr(r.tarih)) + '</td>' +
                  '<td><span class="ac-bakiye-pill ' + turCls + '" style="font-size:11px;">' + esc(r.ad) + '</span></td>' +
                  '<td>' + esc(r.aciklama) + '</td>' +
                  '<td style="text-align:right; font-weight:700;">' + paraFormat(r.tutar) + '</td>' +
                  '<td style="font-size:11px; color:' + (r._dup ? '#9c4a00' : '#0f7644') + ';">' + (r._dup ? 'Mükerrer' : 'Yeni') + '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' +
            (state.parsed.length > 10 ? '<div style="font-size:11.5px; color:#54708f; margin-top:5px;">Önizlemede ilk 10 satır gösteriliyor (toplam okunan: ' + state.parsed.length + ' satır).</div>' : '')
          ) : '<div style="text-align:center; padding:18px; color:#54708f; background:#f7fbff; border:1px dashed #b4cde6; border-radius:7px;">Seçilen sütun eşleşmesiyle geçerli satır bulunamadı.</div>');
      }

      var html =
        '<div class="bakiye-excel-modal">' +
          '<div class="modal-ust"><h3>Excel Toplu Satış / Satın Alma Yükle</h3><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
          '<div class="modal-govde">' +
            '<div style="font-size:12px; color:#47627e; margin-bottom:9px;">Yüksek adetli Excel (.xlsx / .xls / .csv) satış ve satın alma listelerini tek seferde Bakiye İşlemlerine yükleyin. Eski tarihlerden bağımsız olarak cari baz tarihinden sonraki kayıtlar bakiyelere otomatik işlenir.</div>' +
            '<div class="excel-mod-grup">' +
              '<button type="button" class="excel-mod-btn' + (state.mode === 'satis' ? ' aktif' : '') + '" data-bx-mod="satis">Satış Listesi</button>' +
              '<button type="button" class="excel-mod-btn' + (state.mode === 'satin-alma' ? ' aktif' : '') + '" data-bx-mod="satin-alma">Satın Alma Listesi</button>' +
              '<button type="button" class="excel-mod-btn' + (state.mode === 'auto' ? ' aktif' : '') + '" data-bx-mod="auto">Otomatik (Tür Sütunu)</button>' +
            '</div>' +
            '<div class="excel-ayar-satir">' +
              '<div><label for="bxKasaSel">Hedef Kasa</label><select id="bxKasaSel">' + kasaOpts + '</select></div>' +
              '<div><label for="bxDefDate">Varsayılan Tarih</label><input type="date" id="bxDefDate" value="' + esc(state.defaultDate) + '"></div>' +
              '<div style="display:flex; gap:6px;">' +
                '<label class="aksiyon-btn koyu" style="flex:1; text-align:center; padding:7px 10px; font-size:12px; cursor:pointer;">Excel Seç<input type="file" id="bxFileInp" accept=".xlsx,.xls,.csv,.txt" style="display:none;"></label>' +
                '<button type="button" class="aksiyon-btn" id="bxTplBtn" style="padding:7px 9px; font-size:12px; white-space:nowrap;">Şablon (.xlsx)</button>' +
              '</div>' +
            '</div>' +
            (state.sheet ? '<div style="font-size:12px; color:#1558a8; margin-bottom:7px; font-weight:600;">Dosya: ' + esc(state.sheet.fileName) + (state.sheet.sheetName ? ' · Sayfa: ' + esc(state.sheet.sheetName) : '') + '</div>' : '') +
            (state.errMsg ? '<div class="hata-kutusu" style="margin-bottom:9px;">' + esc(state.errMsg) + '</div>' : '') +
            mapHtml +
            previewHtml +
          '</div>' +
          '<div class="modal-alt">' +
            '<button type="button" class="aksiyon-btn" id="bxIptalBtn">Vazgeç</button>' +
            '<button type="button" class="aksiyon-btn koyu" id="bxAktarBtn"' + ((!state.sheet || !aktifSatirlar.length || state.importing) ? ' disabled' : '') + '>' +
              (state.importing ? 'Kaydediliyor...' : (aktifSatirlar.length + ' Kaydı İçeri Aktar')) +
            '</button>' +
          '</div>' +
        '</div>';

      showModal(html, false, Boolean(keepScroll));

      var mK = document.getElementById('mKapat'); if (mK) mK.onclick = closeModal;
      var bxI = document.getElementById('bxIptalBtn'); if (bxI) bxI.onclick = closeModal;
      document.querySelectorAll('[data-bx-mod]').forEach(function (btn) {
        btn.onclick = function () {
          state.mode = btn.getAttribute('data-bx-mod') || 'satis';
          state.fallbackOp = state.mode === 'satin-alma' ? 'Satın Alma' : 'Satış';
          yenidenParseEt();
          ciz(true);
        };
      });
      var ks = document.getElementById('bxKasaSel');
      if (ks) ks.onchange = function () { state.kasaId = ks.value; };
      var dd = document.getElementById('bxDefDate');
      if (dd) dd.onchange = function () { state.defaultDate = dd.value || bugunIso(); yenidenParseEt(); ciz(true); };
      var tpl = document.getElementById('bxTplBtn');
      if (tpl) tpl.onclick = function () {
        if (window.ErtuCloud && window.ErtuCloud.downloadBakiyeExcelTemplate) {
          window.ErtuCloud.downloadBakiyeExcelTemplate();
          toast('Örnek Satış / Satın Alma Excel şablonu indirildi.');
        }
      };
      var fi = document.getElementById('bxFileInp');
      if (fi) fi.onchange = function (ev) {
        var f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f || !window.ErtuCloud || !window.ErtuCloud.readExcelBakiyeSheet) return;
        state.errMsg = '';
        toast('Excel dosyası okunuyor...');
        window.ErtuCloud.readExcelBakiyeSheet(f).then(function (sheet) {
          if (!sheet || !sheet.rows || !sheet.rows.length) {
            state.errMsg = 'Dosyada okunabilir veri satırı bulunamadı.';
            state.sheet = null;
            ciz(true);
            return;
          }
          state.sheet = sheet;
          state.colMap = Object.assign({}, sheet.detected);
          yenidenParseEt();
          ciz(false);
        }).catch(function (err) {
          state.errMsg = 'Excel okunamadı: ' + (err && err.message ? err.message : 'Geçersiz dosya');
          ciz(true);
        });
      };

      var mapIds = [
        ['bxMapDate', 'dateCol'],
        ['bxMapName', 'nameCol'],
        ['bxMapAmt', 'amountCol'],
        ['bxMapType', 'typeCol'],
        ['bxMapDesc', 'descCol']
      ];
      mapIds.forEach(function (pair) {
        var el = document.getElementById(pair[0]);
        if (el) el.onchange = function () {
          state.colMap[pair[1]] = Number(el.value);
          yenidenParseEt();
          ciz(true);
        };
      });
      var sd = document.getElementById('bxSkipDup');
      if (sd) sd.onchange = function () { state.skipDuplicates = sd.checked; ciz(true); };
      var ac = document.getElementById('bxAutoCari');
      if (ac) ac.onchange = function () { state.autoAddCari = ac.checked; };

      var akt = document.getElementById('bxAktarBtn');
      if (akt) akt.onclick = function () {
        if (state.importing || !aktifSatirlar.length) return;
        state.importing = true;
        akt.disabled = true;
        akt.textContent = 'Kaydediliyor...';

        var maxExistingId = 0;
        for (var i = 0; i < data.kayitlar.length; i++) {
          var kid = Number(data.kayitlar[i].id) || 0;
          if (kid > maxExistingId) maxExistingId = kid;
        }
        var gBazNow = cariGlobalBaz();
        var baseId = Math.max(Date.now(), maxExistingId + 1, (gBazNow.ts || 0) + 1);

        var yeniKayitlar = new Array(aktifSatirlar.length);
        var cariEklendiSay = 0;
        var mevcutCariList = cariListesi();
        var mevcutCariMap = Object.create(null);
        for (var cIdx = 0; cIdx < mevcutCariList.length; cIdx++) {
          mevcutCariMap[normCariKey(mevcutCariList[cIdx].ad)] = true;
        }

        for (var j = 0; j < aktifSatirlar.length; j++) {
          var row = aktifSatirlar[j];
          yeniKayitlar[j] = {
            id: baseId + j,
            kasaId: state.kasaId,
            tarih: row.tarih || bugunIso(),
            tur: 'bakiye',
            ad: row.ad,
            aciklama: row.aciklama || row.cari || '-',
            tutar: row.tutar,
            fotolar: [],
            kutular: { s: false, m: false, k: false },
            olusturanId: kul.id,
            olusturanAd: kul.ad
          };
          if (state.autoAddCari && row.cari && mevcutCariList.length < 5000) {
            var ck = normCariKey(row.cari);
            if (ck && !mevcutCariMap[ck]) {
              var newCari = {
                ad: row.cari,
                bakiye: 0,
                not: ''
              };
              mevcutCariMap[ck] = newCari;
              mevcutCariList.push(newCari);
              cariEklendiSay++;
            }
          }
        }

        data.kayitlar = yeniKayitlar.concat(data.kayitlar);
        if (cariEklendiSay > 0) {
          data.yetkiAyar.cariListesi = mevcutCariList;
          if (!data.yetkiAyar.cariBazTs && !data.yetkiAyar.cariBazTarih) {
            var nowD = new Date();
            data.yetkiAyar.cariBazTs = baseId - 1;
            data.yetkiAyar.cariBazTarih = bugunIso();
            data.yetkiAyar.cariGuncelleme = tarihTr(bugunIso()) + ' ' + String(nowD.getHours()).padStart(2, '0') + ':' + String(nowD.getMinutes()).padStart(2, '0');
          }
        }

        if (yeniKayitlar.length > 200) {
          toast(yeniKayitlar.length + ' kayıt sunucuya kaydediliyor...');
        }
        var p = save();
        Promise.resolve(p).finally(function () {
          closeModal();
          render();
          var msg = yeniKayitlar.length + ' adet bakiye kaydı yüklendi';
          if (cariEklendiSay > 0) msg += ' (' + cariEklendiSay + ' yeni cari eklendi)';
          toast(msg + '.');
        });
      };
    }

    ciz(false);
  }

  function kayitlarA4YazdirAc() {
    var v = hesaplaAramaVerisi(false);
    if (!v.eslesen.length) {
      toast('Yazdırılacak kayıt bulunamadı.');
      return;
    }
    var gunSonuData = gunSonuNakitHesapla(v.havuz, v.kasa, v.kasaEtiket);
    var notTarih = v.bit || v.eslesen[0].tarih || bugunIso();
    var notBakiye = gunSonuNakitBul(gunSonuData, notTarih);
    var tarihEtiket = aramaTarihEtiket(v.bas, v.bit);
    var filtreNot = aramaFiltreNot(v);
    var nowStr = new Date().toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    var savedOrient = 'portrait';
    try {
      if (localStorage.getItem('ertukasa_rapor_orient') === 'landscape') savedOrient = 'landscape';
    } catch (e) {}
    var gunSonuGoster = true;

    function kasaOzetSatirText(tarihIso) {
      if (!gunSonuData || gunSonuData.kasaFilter !== 'hepsi' || !gunSonuData.kasaSeri) return '';
      var parts = [];
      gunSonuData.kasaSeri.forEach(function (ks) {
        var val = gunSonuNakitBul(ks, tarihIso);
        if (Math.abs(val) < 0.005) return;
        parts.push(esc(ks.ad) + ': <strong>' + paraFormat(val) + '</strong>');
      });
      return parts.join(' &nbsp;|&nbsp; ');
    }

    function tbodyHtmlOlustur(gosterGunSonu) {
      var satirlar = [];
      for (var i = 0; i < v.eslesen.length; i++) {
        var k = v.eslesen[i];
        if (gosterGunSonu && gunSonuData && (i === 0 || v.eslesen[i - 1].tarih !== k.tarih)) {
          var gb = gunSonuNakitBul(gunSonuData, k.tarih);
          var ksText = kasaOzetSatirText(k.tarih);
          satirlar.push(
            '<tr class="a4-gun-sonu">' +
              '<td colspan="6">Gün bitimi kasa nakit (' + tarihTr(k.tarih) + ' · ' + esc(v.kasaEtiket) + ')' + (ksText ? ' — ' + ksText : '') + '</td>' +
              '<td colspan="2" class="sag">' + paraFormat(gb) + '</td>' +
            '</tr>'
          );
        }
        var s = normalIsaret(k);
        var t = Number(k.tutar) || 0;
        var saat = kayitSaat(k);
        var bankaTxt = k.hedefBanka ? ((k.banka || '') + ' -> ' + k.hedefBanka) : (k.banka || '');
        var aciklamaTam = esc(k.aciklama || '-') + (bankaTxt ? '<div style="font-size:8px; color:#475569; margin-top:1px;">' + esc(bankaTxt) + '</div>' : '');
        satirlar.push(
          '<tr>' +
            '<td class="ort">' + (i + 1) + '</td>' +
            '<td>' + tarihTr(k.tarih) + (saat ? '<div style="font-size:8px; color:#64748b;">' + esc(saat) + '</div>' : '') + '</td>' +
            '<td>' + esc(kasaAd(k.kasaId)) + '</td>' +
            '<td>' + esc(k.ad || '') + '</td>' +
            '<td>' + aciklamaTam + '</td>' +
            '<td class="sag" style="color:' + (s === '+' ? '#0f5132' : '#94a3b8') + ';">' + (s === '+' ? paraFormat(t) : '-') + '</td>' +
            '<td class="sag" style="color:' + (s === '-' ? '#842029' : '#94a3b8') + ';">' + (s === '-' ? paraFormat(t) : '-') + '</td>' +
            '<td>' + esc(k.olusturanAd || '') + '</td>' +
          '</tr>'
        );
      }
      satirlar.push(
        '<tr class="a4-toplam-satir">' +
          '<td colspan="5" class="sag">GENEL TOPLAM (' + v.eslesen.length + ' kayıt) · NET: ' + v.netS + ' ' + paraFormat(Math.abs(v.net)) + '</td>' +
          '<td class="sag">' + paraFormat(v.arti) + '</td>' +
          '<td class="sag">' + paraFormat(v.eksi) + '</td>' +
          '<td></td>' +
        '</tr>'
      );
      return satirlar.join('');
    }

    var ustKasaOzet = kasaOzetSatirText(notTarih);
    var colWidths = savedOrient === 'landscape'
      ? ['4%', '10%', '13%', '15%', '28%', '10%', '10%', '10%']
      : ['4%', '11%', '13%', '15%', '26%', '11%', '11%', '9%'];
    var colGroupHtml = '<colgroup>' + colWidths.map(function (w) { return '<col style="width:' + w + ';">'; }).join('') + '</colgroup>';

    showModal(
      '<div class="modal-ust no-print"><h2>A4 KASA İŞLEM RAPORU</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
      '<div class="a4-rapor-arac no-print">' +
        '<div class="a4-rapor-arac-grup">' +
          '<select id="raporOrientSel" aria-label="Sayfa yönü">' +
            '<option value="portrait"' + (savedOrient === 'portrait' ? ' selected' : '') + '>A4 Dikey</option>' +
            '<option value="landscape"' + (savedOrient === 'landscape' ? ' selected' : '') + '>A4 Yatay</option>' +
          '</select>' +
          '<label class="a4-rapor-check"><input type="checkbox" id="raporGunSonuChk" checked> Gün sonu nakit satırları</label>' +
        '</div>' +
        '<div class="a4-rapor-arac-grup">' +
          '<button type="button" class="aksiyon-btn excel-btn" id="raporExcelBtn">Excel İndir</button>' +
          '<button type="button" class="aksiyon-btn koyu" id="raporYazdirBtn">Yazdır (A4)</button>' +
        '</div>' +
      '</div>' +
      '<div class="a4-rapor-onizleme-sarmal">' +
        '<div class="a4-rapor-kagidi" id="a4RaporKagit">' +
          '<div class="a4-rapor-ust">' +
            '<div>' +
              '<div class="a4-rapor-firma">' + esc(data.firmaAd || 'ErtuKasa') + '</div>' +
              '<div class="a4-rapor-baslik">Kasa İşlem Raporu</div>' +
            '</div>' +
            '<div class="a4-rapor-meta">' +
              '<div><strong>Tarih Aralığı:</strong> ' + esc(tarihEtiket) + '</div>' +
              '<div><strong>Kasa:</strong> ' + esc(v.kasaEtiket) + '</div>' +
              '<div><strong>Rapor Tarihi:</strong> ' + esc(nowStr) + '</div>' +
              '<div><strong>Kayıt Sayısı:</strong> ' + v.eslesen.length + '</div>' +
            '</div>' +
          '</div>' +
          (filtreNot ? '<div class="a4-rapor-filtre-not"><strong>Aktif Filtreler:</strong> ' + esc(filtreNot) + '</div>' : '') +
          '<div class="a4-rapor-ozet-grid">' +
            '<div class="a4-rapor-ozet-kutu"><span>Kayıt Adedi</span><strong>' + v.eslesen.length + '</strong></div>' +
            '<div class="a4-rapor-ozet-kutu"><span>Toplam Giriş (+)</span><strong>' + paraFormat(v.arti) + '</strong></div>' +
            '<div class="a4-rapor-ozet-kutu"><span>Toplam Çıkış (-)</span><strong>' + paraFormat(v.eksi) + '</strong></div>' +
            '<div class="a4-rapor-ozet-kutu net"><span>Net Toplam</span><strong>' + v.netS + ' ' + paraFormat(Math.abs(v.net)) + '</strong></div>' +
            '<div class="a4-rapor-ozet-kutu net"><span>Gün Bitimi Nakit (' + tarihTr(notTarih) + ')</span><strong>' + paraFormat(notBakiye) + '</strong></div>' +
          '</div>' +
          (ustKasaOzet ? '<div class="a4-rapor-kasa-ozet"><strong>Kasalar (' + tarihTr(notTarih) + ' gün bitimi):</strong> ' + ustKasaOzet + '</div>' : '') +
          '<table class="a4-rapor-tablo" id="a4RaporTablo">' +
            colGroupHtml +
            '<thead><tr>' +
              '<th class="ort">#</th>' +
              '<th>Tarih / Saat</th>' +
              '<th>Kasa</th>' +
              '<th>İşlem Türü</th>' +
              '<th>Açıklama / Banka</th>' +
              '<th class="sag">Giriş (+)</th>' +
              '<th class="sag">Çıkış (-)</th>' +
              '<th>Kaydeden</th>' +
            '</tr></thead>' +
            '<tbody id="a4RaporTbody">' + tbodyHtmlOlustur(gunSonuGoster) + '</tbody>' +
          '</table>' +
          '<div class="a4-rapor-alt">' +
            '<div class="a4-rapor-bilgi-not">ErtuKasa · ' + esc(data.firmaAd || '') + ' · ' + esc(nowStr) + '</div>' +
            '<div style="display:flex; gap:24px;">' +
              '<div class="a4-imza-kutu"><div class="a4-imza-cizgi"></div><div>Hazırlayan</div></div>' +
              '<div class="a4-imza-kutu"><div class="a4-imza-cizgi"></div><div>Kontrol / Onay</div></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>',
      false
    );

    var orientSel = document.getElementById('raporOrientSel');
    var gunSonuChk = document.getElementById('raporGunSonuChk');
    var tbodyEl = document.getElementById('a4RaporTbody');
    var tabloEl = document.getElementById('a4RaporTablo');

    function uygulaSayfaYonu() {
      var orient = (orientSel && orientSel.value === 'landscape') ? 'landscape' : 'portrait';
      try { localStorage.setItem('ertukasa_rapor_orient', orient); } catch (e) {}
      var ws = orient === 'landscape'
        ? ['4%', '10%', '13%', '15%', '28%', '10%', '10%', '10%']
        : ['4%', '11%', '13%', '15%', '26%', '11%', '11%', '9%'];
      if (tabloEl) {
        var cols = tabloEl.querySelectorAll('colgroup col');
        ws.forEach(function (w, idx) { if (cols[idx]) cols[idx].style.width = w; });
      }
      setPrintPageRule('@page { size: A4 ' + orient + '; margin: 10mm; }');
    }

    document.body.classList.remove('yazdir-80mm', 'yazdir-58mm', 'yazdir-a4', 'makbuz-acik');
    document.body.classList.add('yazdir-rapor-a4');
    uygulaSayfaYonu();

    if (orientSel) orientSel.onchange = uygulaSayfaYonu;
    if (gunSonuChk) gunSonuChk.onchange = function () {
      if (tbodyEl) tbodyEl.innerHTML = tbodyHtmlOlustur(Boolean(gunSonuChk.checked));
    };
    document.getElementById('mKapat').onclick = closeModal;
    document.getElementById('raporExcelBtn').onclick = kayitlarExcelIndir;
    document.getElementById('raporYazdirBtn').onclick = function () {
      document.body.classList.remove('yazdir-80mm', 'yazdir-58mm', 'yazdir-a4', 'makbuz-acik');
      document.body.classList.add('yazdir-rapor-a4');
      uygulaSayfaYonu();
      window.print();
    };
  }

  function aramaSonucHtml(bakiyeMi) {
    var v = hesaplaAramaVerisi(bakiyeMi);
    var tumKasa = v.tumKasa, havuz = v.havuz, eslesen = v.eslesen;
    var bit = v.bit, kasa = v.kasa, kutuAcik = v.kutuAcik, ozetAcik = v.ozetAcik;
    var arti = v.arti, eksi = v.eksi, net = v.net, netS = v.netS, gruplar = v.gruplar;
    var donNakit = v.donNakit, donOdeme = v.donOdeme, donGider = v.donGider;
    var donVisa = v.donVisa, donCek = v.donCek, donSenet = v.donSenet, donList = v.donList;

    function ozetAltAciklama(list, byType) {
      if (!list || !list.length) return '';
      if (byType) {
        var grp = {};
        list.forEach(function (k) {
          var key = k.ad || '-';
          grp[key] = (grp[key] || 0) + (Number(k.tutar) || 0);
        });
        var keys = Object.keys(grp);
        if (keys.length > 1) {
          return keys.map(function (ad) { return ad + ': ' + paraFormat(grp[ad]); }).join(' · ');
        }
      }
      var aciklar = [];
      list.forEach(function (k) {
        var txt = (k.aciklama && k.aciklama !== '-' && k.aciklama !== k.ad) ? k.aciklama : (k.banka || '');
        if (txt && aciklar.indexOf(txt) === -1 && aciklar.length < 3) aciklar.push(txt);
      });
      return list.length + ' işlem' + (aciklar.length ? ' · ' + aciklar.join(', ') : '');
    }

    var donemKartHtml = '';
    if (!bakiyeMi && ozetAcik) {
      var dk = [];
      if (donNakit !== 0) dk.push('<div class="ozet-chip nakit-net" data-arama-ozet="nakit"><div class="ozet-chip-etiket"><span>Nakit Tahsilat (' + donList.nakit.length + ')</span><span>Detay ↗</span></div><div class="ozet-chip-deger">' + paraFormat(donNakit) + '</div><div class="ozet-chip-alt">' + esc(ozetAltAciklama(donList.nakit, false)) + '</div></div>');
      if (donOdeme !== 0) dk.push('<div class="ozet-chip odeme-chip" data-arama-ozet="odeme"><div class="ozet-chip-etiket"><span>Ödeme Toplamı (' + donList.odeme.length + ')</span><span>Detay ↗</span></div><div class="ozet-chip-deger">- ' + paraFormat(donOdeme) + '</div><div class="ozet-chip-alt">' + esc(ozetAltAciklama(donList.odeme, true)) + '</div></div>');
      if (donGider !== 0) dk.push('<div class="ozet-chip gider-chip" data-arama-ozet="gider"><div class="ozet-chip-etiket"><span>Gider / Masraf (' + donList.gider.length + ')</span><span>Detay ↗</span></div><div class="ozet-chip-deger">- ' + paraFormat(donGider) + '</div><div class="ozet-chip-alt">' + esc(ozetAltAciklama(donList.gider, true)) + '</div></div>');
      if (donVisa !== 0) dk.push('<div class="ozet-chip visa-chip" data-arama-ozet="visa"><div class="ozet-chip-etiket"><span>Çekilen Visa (' + donList.visa.length + ')</span><span>Detay ↗</span></div><div class="ozet-chip-deger">' + paraFormat(donVisa) + '</div><div class="ozet-chip-alt">' + esc(ozetAltAciklama(donList.visa, true)) + '</div></div>');
      if (donCek !== 0) dk.push('<div class="ozet-chip cek-chip" data-arama-ozet="cek"><div class="ozet-chip-etiket"><span>Çek Tahsilat (' + donList.cek.length + ')</span><span>Detay ↗</span></div><div class="ozet-chip-deger">' + paraFormat(donCek) + '</div><div class="ozet-chip-alt">' + esc(ozetAltAciklama(donList.cek, false)) + '</div></div>');
      if (donSenet !== 0) dk.push('<div class="ozet-chip senet-chip" data-arama-ozet="senet"><div class="ozet-chip-etiket"><span>Senet Tahsilat (' + donList.senet.length + ')</span><span>Detay ↗</span></div><div class="ozet-chip-deger">' + paraFormat(donSenet) + '</div><div class="ozet-chip-alt">' + esc(ozetAltAciklama(donList.senet, false)) + '</div></div>');
      if (dk.length) donemKartHtml = '<div class="yatay-ozet-satir">' + dk.join('') + '</div>';
    }
    if (!bakiyeMi) {
      window._lastAramaDonOz = {
        nakit: { baslik: 'Nakit Tahsilat Dökümü', list: donList.nakit, top: donNakit },
        odeme: { baslik: 'Ödeme İşlemleri Dökümü', list: donList.odeme, top: donOdeme },
        gider: { baslik: 'Gider / Masraf Dökümü', list: donList.gider, top: donGider },
        visa: { baslik: 'Çekilen Visa Dökümü', list: donList.visa, top: donVisa },
        cek: { baslik: 'Çek Tahsilat Dökümü', list: donList.cek, top: donCek },
        senet: { baslik: 'Senet Tahsilat Dökümü', list: donList.senet, top: donSenet }
      };
    }

    var opCatMap = {};
    var opOrderMap = {};
    OPERATIONS.forEach(function (o, idx) {
      opCatMap[o.name] = o.cat;
      opOrderMap[o.name] = idx;
    });
    function grupKategoriBul(ad) {
      if (opCatMap[ad]) return opCatMap[ad];
      if (ad.indexOf('Banka Bakiye Düzelt') === 0) return 'banka';
      if (ad.indexOf('Kasa Transferi') === 0) return 'kasa';
      return 'diger';
    }
    var katSira = [
      { key: 'tahsilat', label: 'TAHSİLAT' },
      { key: 'odeme', label: 'ÖDEME' },
      { key: 'gider', label: 'GİDER' },
      { key: 'banka', label: 'BANKA' },
      { key: 'kredi', label: 'KREDİ KARTI' },
      { key: 'bakiye', label: 'BAKİYE' },
      { key: 'kasa', label: 'KASA TRANSFERİ' },
      { key: 'kapanis', label: 'KASA KAPANIŞ' },
      { key: 'diger', label: 'DİĞER' }
    ];
    var katGruplari = {};
    Object.keys(gruplar).forEach(function (ad) {
      var ck = grupKategoriBul(ad);
      if (!katGruplari[ck]) katGruplari[ck] = [];
      katGruplari[ck].push(ad);
    });
    var rozetler = katSira.map(function (kat) {
      var adlar = katGruplari[kat.key];
      if (!adlar || !adlar.length) return '';
      adlar.sort(function (a, b) {
        var oa = opOrderMap[a] != null ? opOrderMap[a] : 999;
        var ob = opOrderMap[b] != null ? opOrderMap[b] : 999;
        if (oa !== ob) return oa - ob;
        return a.localeCompare(b, 'tr');
      });
      var itemsHtml = adlar.map(function (ad) {
        var g = gruplar[ad];
        var cls = g.s === '+' ? 'gelir' : (g.s === '-' ? 'gider' : '');
        return '<span class="arama-kalem-rozet ' + cls + '">' + esc(ad) + ' (' + g.say + '): ' + g.s + paraFormat(g.top) + '</span>';
      }).join('');
      return '<div class="kalem-grup-satir">' +
        '<span class="kalem-grup-baslik ' + kat.key + '">' + esc(kat.label) + '</span>' +
        '<div class="kalem-grup-rozetler">' + itemsHtml + '</div>' +
      '</div>';
    }).join('');

    var tfoot = eslesen.length ? (
      '<tfoot class="arama-tfoot"><tr><td colspan="3" style="text-align:right;">TOPLAM (+ ' + paraFormat(arti) + ' | - ' + paraFormat(eksi) + '):</td>' +
      '<td style="text-align:right; color:' + (net >= 0 ? (bakiyeMi ? '#1558a8' : '#0f7644') : '#b92b27') + ';">' + netS + ' ' + paraFormat(Math.abs(net)) + '</td>' +
      '<td colspan="' + (kutuAcik ? 2 : 1) + '">(' + eslesen.length + ' kayıt)</td></tr></tfoot>'
    ) : '';

    var gosterLimit = bakiyeMi ? (ui.bakiyeLimit || SAYFA_BOYUTU) : (ui.aramaLimit || SAYFA_BOYUTU);
    var gosterilenEslesen = eslesen.slice(0, gosterLimit);

    var gunSonuData = null;
    var gunSonuNotHtml = '';
    if (!bakiyeMi) {
      var kasaEtiketNot = kasa === 'hepsi' ? (tumKasa ? 'Tüm Kasalar' : 'Yetkili Kasalar') : kasaAd(kasa);
      gunSonuData = gunSonuNakitHesapla(havuz, kasa, kasaEtiketNot);
      var notTarih = bit || (eslesen.length ? eslesen[0].tarih : bugunIso());
      var notBakiye = gunSonuNakitBul(gunSonuData, notTarih);
      var notCls = notBakiye < -0.004 ? ' negatif' : '';
      var notKasalarHtml = gunSonuKasaChipleriHtml(gunSonuData, notTarih);
      gunSonuNotHtml = '<div class="gun-sonu-not-bar">' +
        '<div class="gun-sonu-satir-ic">' +
          '<span>Not · Gün bitiminde kasa nakit (' + tarihTr(notTarih) + ' · ' + esc(kasaEtiketNot) + ')</span>' +
          '<span class="gun-sonu-not-tutar' + notCls + '">' + paraFormat(notBakiye) + '</span>' +
        '</div>' +
        notKasalarHtml +
      '</div>';
    }

    var canliCariKartHtml = '';
    if (bakiyeMi && v.kel && v.kel.trim()) {
      var matchCari = cariBul(v.kel.trim());
      if (matchCari) {
        var mcb = cariCanliBilgi(matchCari);
        var mbi = cariBakiyeBilgi(mcb.guncelBakiye);
        var mlbi = cariBakiyeBilgi(mcb.listeBakiye);
        canliCariKartHtml = '<div class="bakiye-canli-kart">' +
          '<div><strong>' + esc(mcb.ad) + '</strong>' +
            (Math.abs(mcb.legacyBakiye) > 0.004 ? '<span style="font-size:11px; color:#9c4a00; margin-left:8px;">(Kayıt defterine aktarılmamış eski bakiye var)</span>' : '') +
          '</div>' +
          '<div class="bakiye-canli-rakamlar">' +
            (Math.abs(mcb.listeBakiye) > 0.004 ? '<span class="cari-baz-bilgi">Devir: <strong>' + esc(mlbi.metin) + '</strong></span>' : '') +
            '<span class="cari-baz-bilgi">İşlemler (' + mcb.hareketAdet + '): <strong>' + esc(cariDeltaMetin(mcb.hareket)) + '</strong></span>' +
            '<span class="ac-bakiye-pill ' + mbi.cls + '" style="font-size:13px; padding:3px 10px;">Güncel Bakiye: ' + esc(mbi.metin) + '</span>' +
          '</div>' +
        '</div>';
      }
    }

    var rakamlarGoster = bakiyeMi || !rozetler || ozetAcik;

    return canliCariKartHtml + '<div class="sonuc-ozet-bar">' +
      '<div class="ozet-bar-ust">' +
        (rakamlarGoster ? (
          '<div class="ozet-bar-rakamlar">' +
            '<span>' + eslesen.length + ' kayıt</span>' +
            '<span class="arama-kalem-rozet gelir">+ ' + paraFormat(arti) + '</span>' +
            '<span class="arama-kalem-rozet gider">- ' + paraFormat(eksi) + '</span>' +
            '<span class="arama-kalem-rozet genel-toplam">' + (bakiyeMi ? 'LİSTE NETİ: ' : 'NET TOPLAM: ') + netS + ' ' + paraFormat(Math.abs(net)) + '</span>' +
          '</div>'
        ) : '') +
        (rozetler ? '<button type="button" class="aksiyon-btn" id="abOzetToggle" style="padding:4px 10px; font-size:12px; margin-left:auto;">' + (bakiyeMi ? 'Kalem Özeti ' : 'Dönem Özeti ') + (ozetAcik ? '▾' : '▸') + '</button>' : '') +
      '</div>' +
      gunSonuNotHtml +
      donemKartHtml +
      (ozetAcik && rozetler ? '<div class="arama-ozet-sag">' + rozetler + '</div>' : '') +
    '</div>' +
    tabloHtml(gosterilenEslesen, { ters: bakiyeMi, kasaRozet: true, tfoot: tfoot, gunSonuData: gunSonuData, bos: 'Arama kriterine uyan kayıt bulunamadı.' }) +
    dahaFazlaBarHtml(gosterilenEslesen.length, eslesen.length, bakiyeMi ? 'bakiye' : 'arama');
  }

  function renderAramaVeyaBakiye(bakiyeMi) {
    var kel = bakiyeMi ? ui.bakiyeKelime : ui.aramaKelime;
    var bas = bakiyeMi ? ui.bakiyeBas : ui.aramaBas;
    var bit = bakiyeMi ? ui.bakiyeBit : ui.aramaBit;
    var tur = bakiyeMi ? ui.bakiyeTur : ui.aramaTur;
    var kasa = bakiyeMi ? ui.bakiyeKasa : ui.aramaKasa;
    var kGor = kutuGorunurluk();
    var kAdet = (kGor.s ? 1 : 0) + (kGor.m ? 1 : 0) + (kGor.k ? 1 : 0);
    var kutuAcik = kAdet > 0;
    if (!kutuAcik || (!kGor.s && ui.aramaKutu.indexOf('s_') === 0) || (!kGor.m && ui.aramaKutu.indexOf('m_') === 0) || (!kGor.k && ui.aramaKutu.indexOf('k_') === 0)) {
      ui.aramaKutu = 'hepsi';
    }
    var kutuF = ui.aramaKutu;

    var tumKasa = kulTumKasalarYetkili();
    var kasaList = tumKasa ? data.kasalar.slice() : erisilebilirKasalar();
    if (tumKasa) {
      var silMap = (data.yetkiAyar && data.yetkiAyar.silinenKasalar) || {};
      var mevcutIds = kasaList.map(function (r) { return r.id; });
      Object.keys(silMap).forEach(function (sId) {
        if (mevcutIds.indexOf(sId) === -1 && data.kayitlar.some(function (k) { return k.kasaId === sId; })) {
          kasaList.push({ id: sId, ad: silMap[sId] + ' (Silinmiş)' });
        }
      });
    }
    if (!tumKasa && kasa !== 'hepsi' && !kasaList.some(function (r) { return r.id === kasa; })) {
      kasa = kasaList.length === 1 ? kasaList[0].id : 'hepsi';
      if (bakiyeMi) ui.bakiyeKasa = kasa; else ui.aramaKasa = kasa;
    }
    var turOpts = '<option value="">Tümü</option>' + OPERATIONS.filter(function (o) {
      return o.id !== 'kasa-transferi' && (
        isOpEnabled('yonetici', o.id) ||
        isOpEnabled('saha', o.id) ||
        data.kullanicilar.some(function (u) { return isKulOpEnabled(u, o.id); }) ||
        data.kayitlar.some(function (x) { return x.ad === o.name; })
      );
    }).map(function (o) {
      return '<option value="' + esc(o.name) + '"' + (tur === o.name ? ' selected' : '') + '>' + esc(o.name) + '</option>';
    }).join('') + (data.kayitlar.some(function (x) { return x.ad === 'Visa Kart Ödemesi'; })
      ? '<option value="Visa Kart Ödemesi"' + (tur === 'Visa Kart Ödemesi' ? ' selected' : '') + '>Visa Kart Ödemesi (Eski)</option>'
      : '');
    var kasaOpts = kasaList.length === 0
      ? '<option value="__none__">Yetkili Kasa Yok</option>'
      : (kasaList.length > 1 ? '<option value="hepsi"' + (kasa === 'hepsi' ? ' selected' : '') + '>Tüm Kasalar</option>' : '') +
        kasaList.map(function (r) {
          return '<option value="' + esc(r.id) + '"' + ((kasa === r.id || kasaList.length === 1) ? ' selected' : '') + '>' + esc(r.ad) + '</option>';
        }).join('');

    var kutuFilterList = ['hepsi:Hepsi'];
    if (kGor.s) kutuFilterList.push('s_bos:Siyah Boş', 's_dolu:Siyah İşaretli');
    if (kGor.m) kutuFilterList.push('m_bos:Mavi Boş', 'm_dolu:Mavi İşaretli');
    if (kGor.k) kutuFilterList.push('k_bos:Kırmızı Boş', 'k_dolu:Kırmızı İşaretli');

    var donemSecimHtml = !bakiyeMi ? (
      '<div class="donem-bar" style="margin-bottom:9px;">' +
        '<div class="donem-grup">' +
          [{ k: 'tumu', l: 'Tümü' }, { k: 'gun', l: 'Günlük' }, { k: 'hafta', l: 'Haftalık' }, { k: 'ay', l: 'Aylık' }, { k: 'yil', l: 'Yıllık' }].map(function (d) {
            return '<button type="button" class="donem-btn' + (ui.aramaDonem === d.k ? ' aktif' : '') + '" data-arama-donem="' + d.k + '">' + d.l + '</button>';
          }).join('') +
        '</div>' +
      '</div>'
    ) : '';

    var gBazBar = cariGlobalBaz();
    return '<div class="filtre-panel">' +
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">' +
        '<div class="form-etiket" style="margin:0;">' + (bakiyeMi ? 'Kartsız Cari Defter &amp; Bakiye Takibi (Tahsilat -, Satış/Borç +)' : 'Tüm İşlem Kayıtları &amp; Dönem Özeti') + '</div>' +
        '<div class="filtre-ust-araclar">' +
          (!bakiyeMi ? '<button type="button" id="abExcelBtn" class="aksiyon-btn excel-btn" style="padding:5px 10px; font-size:12px;">Excel İndir</button>' : '') +
          (!bakiyeMi ? '<button type="button" id="abPrintBtn" class="aksiyon-btn koyu" style="padding:5px 10px; font-size:12px;">A4 Yazdır</button>' : '') +
          (bakiyeMi && (gBazBar.tarih || gBazBar.ts) ? '<button type="button" id="abBazSonrasiBtn" class="aksiyon-btn cari-filtre-btn' + (ui.bakiyeSadeceBazSonrasi ? ' aktif' : '') + '" style="padding:5px 10px; font-size:12px;">' + (ui.bakiyeSadeceBazSonrasi ? 'Baz Sonrası: Açık' : 'Baz Sonrası (' + tarihTr(gBazBar.tarih || bugunIso()) + ')') + '</button>' : '') +
          (bakiyeMi && isYonetici() ? '<button type="button" id="abBakiyeExcelBtn" class="aksiyon-btn koyu" style="padding:5px 10px; font-size:12px;">Excel Toplu Yükle</button>' : '') +
          (!bakiyeMi && kutuAcik && isYonetici() ? '<button type="button" id="kutuAcKapatBtn" class="aksiyon-btn" style="padding:5px 10px; font-size:12px;">' + kutuBaslik(kGor) + ': Açık</button>' : '') +
        '</div>' +
      '</div>' +
      donemSecimHtml +
      '<div class="filtre-arama-satir">' +
        '<div class="filtre-alan"><label>' + (bakiyeMi ? 'Müşteri Adı / Açıklama' : 'Kelime, Tutar, Banka veya Personel') + '</label>' +
          '<div class="ac-wrap"><input type="text" id="abKelime" value="' + esc(kel) + '" autocomplete="off" placeholder="En az 3 harf yazın..."><ul id="abKelimeAc" class="ac-list" style="display:none;"></ul></div>' +
        '</div>' +
      '</div>' +
      '<div class="filtre-satiri">' +
        '<div class="filtre-alan"><label>Başlangıç</label><input type="date" id="abBas" value="' + esc(bas) + '"></div>' +
        '<div class="filtre-alan"><label>Bitiş</label><input type="date" id="abBit" value="' + esc(bit) + '"></div>' +
        '<div class="filtre-alan"><label>İşlem Türü</label><select id="abTur">' + turOpts + '</select></div>' +
        '<div class="filtre-alan"><label>Kasa</label><select id="abKasa">' + kasaOpts + '</select></div>' +
        (!bakiyeMi && kutuAcik ? '<div class="filtre-alan kutu-filtre-alan"><label>' + kutuBaslik(kGor) + '</label><select id="abKutu">' +
          kutuFilterList.map(function (x) {
            var p = x.split(':'); return '<option value="' + p[0] + '"' + (kutuF === p[0] ? ' selected' : '') + '>' + p[1] + '</option>';
          }).join('') + '</select></div>' : '') +
        '<button type="button" class="aksiyon-btn" id="abTemizleBtn">Temizle</button>' +
      '</div>' +
    '</div>' +
    '<div id="abSonucAlan">' + aramaSonucHtml(bakiyeMi) + '</div>';
  }

  function lisansOzetText() {
    if (!companyLicense) return 'Aktif Lisans';
    if (companyLicense.status === 'suspended') return 'Durduruldu';
    if (companyLicense.status === 'trial') {
      return 'Deneme' + (companyLicense.remainingDays != null ? ' (' + companyLicense.remainingDays + ' gün kaldı)' : '');
    }
    return companyLicense.expiresAt
      ? ('Lisanslı (Bitiş: ' + tarihTr(String(companyLicense.expiresAt).slice(0, 10)) + ')')
      : 'Lisanslı (Süresiz)';
  }

  function renderAyarlar() {
    if (!kulAyarlarYetkili()) return '<div class="liste-kart" style="text-align:center; color:#777;">Bu kullanıcı için Ayarlar sekmesi kapalı.</div>';
    var kAdet = kutuAdet();

    var ownerCard = (isProgramOwner && !companySession)
      ? '<div class="ayar-karti" style="border-color:#0d47a1; background:#f0f6fc;"><div><h3>Program Sahibi · Firma &amp; Lisans Yönetimi</h3><p>Kayıtlı firmaların lisans ve sürelerini yönetin, şifre sıfırlayın. Müşteri kayıtları firma onayı olmadan gizlidir.</p></div>' +
          '<div style="display:flex; flex-direction:column; gap:6px;">' +
            '<button type="button" class="ayar-btn koyu" id="openAdminPanelBtn">Firmaları &amp; Lisansları Yönet</button>' +
            '<button type="button" class="ayar-btn" id="openYeniFirmaAdminBtn">+ Yeni Müşteri Firması Aç</button>' +
          '</div>' +
        '</div>'
      : '';

    var destekAktif = Boolean(companySupportAccess && companySupportAccess.aktif);
    var destekModu = Boolean(companySupportAccess && companySupportAccess.destekModu);
    var destekBitisSaat = (destekAktif && companySupportAccess.bitisTarihi)
      ? new Date(companySupportAccess.bitisTarihi).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
      : '';
    var destekCard = '';
    if (destekModu) {
      destekCard =
        '<div class="ayar-karti" style="border-color:#1565c0; background:#e8f2fd;"><div><h3>Geçici Destek Erişimi Aktif</h3><p>Bu firmanın kayıtlarını firmanın verdiği geçici onay ile görüntülüyorsunuz' + (destekBitisSaat ? ' (Bitiş: <strong>' + esc(destekBitisSaat) + '</strong>)' : '') + '.</p></div>' +
          (cloudCompanies.length ? '<button type="button" class="ayar-btn koyu" id="ayarDestekDonBtn">Kendi Firmama Dön</button>' : '') +
        '</div>';
    } else if (isAnaYonetici() && !(isProgramOwner && !companySession)) {
      destekCard =
        '<div class="ayar-karti" style="border-color:' + (destekAktif ? '#1b7a46' : '#c7daed') + '; background:' + (destekAktif ? '#eefaf3' : '#f8fbff') + ';">' +
          '<div><h3>Teknik Destek Erişim İzni</h3><p>' +
            (destekAktif
              ? ('Program sahibi yardım amaçlı geçici erişim iznine sahip. İzin bitişi: <strong>' + esc(destekBitisSaat) + '</strong>.')
              : 'Firma kayıtlarınız tamamen gizlidir. Yalnızca yardım istediğinizde program sahibine geçici erişim izni verebilirsiniz.') +
          '</p></div>' +
          '<div style="display:flex; flex-direction:column; gap:7px;">' +
            '<div style="display:flex; align-items:center; justify-content:space-between; padding:6px 10px; border-radius:6px; background:#fff; border:1px solid #d2e2f2; font-size:12px;">' +
              '<span style="font-weight:600; color:#3e5975;">Gizlilik Durumu:</span>' +
              (destekAktif
                ? '<strong style="color:#0f7644;">Destek İzni Açık</strong>'
                : '<strong style="color:#1558a8;">Gizli (Yalnızca Siz)</strong>') +
            '</div>' +
            (destekAktif
              ? '<button type="button" class="ayar-btn" style="background:#fff5f5; color:#b71c1c; border-color:#ef9a9a;" id="revokeSupportBtn">Desteği Hemen Kapat</button>'
              : ('<div style="display:flex; gap:6px;">' +
                  '<select id="supportDurationSel" style="padding:6px 8px; border:1px solid #bfd3e7; border-radius:6px; font-size:12.5px; color:#0e2239; background:#fff;">' +
                    '<option value="1">1 Saat</option>' +
                    '<option value="4">4 Saat</option>' +
                    '<option value="24">24 Saat</option>' +
                  '</select>' +
                  '<button type="button" class="ayar-btn koyu" style="flex:1;" id="grantSupportBtn">Destek İzni Ver</button>' +
                '</div>')) +
          '</div>' +
        '</div>';
    }

    var oturumLabel = companySession
      ? ('Firma Girişi (' + esc(companySession.staffName || 'Kullanıcı') + ')')
      : (isProgramOwner ? 'Google Hesabı (Program Sahibi)' : 'Google Hesabı');

    var firmaBilgiCard =
      '<div class="ayar-karti"><div><h3>Firma Giriş &amp; Lisans Bilgileri</h3><p>Personelleriniz giriş ekranından Firma Kodu + kullanıcı adı + şifre ile doğrudan bağlanabilir.</p></div>' +
        '<div style="display:flex; flex-direction:column; gap:8px;">' +
          '<div style="display:flex; align-items:center; justify-content:space-between; background:#eef5fc; padding:8px 10px; border-radius:6px; border:1px solid #c7daed;">' +
            '<span style="font-size:12.5px; font-weight:600; color:#0e2239;">Firma Kodu:</span>' +
            '<code style="font-size:14px; font-weight:bold; color:#1558a8;">' + esc(activeCompanyCode) + '</code>' +
          '</div>' +
          '<div style="display:flex; align-items:center; justify-content:space-between; background:#f7fbff; padding:6px 10px; border-radius:6px; border:1px solid #d2e2f2; font-size:12px;">' +
            '<span style="font-weight:600; color:#3e5975;">Lisans Durumu:</span>' +
            '<strong style="color:#0f7644;">' + esc(lisansOzetText()) + '</strong>' +
          '</div>' +
          '<div style="display:flex; align-items:center; justify-content:space-between; background:#f7fbff; padding:6px 10px; border-radius:6px; border:1px solid #d2e2f2; font-size:12px;">' +
            '<span style="font-weight:600; color:#3e5975;">Aktif Oturum:</span>' +
            '<strong style="color:#1558a8;">' + oturumLabel + '</strong>' +
          '</div>' +
          (companySession
            ? '<div style="font-size:11.5px; line-height:1.4; color:#47627e; background:#f0f6fc; border:1px dashed #9ec2e6; border-radius:6px; padding:7px 9px;">' +
                '<strong>Program Sahibi</strong> (Firmalar &amp; Lisanslar) paneli yalnızca Google hesabıyla giriş yapıldığında açılır.' +
                '<button type="button" class="ayar-btn" id="switchToGoogleAuthBtn" style="margin-top:6px; border-color:#7fb5ea; color:#1558a8; background:#fff;">Google Girişine Geç</button>' +
              '</div>'
            : '') +
          '<button type="button" class="ayar-btn koyu" id="copyFirmaKodBtn">Firma Kodunu Kopyala</button>' +
        '</div>' +
      '</div>';

    var kGor = kutuVarsayilan();
    return '<div class="ayarlar-grid">' + ownerCard + destekCard + firmaBilgiCard +
      '<div class="ayar-karti"><div><h3>İşletme & Görünüm</h3><p>Aktif firma adını ve yönetici/varsayılan işaret kutularını (Siyah, Mavi, Kırmızı) ayarlayın. Kişiye özel kutu seçimi için <strong>Kullanıcıları Yönet</strong> veya <strong>Yetki &amp; Modülleri Ayarla</strong> ekranını kullanın.</p></div>' +
        '<div style="display:flex; flex-direction:column; gap:9px;">' +
          '<div style="display:flex; gap:6px;"><input type="text" id="setFirmaInp" value="' + esc(data.firmaAd) + '" style="flex:1; padding:7px; border:1px solid #bfd3e7; border-radius:6px; color:#0e2239;"><button type="button" class="aksiyon-btn koyu" id="setFirmaBtn">Kaydet</button></div>' +
          '<div style="display:flex; flex-direction:column; gap:6px;">' +
            '<span style="font-size:12.5px; font-weight:600; color:#0e2239;">Yönetici / Varsayılan İşaret Kutuları:</span>' +
            kutuSecimHtml('data-kutu-gor', kGor) +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ayar-karti"><div><h3>Sekme & İşlem Yetkileri</h3><p>Yönetici ve saha personeli için üst sekmeleri, kutuları ve İşlem Yap türlerini aç/kapat.</p></div><button type="button" class="ayar-btn yetki-btn" id="openModulModalBtn">Yetki &amp; Modülleri Ayarla</button></div>' +
      '<div class="ayar-karti"><div><h3>Kasalar & Saha Personeli</h3><p>Saha kasası aç, personel ata, kasa adını değiştir veya sil.</p></div><button type="button" class="ayar-btn yetki-btn" id="openKasaModalBtn">Kasaları Yönet</button></div>' +
      '<div class="ayar-karti"><div><h3>Kullanıcı & Şifreler</h3><p>Yönetici ve saha personeli ekle, şifre ve Kayıtlar/Bakiye yetkilerini düzenle.</p></div><button type="button" class="ayar-btn yetki-btn" id="openKulModalBtn">Kullanıcıları Yönet</button></div>' +
      '<div class="ayar-karti"><div><h3>Excel & Tam Yedek</h3><p>Kayıtları Excel (CSV) indir veya tüm veriyi JSON yedekle/yükle.</p></div>' +
        '<div style="display:flex; flex-direction:column; gap:6px;">' +
          '<button type="button" class="ayar-btn" id="csvIndirBtn">Excel (CSV) İndir</button>' +
          '<button type="button" class="ayar-btn koyu" id="yedekIndirBtn">Tam Yedek İndir (.json)</button>' +
          '<label class="ayar-btn" style="text-align:center; display:block;">Yedekten Geri Yükle<input type="file" id="yedekYukleInp" accept=".json" style="display:none;"></label>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function cariSonucHtml() {
    var tumu = cariListesi();
    var q = (ui.cariKelime || '').trim().toLocaleLowerCase('tr');
    var kelimeler = q ? q.split(/\s+/).filter(Boolean) : [];
    var tumBilgi = tumu.map(function (c, origIdx) {
      var cb = cariCanliBilgi(c);
      cb.origIdx = origIdx;
      return cb;
    });
    var hareketliToplam = tumBilgi.filter(function (cb) { return cb.toplamAdet > 0; }).length;
    var legacySay = tumBilgi.filter(function (cb) { return Math.abs(cb.legacyBakiye) > 0.004; }).length;
    var eslesen = tumBilgi.filter(function (cb) {
      if (ui.cariSadeceHareketli && cb.toplamAdet === 0) return false;
      if (!kelimeler.length) return true;
      var metin = (cb.ad + ' ' + (cb.not || '')).toLocaleLowerCase('tr');
      return kelimeler.every(function (w) { return metin.indexOf(w) !== -1; });
    });

    var topBorc = 0, topAlacak = 0, topHareket = 0, topHareketAdet = 0;
    eslesen.forEach(function (cb) {
      var b = Number(cb.guncelBakiye) || 0;
      if (b > 0) topBorc += b;
      else if (b < 0) topAlacak += Math.abs(b);
      topHareket += cb.hareket;
      topHareketAdet += cb.hareketAdet;
    });
    var netB = topBorc - topAlacak;
    var yon = isYonetici();
    var lim = ui.cariLimit || 50;
    var gosterilen = eslesen.slice(0, lim);
    var kalan = eslesen.length - gosterilen.length;

    var legacyBanner = (yon && legacySay > 0)
      ? '<div class="bakiye-canli-kart" style="background:#fff8ec; border-color:#f0c9a3; margin-bottom:8px;">' +
          '<span style="color:#7c3a00; font-size:12.5px;"><strong>' + legacySay + '</strong> caride henüz Bakiye Kayıtlarına aktarılmamış eski bakiye var. Geriye dönük <strong>Cari Devir</strong> kaydına dönüştürerek sol ve sağ toplamları birebir eşitleyin.</span>' +
          '<button type="button" class="aksiyon-btn koyu" id="cariLegacyAktarBtn" style="padding:5px 11px; font-size:12px;">Bakiye Kayıtlarına Aktar</button>' +
        '</div>'
      : '';

    var ozetBar = legacyBanner +
      '<div class="sonuc-ozet-bar">' +
        '<div class="ozet-bar-ust">' +
          '<div class="ozet-bar-rakamlar">' +
            '<span>' + eslesen.length + (eslesen.length !== tumu.length ? ' / ' + tumu.length : '') + ' müşteri</span>' +
            '<span class="arama-kalem-rozet" style="border-color:#f0c9a3; color:#9c4a00; background:#fff4ec;">Borç: ' + paraFormat(topBorc) + '</span>' +
            '<span class="arama-kalem-rozet gelir">Alacak: ' + paraFormat(topAlacak) + '</span>' +
            '<span class="arama-kalem-rozet genel-toplam">GÜNCEL NET: ' + paraFormat(netB) + '</span>' +
            (topHareketAdet > 0 ? '<span class="cari-baz-bilgi">İşlemler (' + topHareketAdet + '): <strong>' + esc(cariDeltaMetin(topHareket)) + '</strong></span>' : '') +
          '</div>' +
          '<div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">' +
            (hareketliToplam > 0 ? '<button type="button" id="cariHareketFiltreBtn" class="aksiyon-btn cari-filtre-btn' + (ui.cariSadeceHareketli ? ' aktif' : '') + '" style="padding:3px 9px; font-size:11.5px;">' + (ui.cariSadeceHareketli ? 'Hareket Olanlar (' + hareketliToplam + ') ✓' : 'Hareket Olanlar (' + hareketliToplam + ')') + '</button>' : '') +
            (data.yetkiAyar.cariGuncelleme ? '<span class="cari-baz-bilgi">Son Yükleme: <strong>' + esc(data.yetkiAyar.cariGuncelleme) + '</strong></span>' : '') +
          '</div>' +
        '</div>' +
      '</div>';

    if (!eslesen.length) {
      return ozetBar + '<div style="text-align:center; color:#54708f; padding:26px; background:#fff; border:1px solid #c7daed; border-radius:8px;">' +
        (tumu.length ? 'Aradığınız kritere uyan müşteri bulunamadı.' : 'Henüz müşteri bakiye listesi yüklenmedi. Yönetici Excel (.xlsx / .xls / .csv) dosyası yükleyebilir.') +
      '</div>';
    }

    var rows = gosterilen.map(function (cb, i) {
      var bi = cariBakiyeBilgi(cb.guncelBakiye);
      var altParts = [];
      if (Math.abs(cb.listeBakiye) > 0.004) altParts.push('Devir: ' + paraFormat(cb.listeBakiye));
      if (cb.hareketAdet > 0) altParts.push('İşlem: ' + cariDeltaMetin(cb.hareket) + ' (' + cb.hareketAdet + ')');
      var altTxt = altParts.length > 1
        ? '<div class="cari-alt-bilgi">' + esc(altParts.join(' · ')) + '</div>'
        : '';
      return '<tr>' +
        '<td style="width:48px; color:#54708f; font-size:12.5px;">' + (i + 1) + '</td>' +
        '<td><strong>' + esc(cb.ad) + '</strong>' + (cb.not ? '<div style="font-size:11.5px; color:#54708f; margin-top:2px;">' + esc(cb.not) + '</div>' : '') + '</td>' +
        '<td style="text-align:right; white-space:nowrap;"><span class="ac-bakiye-pill ' + bi.cls + '" style="font-size:13px; padding:3px 9px;">' + esc(bi.metin) + '</span>' + altTxt + '</td>' +
        '<td style="text-align:right; white-space:nowrap;">' +
          '<button type="button" class="aksiyon-btn" style="padding:4px 9px; font-size:12px;" data-cari-ekstre="' + esc(cb.ad) + '">Ekstre</button> ' +
          '<button type="button" class="aksiyon-btn" style="padding:4px 9px; font-size:12px;" data-cari-islem="' + esc(cb.ad) + '">İşlem Yap</button>' +
          (yon ? ' <button type="button" class="islem-btn sil-btn" data-cari-sil="' + cb.origIdx + '" title="Listeden Kaldır">Sil</button>' : '') +
        '</td>' +
      '</tr>';
    }).join('');

    var mob = gosterilen.map(function (cb) {
      var bi = cariBakiyeBilgi(cb.guncelBakiye);
      var altParts = [];
      if (Math.abs(cb.listeBakiye) > 0.004) altParts.push('Devir: ' + paraFormat(cb.listeBakiye));
      if (cb.hareketAdet > 0) altParts.push('İşlem: ' + cariDeltaMetin(cb.hareket));
      var altTxt = altParts.length > 1
        ? '<div class="cari-alt-bilgi" style="text-align:right;">' + esc(altParts.join(' · ')) + '</div>'
        : '';
      return '<div class="mobil-kart">' +
        '<div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">' +
          '<div><strong>' + esc(cb.ad) + '</strong>' + (cb.not ? '<div style="font-size:11.5px; color:#54708f; margin-top:2px;">' + esc(cb.not) + '</div>' : '') + '</div>' +
          '<div style="text-align:right;"><span class="ac-bakiye-pill ' + bi.cls + '" style="font-size:12.5px;">' + esc(bi.metin) + '</span>' + altTxt + '</div>' +
        '</div>' +
        '<div style="display:flex; justify-content:flex-end; gap:6px; margin-top:8px; padding-top:7px; border-top:1px dashed #d6e4f2;">' +
          '<button type="button" class="aksiyon-btn" style="padding:4px 10px; font-size:12px;" data-cari-ekstre="' + esc(cb.ad) + '">Ekstre</button>' +
          '<button type="button" class="aksiyon-btn" style="padding:4px 10px; font-size:12px;" data-cari-islem="' + esc(cb.ad) + '">İşlem Yap</button>' +
          (yon ? '<button type="button" class="islem-btn sil-btn" data-cari-sil="' + cb.origIdx + '">Sil</button>' : '') +
        '</div>' +
      '</div>';
    }).join('');

    var dahaBar = kalan > 0
      ? '<div class="daha-fazla-bar">' +
          '<span class="daha-fazla-bilgi">İlk <strong>' + gosterilen.length + '</strong> / <strong>' + eslesen.length + '</strong> müşteri gösteriliyor.</span>' +
          '<div class="daha-fazla-butonlar">' +
            '<button type="button" class="aksiyon-btn koyu" data-cari-daha="50">Devamını Göster (+' + Math.min(50, kalan) + ')</button>' +
            (kalan > 50 ? '<button type="button" class="aksiyon-btn" data-cari-daha="tumu">Tümünü Göster (' + kalan + ')</button>' : '') +
          '</div>' +
        '</div>'
      : '';

    return ozetBar +
      '<div class="tablo-sarmal"><table><thead><tr><th style="width:48px;">#</th><th>Müşteri / Cari Adı</th><th style="text-align:right; width:215px;">Güncel Bakiye</th><th style="text-align:right; width:215px;">İşlem</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="mobil-liste">' + mob + '</div>' +
      dahaBar;
  }

  function renderCariListesi() {
    var yon = isYonetici();
    var hasList = cariListesi().length > 0;
    return '<div class="filtre-panel">' +
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">' +
        '<div><div class="form-etiket" style="margin:0;">Müşteri Bakiye Listesi</div>' +
        '<div style="font-size:12px; color:#47627e; margin-top:2px;">Buradan veya Excel ile girilen borç/alacak bakiyeleri geriye dönük <strong>Cari Devir</strong> kaydı olarak Bakiye İşlemlerine düşer; listedeki rakam ve işlem toplamı her zaman birebir aynı kalır.</div></div>' +
        (yon ? (
          '<div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">' +
            '<label class="aksiyon-btn koyu" style="padding:6px 12px; font-size:12.5px; cursor:pointer;">Excel / CSV Yükle (.xlsx/.xls/.csv)<input type="file" id="cariExcelInp" accept=".xlsx,.xls,.csv,.txt" style="display:none;"></label>' +
            (hasList ? '<button type="button" class="aksiyon-btn" id="cariTemizleListeBtn" style="color:#b92b27; border-color:#ecc6c5;">Listeyi Temizle</button>' : '') +
          '</div>'
        ) : '') +
      '</div>' +
      '<div class="filtre-arama-satir">' +
        '<div class="filtre-alan"><label>Müşteri Ara</label>' +
          '<div class="ac-wrap"><input type="text" id="cariAraInp" value="' + esc(ui.cariKelime) + '" autocomplete="off" placeholder="Müşteri adı yazın (en az 3 harf yazınca öneri açılır)..."><ul id="cariAraAc" class="ac-list" style="display:none;"></ul></div>' +
        '</div>' +
      '</div>' +
      (yon ? (
        '<div class="filtre-satiri" style="padding-top:8px; border-top:1px dashed #d1e2f2;">' +
          '<div class="filtre-alan" style="flex:2 1 200px;"><label>Hızlı Müşteri Ekle / Güncelle</label><input type="text" id="cariYeniAd" placeholder="Örn: Yılmaz Tekstil Ltd."></div>' +
          '<div class="filtre-alan" style="flex:1 1 130px;"><label>Bakiye (- ise Alacak)</label><input type="text" id="cariYeniBakiye" inputmode="decimal" placeholder="Örn: 12500"></div>' +
          '<div class="filtre-alan" style="flex:1 1 140px;"><label>Not / Telefon (Opsiyonel)</label><input type="text" id="cariYeniNot" placeholder="Not..."></div>' +
          '<button type="button" class="aksiyon-btn koyu" id="cariYeniEkleBtn">+ Listeye Ekle</button>' +
        '</div>'
      ) : '') +
    '</div>' +
    '<div id="cariSonucAlan">' + cariSonucHtml() + '</div>';
  }

  function render() {
    if ((ui.sekme === 'arama' && !kulAramaYetkili()) || (ui.sekme === 'bakiye' && !kulBakiyeYetkili()) || (ui.sekme === 'cari' && !kulCariYetkili()) || (ui.sekme === 'ayarlar' && !kulAyarlarYetkili())) {
      ui.sekme = 'islem';
    }
    saveUiViewState();
    renderTop();
    var mc = document.getElementById('mainContent');
    if (ui.sekme === 'bilgiler') mc.innerHTML = renderBilgiler();
    else if (ui.sekme === 'islem') mc.innerHTML = renderIslem();
    else if (ui.sekme === 'arama') mc.innerHTML = renderAramaVeyaBakiye(false);
    else if (ui.sekme === 'bakiye') mc.innerHTML = renderAramaVeyaBakiye(true);
    else if (ui.sekme === 'cari') mc.innerHTML = renderCariListesi();
    else if (ui.sekme === 'ayarlar') mc.innerHTML = renderAyarlar();
    bindEvents();
    ensureHistoryGuard();
  }

  // Mobil geri tuşu desteği (modal kapat -> önceki sekme -> çift geri ile çık)
  var _histSeeded = false;
  var _inPopState = false;
  var _modalPushed = false;
  var _exitArmedUntil = 0;
  var _exitToastTimer = null;

  function showExitToast(msg) {
    var el = document.getElementById('exitToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'exitToast';
      el.className = 'exit-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('goster');
    if (_exitToastTimer) clearTimeout(_exitToastTimer);
    _exitToastTimer = setTimeout(function () {
      el.classList.remove('goster');
    }, 2200);
  }
  function appGorunurMu() {
    var r = document.getElementById('appRoot');
    return !!(r && r.style.display !== 'none');
  }
  function ensureHistoryGuard() {
    if (typeof window === 'undefined' || !window.history || !window.history.pushState) return;
    if (_histSeeded || !appGorunurMu()) return;
    try {
      window.history.replaceState({ ertukasa: true, root: true, sekme: ui.sekme, modal: false }, '');
      window.history.pushState({ ertukasa: true, root: false, sekme: ui.sekme, modal: false }, '');
      _histSeeded = true;
    } catch (e) {}
  }
  function sekmeGecmisiEkle(sekmeKey) {
    if (typeof window === 'undefined' || !window.history || !window.history.pushState) return;
    if (_inPopState || !appGorunurMu()) return;
    ensureHistoryGuard();
    try {
      var st = window.history.state;
      if (st && st.ertukasa && !st.root && !st.modal && st.sekme === sekmeKey) return;
      window.history.pushState({ ertukasa: true, root: false, sekme: sekmeKey, modal: false }, '');
    } catch (e) {}
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('popstate', function (e) {
      if (!appGorunurMu()) return;
      var fv = document.getElementById('fotoViewerOverlay');
      if (fv) {
        if (typeof fv.__kapat === 'function') fv.__kapat(true);
        else fv.remove();
        return;
      }
      var mAcik = !!document.getElementById('mArka');
      if (mAcik) {
        closeModal(true);
        return;
      }
      var st = e.state;
      if (st && st.ertukasa && !st.root && st.sekme) {
        if (st.sekme !== ui.sekme) {
          _inPopState = true;
          ui.sekme = st.sekme;
          ui.seciliKayitId = null;
          render();
          _inPopState = false;
        }
        return;
      }
      if (st && st.ertukasa && st.root) {
        if (Date.now() < _exitArmedUntil) {
          _exitArmedUntil = 0;
          try { window.history.back(); } catch (err) {}
          return;
        }
        _exitArmedUntil = Date.now() + 2500;
        try {
          window.history.pushState({ ertukasa: true, root: false, sekme: ui.sekme, modal: false }, '');
        } catch (err) {}
        showExitToast('Çıkmak için tekrar geri basın');
      }
    });
  }

  function showModal(html, dar, keepScroll) {
    var mc = document.getElementById('modalContainer');
    var existingKutu = keepScroll ? mc.querySelector('.modal-kutu') : null;
    if (existingKutu) {
      var savedScrollTop = existingKutu.scrollTop;
      var savedWinY = window.scrollY || window.pageYOffset || 0;
      existingKutu.className = 'modal-kutu' + (dar ? ' dar' : '');
      existingKutu.innerHTML = html;
      existingKutu.scrollTop = savedScrollTop;
      if (window.scrollY !== savedWinY) window.scrollTo(0, savedWinY);
      requestAnimationFrame(function () {
        existingKutu.scrollTop = savedScrollTop;
      });
      return;
    }
    mc.innerHTML =
      '<div class="modal-arka" id="mArka"><div class="modal-kutu' + (dar ? ' dar' : '') + '">' + html + '</div></div>';
    document.getElementById('mArka').addEventListener('mousedown', function (e) {
      if (e.target.id === 'mArka') closeModal();
    });
    if (!_modalPushed && appGorunurMu() && window.history && window.history.pushState) {
      ensureHistoryGuard();
      try {
        window.history.pushState({ ertukasa: true, root: false, sekme: ui.sekme, modal: true }, '');
        _modalPushed = true;
      } catch (e) {}
    }
  }
  function setPrintPageRule(cssText) {
    var st = document.getElementById('printPageStyle');
    if (!st) {
      st = document.createElement('style');
      st.id = 'printPageStyle';
      document.head.appendChild(st);
    }
    st.textContent = cssText || '';
  }
  function closeModal(fromPop) {
    document.getElementById('modalContainer').innerHTML = '';
    document.body.classList.remove('makbuz-acik', 'yazdir-a4', 'yazdir-rapor-a4', 'yazdir-80mm', 'yazdir-58mm');
    setPrintPageRule('');
    if (_modalPushed) {
      _modalPushed = false;
      if (fromPop !== true && window.history && window.history.replaceState && window.history.state && window.history.state.modal) {
        try {
          window.history.replaceState({ ertukasa: true, root: false, sekme: ui.sekme, modal: false }, '');
        } catch (e) {}
      }
    }
  }
  function showConfirm(baslik, mesaj, onayBtn, cb) {
    showModal(
      '<div class="modal-ust"><h2>' + esc(baslik) + '</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
      '<p style="font-size:14px; margin:0 0 16px;">' + esc(mesaj) + '</p>' +
      '<div style="display:flex; gap:8px;"><button type="button" class="aksiyon-btn koyu" style="flex:1;" id="mOk">' + esc(onayBtn) + '</button><button type="button" class="aksiyon-btn" id="mIptal">Vazgeç</button></div>',
      true
    );
    document.getElementById('mKapat').onclick = closeModal;
    document.getElementById('mIptal').onclick = closeModal;
    document.getElementById('mOk').onclick = function () { closeModal(); cb(); };
  }

  function bulKayit(id) {
    return data.kayitlar.find(function (x) { return x.id === id; }) || null;
  }

  function kayitSilOnayla(id, onAfter) {
    var k = bulKayit(id);
    if (!k || !kayitYetkili(k)) return;
    var trf = transferMi(k);
    var devirMi = devirKaydiMi(k);
    var mesaj = devirMi
      ? 'Karşı kasadaki eş transfer kaydı silinecek ve devredilen işlemler ile bakiye kaynak kasaya geri yüklenecek. Onaylıyor musunuz?'
      : (trf ? 'Karşı kasadaki eş transfer kaydı da silinecek. Onaylıyor musunuz?' : '"' + k.aciklama + '" (' + paraFormat(k.tutar) + ') silinsin mi?');
    showConfirm(trf ? 'Kasa Transferini Sil' : 'Kaydı Sil', mesaj, 'Sil', function () {
      var ids = [k.id];
      if (k.esId) ids.push(k.esId);
      var silinenler = data.kayitlar.filter(function (x) { return ids.indexOf(x.id) !== -1; });
      data.kayitlar = data.kayitlar.filter(function (x) { return ids.indexOf(x.id) === -1; });

      var geriSay = 0;
      if (devirMi) {
        var devirIds = [], kaynakKasalar = [];
        silinenler.forEach(function (x) {
          if (x.devirId && devirIds.indexOf(x.devirId) === -1) devirIds.push(x.devirId);
          var kk = x.ad === 'Kasa Transferi (Giden)' ? x.kasaId : x.kaynakKasa;
          if (kk && kaynakKasalar.indexOf(kk) === -1) kaynakKasalar.push(kk);
        });
        data.kayitlar.forEach(function (r) {
          if (devirIds.length) {
            if (r.devirId && devirIds.indexOf(r.devirId) !== -1) {
              r.teslimEdildi = false;
              delete r.devirId;
              geriSay++;
            }
          } else if (r.teslimEdildi && !transferMi(r) && kaynakKasalar.indexOf(r.kasaId) !== -1 && !kayitAktifDevirdeMi(r)) {
            r.teslimEdildi = false;
            delete r.devirId;
            geriSay++;
          }
        });
      }

      save();
      if (onAfter) onAfter();
      toast(geriSay > 0 ? ('Transfer silindi, ' + geriSay + ' işlem ve bakiye kasaya geri yüklendi.') : 'Kayıt silindi.');
    });
  }

  function devredilenModalAc(ks) {
    function cizDevredilen() {
      var list = data.kayitlar.filter(function (k) { return k.kasaId === ks.id && k.teslimEdildi && !transferMi(k); });
      var rows = list.map(function (k) {
        var s = normalIsaret(k);
        return '<tr><td>' + tarihTr(k.tarih) + '</td><td><strong>' + esc(k.ad) + '</strong></td><td>' + esc(k.aciklama || '-') + '</td>' +
          '<td class="' + (s === '-' ? 'tutar-gider' : 'tutar-gelir') + '">' + s + ' ' + paraFormat(k.tutar) + '</td>' +
          '<td style="text-align:center;"><button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:12px;" data-geri-id="' + k.id + '">Geri Al</button></td></tr>';
      }).join('') || '<tr><td colspan="5" style="text-align:center; color:#888;">Devredilmiş işlem yok.</td></tr>';
      var topNakit = list.reduce(function (s, k) { return s + nakitEtkisi(k); }, 0);
      showModal(
        '<div class="modal-ust"><h2>DEVREDİLMİŞ İŞLEMLER (' + esc(ks.ad) + ')</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px; font-size:13px;">' +
          '<span>Toplam <strong>' + list.length + '</strong> devredilmiş işlem (Nakit etkisi: <strong>' + paraFormat(topNakit) + '</strong>)</span>' +
          (list.length ? '<button type="button" class="aksiyon-btn turuncu" id="tumunuGeriAlBtn">Tümünü Kasaya Geri Al</button>' : '') +
        '</div>' +
        '<div class="tablo-sarmal" style="display:block;"><table><thead><tr><th>Tarih</th><th>İşlem</th><th>Açıklama</th><th style="text-align:right;">Tutar</th><th style="text-align:center; width:100px;">İşlem</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
      );
      document.getElementById('mKapat').onclick = closeModal;
      document.querySelectorAll('[data-geri-id]').forEach(function (btn) {
        btn.onclick = function () {
          var id = Number(btn.getAttribute('data-geri-id'));
          var rec = bulKayit(id);
          if (rec) { rec.teslimEdildi = false; delete rec.devirId; }
          save(); render(); cizDevredilen();
          toast('İşlem kasaya geri alındı.');
        };
      });
      var tumBtn = document.getElementById('tumunuGeriAlBtn');
      if (tumBtn) tumBtn.onclick = function () {
        var say = 0;
        data.kayitlar.forEach(function (k) {
          if (k.kasaId === ks.id && k.teslimEdildi && !transferMi(k)) {
            k.teslimEdildi = false; delete k.devirId; say++;
          }
        });
        save(); closeModal(); render();
        toast(say + ' işlem kasaya geri alındı.');
      };
    }
    cizDevredilen();
  }

  function bleTrTemizle(s) {
    return String(s || '')
      .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
      .replace(/ü/g, 'u').replace(/Ü/g, 'U')
      .replace(/ş/g, 's').replace(/Ş/g, 'S')
      .replace(/ı/g, 'i').replace(/İ/g, 'I')
      .replace(/ö/g, 'o').replace(/Ö/g, 'O')
      .replace(/ç/g, 'c').replace(/Ç/g, 'C')
      .replace(/₺/g, 'TL').replace(/➔/g, '->')
      .replace(/[^\x20-\x7E\r\n]/g, ' ');
  }

  function bleKelimeSar(text, maxWidth, measureFn) {
    var str = String(text || '').trim() || '-';
    var words = str.split(/\s+/);
    var lines = [];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var candidate = cur ? (cur + ' ' + w) : w;
      if (measureFn(candidate) <= maxWidth) {
        cur = candidate;
      } else {
        if (cur) { lines.push(cur); cur = ''; }
        if (measureFn(w) <= maxWidth) {
          cur = w;
        } else {
          var part = '';
          for (var c = 0; c < w.length; c++) {
            var nextPart = part + w[c];
            if (part && measureFn(nextPart) > maxWidth) {
              lines.push(part);
              part = w[c];
            } else {
              part = nextPart;
            }
          }
          cur = part;
        }
      }
    }
    if (cur) lines.push(cur);
    return lines.length ? lines : ['-'];
  }

  function makbuzMetinBytesOlustur(k, baslik, bankaM, kagit) {
    var cols = kagit === '58mm' ? 32 : 48;
    var tekCizgi = new Array(cols + 1).join('-');
    var ciftCizgi = new Array(cols + 1).join('=');
    var padSatir = function (lbl, val) {
      var l = bleTrTemizle(lbl);
      var v = bleTrTemizle(val);
      var maxFirst = Math.max(8, cols - l.length - 1);
      var wrapped = bleKelimeSar(v, maxFirst, function (s) { return s.length; });
      var out = [];
      var spaceCnt = Math.max(1, cols - l.length - wrapped[0].length);
      out.push(l + new Array(spaceCnt + 1).join(' ') + wrapped[0]);
      for (var i = 1; i < wrapped.length; i++) {
        var leftPad = Math.max(0, cols - wrapped[i].length);
        out.push(new Array(leftPad + 1).join(' ') + wrapped[i]);
      }
      return out.join('\n') + '\n';
    };
    var tutarStr = bleTrTemizle(paraFormat(k.tutar));
    var tutarCols = Math.floor(cols / 2);
    var tutarLbl = 'TUTAR:';
    var tutarBosluk = Math.max(1, tutarCols - tutarLbl.length - tutarStr.length);
    var tutarSatir = tutarLbl + new Array(tutarBosluk + 1).join(' ') + tutarStr;

    var seq = [
      '\x1B\x40',
      '\x1B\x61\x01',
      bleTrTemizle(data.firmaAd) + '\n',
      '\x1B\x21\x18' + bleTrTemizle(baslik) + '\x1B\x21\x00\n',
      ciftCizgi + '\n',
      '\x1B\x61\x00',
      padSatir('Tarih:', tarihTr(k.tarih)),
      tekCizgi + '\n',
      padSatir('Kasa:', kasaAd(k.kasaId)),
      tekCizgi + '\n',
      padSatir('Islem:', k.ad),
      tekCizgi + '\n',
      padSatir('Banka / Hesap:', bankaM),
      tekCizgi + '\n',
      padSatir('Aciklama:', k.aciklama || '-'),
      ciftCizgi + '\n',
      '\x1D\x21\x11' + tutarSatir + '\x1D\x21\x00\n',
      ciftCizgi + '\n\n\n\n',
      '\x1B\x64\x02'
    ].join('');
    var bytes = new Uint8Array(seq.length);
    for (var i = 0; i < seq.length; i++) bytes[i] = seq.charCodeAt(i) & 0xFF;
    return bytes;
  }

  function makbuzCanvasCiz(k, baslik, bankaM, kagit, renkliMi) {
    var widthPx = renkliMi ? 720 : (kagit === '58mm' ? 384 : 576);
    var dar = !renkliMi && kagit === '58mm';
    var outerPad = renkliMi ? 18 : (dar ? 6 : 8);
    var innerPad = renkliMi ? 24 : (dar ? 12 : 18);
    var contentW = widthPx - (outerPad + innerPad) * 2;
    var fontStack = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

    var firmFontPx = renkliMi ? 21 : (dar ? 15 : 20);
    var titleFontPx = renkliMi ? 30 : (dar ? 21 : 28);
    var rowFontPx = renkliMi ? 22 : (dar ? 16 : 21);
    var rowLineH = renkliMi ? 31 : (dar ? 22 : 29);
    var tutarFontPx = renkliMi ? 28 : (dar ? 20 : 27);

    var canvas = document.createElement('canvas');
    canvas.width = widthPx;
    canvas.height = 1400;
    var ctx = canvas.getContext('2d');

    var rows = [
      { l: 'Tarih:', v: tarihTr(k.tarih) },
      { l: 'Kasa:', v: kasaAd(k.kasaId) },
      { l: 'İşlem:', v: String(k.ad || '-') },
      { l: 'Banka / Hesap:', v: String(bankaM || '-') },
      { l: 'Açıklama:', v: String(k.aciklama || '-') }
    ];

    var rowMeta = rows.map(function (r) {
      ctx.font = '400 ' + rowFontPx + 'px ' + fontStack;
      var lblW = Math.ceil(ctx.measureText(r.l).width);
      var maxValW = Math.max(90, contentW - lblW - (dar ? 10 : 18));
      ctx.font = '700 ' + rowFontPx + 'px ' + fontStack;
      var lines = bleKelimeSar(r.v, maxValW, function (s) { return ctx.measureText(s).width; });
      return { l: r.l, lines: lines };
    });

    var firmLines = (function () {
      ctx.font = '600 ' + firmFontPx + 'px ' + fontStack;
      return bleKelimeSar(data.firmaAd || '', contentW, function (s) { return ctx.measureText(s).width; });
    })();

    var y = outerPad + innerPad;
    y += firmLines.length * (firmFontPx + 4);
    y += titleFontPx + 14;
    rowMeta.forEach(function (rm) {
      y += Math.max(1, rm.lines.length) * rowLineH + (renkliMi ? 16 : 12);
    });
    var tutarBoxH = renkliMi ? 62 : (dar ? 44 : 54);
    y += (renkliMi ? 10 : 8) + tutarBoxH + innerPad + outerPad;

    var heightPx = Math.ceil(y);
    canvas.height = heightPx;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, widthPx, heightPx);

    // Dış kesikli makbuz çerçevesi
    ctx.save();
    ctx.strokeStyle = renkliMi ? '#7a98b8' : '#000000';
    ctx.lineWidth = renkliMi ? 2.5 : 2;
    ctx.setLineDash([8, 5]);
    ctx.strokeRect(outerPad + 1, outerPad + 1, widthPx - (outerPad + 1) * 2, heightPx - (outerPad + 1) * 2);
    ctx.restore();

    var curY = outerPad + innerPad;
    var leftX = outerPad + innerPad;
    var rightX = widthPx - outerPad - innerPad;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = renkliMi ? '#556e88' : '#000000';
    ctx.font = '600 ' + firmFontPx + 'px ' + fontStack;
    firmLines.forEach(function (fl) {
      ctx.fillText(fl, widthPx / 2, curY);
      curY += firmFontPx + 4;
    });

    ctx.fillStyle = renkliMi ? '#0e2239' : '#000000';
    ctx.font = '700 ' + titleFontPx + 'px ' + fontStack;
    ctx.fillText(baslik, widthPx / 2, curY);
    curY += titleFontPx + 8;

    ctx.strokeStyle = renkliMi ? '#0e2239' : '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftX, curY);
    ctx.lineTo(rightX, curY);
    ctx.stroke();
    curY += renkliMi ? 14 : 10;

    rowMeta.forEach(function (rm, idx) {
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillStyle = renkliMi ? '#3e5975' : '#000000';
      ctx.font = '400 ' + rowFontPx + 'px ' + fontStack;
      ctx.fillText(rm.l, leftX, curY);

      ctx.textAlign = 'right';
      ctx.fillStyle = renkliMi ? '#0e2239' : '#000000';
      ctx.font = '700 ' + rowFontPx + 'px ' + fontStack;
      rm.lines.forEach(function (ln, li) {
        ctx.fillText(ln, rightX, curY + li * rowLineH);
      });

      curY += Math.max(1, rm.lines.length) * rowLineH + (renkliMi ? 7 : 5);
      if (idx < rowMeta.length - 1) {
        ctx.save();
        ctx.strokeStyle = renkliMi ? '#dce9f6' : '#000000';
        ctx.lineWidth = renkliMi ? 1.5 : 1;
        if (!renkliMi) ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(leftX, curY);
        ctx.lineTo(rightX, curY);
        ctx.stroke();
        ctx.restore();
        curY += renkliMi ? 9 : 7;
      } else {
        curY += renkliMi ? 8 : 6;
      }
    });

    // Alt TUTAR kutusu
    if (renkliMi) {
      ctx.fillStyle = '#eef5fc';
      ctx.fillRect(leftX, curY, contentW, tutarBoxH);
      ctx.strokeStyle = '#9ec2e6';
      ctx.lineWidth = 2;
      ctx.strokeRect(leftX, curY, contentW, tutarBoxH);
    } else {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3;
      ctx.strokeRect(leftX, curY, contentW, tutarBoxH);
    }

    var tutarMidY = curY + tutarBoxH / 2;
    ctx.fillStyle = renkliMi ? '#0e2239' : '#000000';
    ctx.textBaseline = 'middle';
    ctx.font = '700 ' + tutarFontPx + 'px ' + fontStack;
    ctx.textAlign = 'left';
    ctx.fillText('TUTAR:', leftX + (renkliMi ? 16 : (dar ? 8 : 12)), tutarMidY);
    ctx.textAlign = 'right';
    ctx.fillText(paraFormat(k.tutar), rightX - (renkliMi ? 16 : (dar ? 8 : 12)), tutarMidY);

    return canvas;
  }

  function makbuzRasterBytesOlustur(k, baslik, bankaM, kagit) {
    var canvas = makbuzCanvasCiz(k, baslik, bankaM, kagit, false);
    var widthPx = canvas.width;
    var heightPx = canvas.height;
    var ctx = canvas.getContext('2d');
    var imgData = ctx.getImageData(0, 0, widthPx, heightPx).data;
    var widthBytes = widthPx / 8;
    var rasterLen = widthBytes * heightPx;
    var header = [0x1B, 0x40, 0x1B, 0x61, 0x00, 0x1D, 0x76, 0x30, 0x00,
      widthBytes & 0xFF, (widthBytes >> 8) & 0xFF,
      heightPx & 0xFF, (heightPx >> 8) & 0xFF];
    var footer = [0x1B, 0x64, 0x04];
    var out = new Uint8Array(header.length + rasterLen + footer.length);
    out.set(header, 0);

    var offset = header.length;
    for (var py = 0; py < heightPx; py++) {
      for (var bx = 0; bx < widthBytes; bx++) {
        var bVal = 0;
        for (var bit = 0; bit < 8; bit++) {
          var px = bx * 8 + bit;
          var pIdx = (py * widthPx + px) * 4;
          var alpha = imgData[pIdx + 3];
          var lum = 0.299 * imgData[pIdx] + 0.587 * imgData[pIdx + 1] + 0.114 * imgData[pIdx + 2];
          if (alpha > 128 && lum < 170) {
            bVal |= (0x80 >> bit);
          }
        }
        out[offset++] = bVal;
      }
    }
    out.set(footer, offset);
    return out;
  }

  function makbuzPngBlobVeDosya(k, baslik, bankaM) {
    var canvas = makbuzCanvasCiz(k, baslik, bankaM, '80mm', true);
    var dataUrl = canvas.toDataURL('image/png');
    var parts = dataUrl.split(',');
    var bin = atob(parts[1] || '');
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var blob = new Blob([arr], { type: 'image/png' });
    var temizTarih = String(k.tarih || 'makbuz').replace(/[^0-9-]/g, '');
    var dosyaAdi = 'dekont-' + temizTarih + '-' + String(k.id || '1') + '.png';
    var file = null;
    try {
      file = new File([blob], dosyaAdi, { type: 'image/png' });
    } catch (e) {
      file = null;
    }
    return { dataUrl: dataUrl, blob: blob, file: file, dosyaAdi: dosyaAdi };
  }

  function makbuzWpMetin(k, baslik, bankaM) {
    return [
      '*' + (data.firmaAd || 'ErtuKasa') + '*',
      '*' + baslik + '*',
      '------------------------------',
      'Tarih: ' + tarihTr(k.tarih),
      'Kasa: ' + kasaAd(k.kasaId),
      'İşlem: ' + (k.ad || '-'),
      'Banka / Hesap: ' + (bankaM || '-'),
      'Açıklama: ' + (k.aciklama || '-'),
      '------------------------------',
      '*TUTAR: ' + paraFormat(k.tutar) + '*'
    ].join('\n');
  }

  function bleYazdirMakbuz(k, baslik, bankaM, secenek) {
    var kagit = (secenek && secenek.kagit) === '58mm' ? '58mm' : '80mm';
    var mod = (secenek && secenek.mod) === 'metin' ? 'metin' : 'gorsel';
    var msgEl = document.getElementById('blePrintMsg');
    var bleBtn = document.getElementById('yazBleBtn');
    var gosterBleMesaj = function (txt, err) {
      if (!msgEl) return;
      msgEl.style.display = 'block';
      msgEl.style.background = err ? '#fdf3f2' : '#eefaf3';
      msgEl.style.borderColor = err ? '#ecc6c5' : '#a7dfc0';
      msgEl.style.color = err ? '#b92b27' : '#0f7644';
      msgEl.textContent = txt;
    };

    if (!navigator.bluetooth) {
      gosterBleMesaj('Bu tarayıcı doğrudan Bluetooth (Web BLE) desteklemiyor. Android Chrome kullanın veya yazıcınız Klasik Bluetooth (SPP) ise "Termal Çıktı" ile RawBT / Bluetooth Print üzerinden yazdırın.', true);
      return;
    }

    if (bleBtn) { bleBtn.disabled = true; bleBtn.textContent = 'Bağlanıyor...'; }
    gosterBleMesaj('Bluetooth yazıcı seçimi bekleniyor...', false);

    var bytes = mod === 'metin'
      ? makbuzMetinBytesOlustur(k, baslik, bankaM, kagit)
      : makbuzRasterBytesOlustur(k, baslik, bankaM, kagit);

    var servisler = [
      '000018f0-0000-1000-8000-00805f9b34fb',
      'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
      '49535343-fe7d-4ae5-8fa9-9fafd205e455',
      '0000ffe0-0000-1000-8000-00805f9b34fb',
      '0000ff00-0000-1000-8000-00805f9b34fb'
    ];

    var connectedServer = null;
    navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: servisler })
      .then(function (device) { return device.gatt.connect(); })
      .then(function (server) {
        connectedServer = server;
        gosterBleMesaj('Yazıcıya bağlandı, makbuz hazırlanıyor...', false);
        return server.getPrimaryServices();
      })
      .then(function (services) {
        return Promise.all(services.map(function (s) {
          return s.getCharacteristics().catch(function () { return []; });
        }));
      })
      .then(function (charLists) {
        var flat = [];
        charLists.forEach(function (lst) { flat = flat.concat(lst || []); });
        var yazChar = flat.find(function (c) { return c.properties && (c.properties.writeWithoutResponse || c.properties.write); });
        if (!yazChar) {
          throw new Error('NO_BLE_PRINT_CHAR');
        }
        var useNoResp = Boolean(yazChar.properties.writeWithoutResponse && yazChar.writeValueWithoutResponse);
        var chunkSize = 20;
        var totalChunks = Math.ceil(bytes.length / chunkSize);
        var sendChunk = function (idx) {
          if (idx >= totalChunks) return Promise.resolve();
          var start = idx * chunkSize;
          var chunk = bytes.slice(start, start + chunkSize);
          if (idx % 12 === 0 && totalChunks > 12) {
            var yuzde = Math.min(99, Math.round((idx / totalChunks) * 100));
            gosterBleMesaj('Yazıcıya gönderiliyor... %' + yuzde, false);
          }
          var writeP;
          if (useNoResp) {
            writeP = yazChar.writeValueWithoutResponse(chunk);
          } else if (yazChar.writeValueWithResponse) {
            writeP = yazChar.writeValueWithResponse(chunk);
          } else {
            writeP = yazChar.writeValue(chunk);
          }
          return writeP.then(function () {
            if (useNoResp && ((idx + 1) % 3 === 0)) {
              return new Promise(function (r) { setTimeout(r, 10); });
            }
          }).then(function () {
            return sendChunk(idx + 1);
          });
        };
        return sendChunk(0);
      })
      .then(function () {
        if (connectedServer && connectedServer.connected) {
          setTimeout(function () { try { connectedServer.disconnect(); } catch (e) {} }, 700);
        }
        gosterBleMesaj('Makbuz Bluetooth yazıcıya gönderildi (' + kagit + ' · ' + (mod === 'gorsel' ? 'Birebir Görsel' : 'Hızlı Metin') + ').', false);
      })
      .catch(function (err) {
        if (connectedServer && connectedServer.connected) {
          try { connectedServer.disconnect(); } catch (e) {}
        }
        var msg = (err && err.message) ? String(err.message) : '';
        if (err && err.name === 'NotFoundError') {
          gosterBleMesaj('Bluetooth cihaz seçimi iptal edildi.', true);
        } else if (msg === 'NO_BLE_PRINT_CHAR' || msg.indexOf('GATT') !== -1 || msg.indexOf('Service') !== -1) {
          gosterBleMesaj('Bu yazıcı BLE GATT baskı servisi sunmuyor (muhtemelen Klasik Bluetooth SPP modeli). Android tablette "RawBT" veya "Bluetooth Print" kurup "Termal Çıktı" ile yazdırabilirsiniz.', true);
        } else {
          gosterBleMesaj('Bluetooth yazdırma hatası: ' + (msg || 'Bağlantı kurulamadı. "Termal Çıktı" alternatifini kullanabilirsiniz.'), true);
        }
      })
      .finally(function () {
        if (bleBtn) { bleBtn.disabled = false; bleBtn.textContent = 'Bluetooth (BLE)'; }
      });
  }

  function makbuzAc(id) {
    var k = bulKayit(id);
    if (!k) return;
    var adL = k.ad.toLocaleLowerCase('tr');
    var baslik = k.ad === 'Kasa Kapanış' ? 'KASA KAPANIŞ NOTU'
      : (adL.indexOf('tahsilat') !== -1 || k.tur === 'gelir') ? 'TAHSİLAT MAKBUZU'
      : (adL.indexOf('ödeme') !== -1 || adL.indexOf('gider') !== -1 || k.tur === 'gider' || k.tur === 'odeme') ? 'TEDİYE MAKBUZU'
      : k.tur === 'transfer' ? 'TRANSFER MAKBUZU' : 'İŞLEM MAKBUZU';
    var bankaM = k.hedefBanka ? (k.banka + ' ➔ ' + k.hedefBanka) : (k.banka || '-');
    var fotoHtml = (k.fotolar && k.fotolar.length) ? '<div class="no-print" style="margin-top:10px; text-align:center;">' +
      '<div style="font-size:11.5px; color:#54708f; font-weight:600; margin-bottom:5px;">Eklenen Fotoğraflar (' + k.fotolar.length + ') · Büyütmek için dokunun</div>' +
      k.fotolar.map(function (src) {
        var guvSrc = safeImgSrc(src);
        return guvSrc ? '<img src="' + esc(guvSrc) + '" alt="Kayıt fotoğrafı" style="width:96px; height:72px; object-fit:cover; border-radius:6px; border:1px solid #96b3d0; margin:3px; cursor:pointer;" data-zoom="' + esc(guvSrc) + '">' : '';
      }).join('') +
      '</div>' : '';

    var kayitliKagit = '80mm';
    var kayitliMod = 'gorsel';
    try {
      var kPref = localStorage.getItem('ertukasa_print_width');
      if (kPref === '58mm' || kPref === '80mm') kayitliKagit = kPref;
      var mPref = localStorage.getItem('ertukasa_ble_mod');
      if (mPref === 'gorsel' || mPref === 'metin') kayitliMod = mPref;
    } catch (e) {}

    var wpMetin = makbuzWpMetin(k, baslik, bankaM);
    var wpHref = 'https://wa.me/?text=' + encodeURIComponent(wpMetin);

    document.body.classList.add('makbuz-acik');
    showModal(
      '<div class="modal-ust no-print"><h2>' + baslik + '</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
      '<div class="dekont-kagidi">' +
        '<div style="text-align:center; border-bottom:2px solid #0e2239; padding-bottom:6px; margin-bottom:6px;">' +
          '<div style="font-size:11.5px; color:#666;">' + esc(data.firmaAd) + '</div>' +
          '<h3 style="margin:2px 0 0; font-size:16px;">' + baslik + '</h3>' +
        '</div>' +
        '<div class="dekont-satir"><span>Tarih:</span><strong>' + tarihTr(k.tarih) + '</strong></div>' +
        '<div class="dekont-satir"><span>Kasa:</span><strong>' + esc(kasaAd(k.kasaId)) + '</strong></div>' +
        '<div class="dekont-satir"><span>İşlem:</span><strong>' + esc(k.ad) + '</strong></div>' +
        '<div class="dekont-satir"><span>Banka / Hesap:</span><strong>' + esc(bankaM) + '</strong></div>' +
        '<div class="dekont-satir"><span>Açıklama:</span><strong>' + esc(k.aciklama || '-') + '</strong></div>' +
        '<div class="dekont-tutar-kutu"><span>TUTAR:</span><span>' + paraFormat(k.tutar) + '</span></div>' +
      '</div>' + fotoHtml +
      '<div class="no-print" style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; padding:7px 9px; background:#eef5fc; border:1px solid #c7daed; border-radius:6px; align-items:center;">' +
        '<label style="font-size:11.5px; font-weight:600; color:#24405c; display:flex; align-items:center; gap:5px; flex:1 1 130px;">' +
          '<span>Kağıt:</span>' +
          '<select id="yazKagitSel" style="flex:1; padding:4px 6px; font-size:12px; border:1px solid #b4cde6; border-radius:4px; background:#fff;">' +
            '<option value="80mm"' + (kayitliKagit === '80mm' ? ' selected' : '') + '>80mm (MTH 800)</option>' +
            '<option value="58mm"' + (kayitliKagit === '58mm' ? ' selected' : '') + '>58mm (Dar Rulo)</option>' +
          '</select>' +
        '</label>' +
        '<label style="font-size:11.5px; font-weight:600; color:#24405c; display:flex; align-items:center; gap:5px; flex:1 1 155px;">' +
          '<span>BLE Düzeni:</span>' +
          '<select id="yazBleModSel" style="flex:1; padding:4px 6px; font-size:12px; border:1px solid #b4cde6; border-radius:4px; background:#fff;">' +
            '<option value="gorsel"' + (kayitliMod === 'gorsel' ? ' selected' : '') + '>Birebir Görsel (Türkçe)</option>' +
            '<option value="metin"' + (kayitliMod === 'metin' ? ' selected' : '') + '>Hızlı Metin (ESC/POS)</option>' +
          '</select>' +
        '</label>' +
      '</div>' +
      '<div class="no-print" style="display:flex; flex-wrap:wrap; gap:6px; margin-top:8px;">' +
        '<button type="button" class="aksiyon-btn" style="flex:1 1 110px;" id="yaz80Btn">' + kayitliKagit + ' Çıktı</button>' +
        '<button type="button" class="aksiyon-btn" style="flex:1 1 120px; border-color:#7fb5ea; color:#1558a8; background:#eef6ff;" id="yazBleBtn" title="BLE destekli Bluetooth termal yazıcıya doğrudan gönder">Bluetooth (BLE)</button>' +
        '<button type="button" class="aksiyon-btn koyu" style="flex:1 1 130px;" id="yazA4Btn">A4 Yazdır / PDF</button>' +
      '</div>' +
      '<div class="no-print" style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">' +
        '<a id="yazWpBtn" href="' + esc(wpHref) + '" target="_blank" rel="noopener noreferrer" class="aksiyon-btn" style="flex:1 1 150px; text-decoration:none; text-align:center; border-color:#82d1a0; color:#0d6e38; background:#ebf9f0;">WhatsApp\'tan Gönder</a>' +
        '<button type="button" class="aksiyon-btn" style="flex:1 1 130px; border-color:#bfd2e6; color:#24405c; background:#f7fbff;" id="yazPngBtn" title="Dekontu resim (PNG) olarak kaydet">Görsel İndir (PNG)</button>' +
      '</div>' +
      '<div id="blePrintMsg" class="no-print" style="display:none; margin-top:8px; padding:8px 10px; border-radius:6px; border:1px solid #c7daed; font-size:12px; line-height:1.4;"></div>',
      true
    );
    var kagitSel = document.getElementById('yazKagitSel');
    var modSel = document.getElementById('yazBleModSel');
    var yazTermalBtn = document.getElementById('yaz80Btn');
    kagitSel.onchange = function () {
      try { localStorage.setItem('ertukasa_print_width', kagitSel.value); } catch (e) {}
      if (yazTermalBtn) yazTermalBtn.textContent = '' + kagitSel.value + ' Çıktı';
    };
    modSel.onchange = function () {
      try { localStorage.setItem('ertukasa_ble_mod', modSel.value); } catch (e) {}
    };
    document.getElementById('mKapat').onclick = closeModal;
    yazTermalBtn.onclick = function () {
      var kw = kagitSel.value === '58mm' ? '58mm' : '80mm';
      document.body.classList.remove('yazdir-a4', 'yazdir-80mm', 'yazdir-58mm');
      document.body.classList.add(kw === '58mm' ? 'yazdir-58mm' : 'yazdir-80mm');
      setPrintPageRule('@page { size: ' + kw + ' auto; margin: 2mm; }');
      window.print();
    };
    document.getElementById('yazBleBtn').onclick = function () {
      bleYazdirMakbuz(k, baslik, bankaM, { kagit: kagitSel.value, mod: modSel.value });
    };
    document.getElementById('yazA4Btn').onclick = function () {
      document.body.classList.remove('yazdir-80mm', 'yazdir-58mm');
      document.body.classList.add('yazdir-a4');
      setPrintPageRule('@page { size: A4 portrait; margin: 12mm; }');
      window.print();
    };
    document.getElementById('yazPngBtn').onclick = function () {
      var png = makbuzPngBlobVeDosya(k, baslik, bankaM);
      var a = document.createElement('a');
      a.href = png.dataUrl;
      a.download = png.dosyaAdi;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('Dekont görseli indirildi (' + png.dosyaAdi + ').');
    };
    document.getElementById('yazWpBtn').onclick = function (e) {
      var msgEl = document.getElementById('blePrintMsg');
      var gosterWpMesaj = function (txt, err) {
        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = err ? '#fdf3f2' : '#eefaf3';
        msgEl.style.borderColor = err ? '#ecc6c5' : '#a7dfc0';
        msgEl.style.color = err ? '#b92b27' : '#0f7644';
        msgEl.textContent = txt;
      };
      var png = makbuzPngBlobVeDosya(k, baslik, bankaM);
      if (png.file && navigator.share && navigator.canShare && navigator.canShare({ files: [png.file] })) {
        e.preventDefault();
        navigator.share({
          files: [png.file],
          title: (data.firmaAd || 'ErtuKasa') + ' - ' + baslik,
          text: wpMetin
        }).then(function () {
          gosterWpMesaj('Dekont görseli paylaşım ekranına gönderildi.', false);
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          gosterWpMesaj('Bu ekranda doğrudan dosya paylaşımı tarayıcı/çerçeve tarafından kısıtlandı. ', true);
          if (msgEl) {
            var linkEl = document.createElement('a');
            linkEl.href = wpHref;
            linkEl.target = '_blank';
            linkEl.rel = 'noopener noreferrer';
            linkEl.textContent = 'Metin Olarak WhatsApp\'ta Aç';
            linkEl.style.cssText = 'display:inline-block; margin-top:4px; font-weight:700; color:#0d6e38; text-decoration:underline;';
            msgEl.appendChild(document.createElement('br'));
            msgEl.appendChild(linkEl);
          }
        });
        return;
      }
      if (navigator.clipboard && window.ClipboardItem && png.blob) {
        try {
          navigator.clipboard.write([new window.ClipboardItem({ 'image/png': png.blob })]).then(function () {
            gosterWpMesaj('WhatsApp açıldı ve dekont görseli panoya kopyalandı (sohbette Ctrl+V ile resim olarak da yapıştırabilirsiniz).', false);
          }).catch(function () {
            gosterWpMesaj('WhatsApp dekont metniyle açıldı. Resim olarak göndermek için "Görsel İndir (PNG)" butonunu kullanabilirsiniz.', false);
          });
          return;
        } catch (clipErr) {}
      }
      gosterWpMesaj('WhatsApp dekont metniyle açıldı. Resim olarak göndermek için "Görsel İndir (PNG)" butonunu kullanabilirsiniz.', false);
    };
  }

  function bakiyeDuzeltPanelHtml() {
    if (!ui.banka) {
      return '<div style="color:#3e5975;">Bakiyesini düzeltmek istediğiniz bankayı seçip güncel bakiyeyi yazın. Aradaki farkı dilerseniz <strong>Masraf &gt; Banka Kesintilerine</strong> gider olarak işleyebilir ya da yalnızca banka bakiyesini düzeltebilirsiniz.</div>';
    }
    var kayitli = bankaHesaplananBakiye(ui.banka, ui.duzId || null);
    var guncel = parseTutar(ui.tutar);
    var guncelGecerli = !isNaN(guncel) && guncel >= 0;
    var fark = guncelGecerli ? (guncel - kayitli) : NaN;
    var eksiFark = guncelGecerli && fark < -0.005;
    var artiFark = guncelGecerli && fark > 0.005;
    var ayniFark = guncelGecerli && Math.abs(fark) <= 0.005;

    var farkHtml = '';
    if (guncelGecerli) {
      var farkRenk = ayniFark ? '#3e5975' : (fark > 0 ? '#0f7644' : '#b92b27');
      var farkIsaret = fark > 0.005 ? '+' : (fark < -0.005 ? '-' : '');
      farkHtml = '<span><strong>Güncel:</strong> ' + paraFormat(guncel) + ' &nbsp;|&nbsp; <strong>Fark:</strong> <span style="color:' + farkRenk + '; font-weight:700;">' + farkIsaret + paraFormat(Math.abs(fark)) + '</span></span>';
    }

    var secenekHtml = '';
    if (artiFark) {
      secenekHtml = '<div style="color:#0f7644; font-size:12px;">Güncel bakiye kayıtlı bakiyeden yüksek olduğu için gider işlenmez; yalnızca banka bakiyesi <strong>+' + paraFormat(fark) + '</strong> kadar düzeltilir.</div>';
    } else if (ayniFark) {
      secenekHtml = '<div style="color:#3e5975; font-size:12px;">Girilen bakiye zaten kayıtlı bakiye ile aynı.</div>';
    } else {
      secenekHtml =
        '<div style="font-weight:600; color:#0e2239;">Düzeltme farkı Masraf &gt; Banka Kesintilerine gider olarak işlensin mi?</div>' +
        '<div class="bakiye-duzelt-secenekler">' +
          '<label class="bakiye-duzelt-lbl' + (ui.bakiyeDuzeltKesinti === 'hayir' ? ' secili' : '') + '">' +
            '<input type="radio" name="bakiyeDuzeltKesinti" value="hayir"' + (ui.bakiyeDuzeltKesinti === 'hayir' ? ' checked' : '') + '> Hayır, sadece banka bakiyesini düzelt' +
          '</label>' +
          '<label class="bakiye-duzelt-lbl' + (ui.bakiyeDuzeltKesinti === 'evet' ? ' secili' : '') + '">' +
            '<input type="radio" name="bakiyeDuzeltKesinti" value="evet"' + (ui.bakiyeDuzeltKesinti === 'evet' ? ' checked' : '') + '> Evet, Banka Kesintilerine gider işle' +
          '</label>' +
        '</div>' +
        '<div style="font-size:11.5px; color:#54708f;">Banka kesintilerinden veya unutulan/işlenmeyen işlemlerden kaynaklanan farkları buradan tek seferde düzeltebilirsiniz.</div>';
    }

    return '<div class="bakiye-duzelt-ozet">' +
        '<span><strong>' + esc(ui.banka) + '</strong> · Kayıtlı Bakiye: <strong>' + paraFormat(kayitli) + '</strong></span>' +
        farkHtml +
      '</div>' + secenekHtml;
  }

  function renderOzetDetayModal(cfg, altBaslik, tip) {
    if (!cfg) return;
    var bankaOz = {};
    cfg.list.forEach(function (k) {
      if (k.banka) bankaOz[k.banka] = (bankaOz[k.banka] || 0) + (Number(k.tutar) || 0);
    });
    var bankaRoz = Object.keys(bankaOz).map(function (b) {
      return '<span class="arama-kalem-rozet">' + esc(b) + ': ' + paraFormat(bankaOz[b]) + '</span>';
    }).join('');

    var rows = cfg.list.map(function (k) {
      var s = (tip === 'gider' || tip === 'odeme') ? '-' : '+';
      var cls = tip === 'odeme' ? 'tutar-odeme' : (s === '-' ? 'tutar-gider' : 'tutar-gelir');
      return '<tr><td>' + tarihTr(k.tarih) + '</td><td><strong>' + esc(k.ad) + '</strong></td><td>' + (k.banka ? '<span class="banka-rozet">' + esc(k.banka) + '</span>' : '') + esc(k.aciklama || '-') + '</td><td class="' + cls + '">' + s + ' ' + paraFormat(k.tutar) + '</td></tr>';
    }).join('') || '<tr><td colspan="4" style="text-align:center; color:#888;">Kayıt yok.</td></tr>';

    showModal(
      '<div class="modal-ust"><h2>' + cfg.baslik + ' (' + esc(altBaslik) + ')</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
      (bankaRoz ? '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px;">' + bankaRoz + '</div>' : '') +
      '<div class="tablo-sarmal" style="display:block;"><table><thead><tr><th>Tarih</th><th>İşlem</th><th>Banka & Açıklama</th><th style="text-align:right;">Tutar</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot class="arama-tfoot"><tr><td colspan="3" style="text-align:right;">TOPLAM (' + cfg.list.length + ' kayıt):</td><td style="text-align:right;">' + paraFormat(cfg.top) + '</td></tr></tfoot></table></div>'
    );
    document.getElementById('mKapat').onclick = closeModal;
  }

  function ozetDetayModalAc(tip) {
    var ks = aktifKasa();
    var aktifDonem = ks.tur === 'ana' ? 'gun' : 'tumu';
    var oz = kasaDonemOzet(ks, aktifDonem);
    var donemAd = ks.tur === 'ana' ? 'Bugün' : 'Aktif Kasa';
    var map = {
      nakit: { baslik: 'Nakit Tahsilat Dökümü', list: oz.nakitList, top: oz.nakit },
      odeme: { baslik: 'Ödeme İşlemleri Dökümü', list: oz.odemeList, top: oz.odeme },
      gider: { baslik: 'Gider / Masraf Dökümü', list: oz.giderList, top: oz.gider },
      visa: { baslik: 'Çekilen Visa Dökümü', list: oz.visaList, top: oz.visa },
      cek: { baslik: 'Çek Tahsilat Dökümü', list: oz.cekList, top: oz.cek },
      senet: { baslik: 'Senet Tahsilat Dökümü', list: oz.senetList, top: oz.senet }
    };
    renderOzetDetayModal(map[tip], ks.ad + ' · ' + donemAd, tip);
  }

  function aramaOzetDetayModalAc(tip) {
    var map = window._lastAramaDonOz || {};
    var donAdMap = { tumu: 'Tüm Kayıtlar', gun: 'Günlük', hafta: 'Haftalık', ay: 'Aylık', yil: 'Yıllık' };
    var etiket = donAdMap[ui.aramaDonem] || 'Filtrelenen Kayıtlar';
    renderOzetDetayModal(map[tip], etiket, tip);
  }

  function teslimModalAc() {
    var ks = aktifKasa();
    var aktifler = data.kayitlar.filter(function (k) { return k.kasaId === ks.id && !k.teslimEdildi; });
    var netNakit = kasaNakitBakiye(ks);
    var hedefler = transferAlabilirKasalar().filter(function (x) { return x.id !== ks.id; });
    if (!hedefler.length) {
      toast('Devredilecek yetkili bir alıcı kasa bulunmuyor.');
      return;
    }
    var ana = hedefler.find(function (x) { return x.tur === 'ana'; }) || hedefler[0];

    showModal(
      '<div class="modal-ust"><h2>KASAYI DEVRET &amp; BOŞALT</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
      '<div style="background:#f5f9ff; border:1px solid #c7daed; border-radius:8px; padding:11px; margin-bottom:12px; font-size:13.5px;">' +
        '<div style="font-weight:bold; color:#1558a8; margin-bottom:6px;">' + esc(ks.ad) + '</div>' +
        '<div class="dekont-satir"><span>Aktif İşlem Sayısı:</span><strong>' + aktifler.length + ' adet</strong></div>' +
        '<div class="dekont-tutar-kutu"><span>DEVREDİLECEK NAKİT:</span><span style="color:#0f7644;">' + paraFormat(netNakit) + '</span></div>' +
      '</div>' +
      '<div style="display:flex; flex-direction:column; gap:10px;">' +
        '<div class="filtre-alan"><label>Hangi Kasaya Devredilsin? (Yalnızca Yetkili Alıcı Kasalar)</label><select id="tHedef">' + hedefler.map(function (h) { return '<option value="' + esc(h.id) + '"' + (ana && h.id === ana.id ? ' selected' : '') + '>' + esc(h.ad) + '</option>'; }).join('') + '</select></div>' +
        '<div class="filtre-alan"><label>Devredilen Nakit Tutarı</label><input type="text" id="tTutar" inputmode="decimal" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" value="' + numToInput(Math.max(0, Number(netNakit.toFixed(2)))) + '"></div>' +
        '<div class="filtre-alan"><label>Açıklama</label><div class="ac-wrap"><input type="text" id="tAciklama" autocomplete="off" value="Kasa devri: ' + esc(ks.ad) + ' ➔ ' + esc(ana ? ana.ad : 'Alıcı Kasa') + '"><ul id="tAciklamaAc" class="ac-list" style="display:none;"></ul></div></div>' +
        '<div style="font-size:12px; color:#244a75; background:#eef5fc; border:1px solid #bfd7ef; padding:8px; border-radius:6px;">Devir sonrası bu kasa boşalır (0,00). Geçmiş işlemler Kayıtlar sekmesinde görünmeye devam eder.</div>' +
        '<div style="display:flex; gap:8px;"><button type="button" class="aksiyon-btn turuncu" style="flex:1;" id="tOnay">Kasayı Devret ve Boşalt</button><button type="button" class="aksiyon-btn" id="mIptal">Vazgeç</button></div>' +
      '</div>',
      true
    );
    document.getElementById('mKapat').onclick = closeModal;
    document.getElementById('mIptal').onclick = closeModal;
    var tt = document.getElementById('tTutar');
    var th = document.getElementById('tHedef');
    var ta = document.getElementById('tAciklama');
    var otoAcik = function (hId) { return 'Kasa devri: ' + ks.ad + ' ➔ ' + kasaAd(hId); };
    var sonOtoAcik = otoAcik(th.value);
    th.onchange = function () {
      var yeniOto = otoAcik(th.value);
      if (!ta.value.trim() || ta.value === sonOtoAcik || ta.value.indexOf('Kasa devri: ' + ks.ad + ' ➔ ') === 0) {
        ta.value = yeniOto;
      }
      sonOtoAcik = yeniOto;
    };
    baglaAutocomplete('tAciklama', 'tAciklamaAc', oneriler(false), function () {}, null, { renderItem: cariOneriItemHtml });
    tt.dataset.sonDeger = tt.value;
    tt.oninput = function () { tutarCanliFormatla(tt); };
    document.getElementById('tOnay').onclick = function () {
      var tutar = parseTutar(document.getElementById('tTutar').value);
      var hedefId = th.value;
      var acik = ta.value.trim() || otoAcik(hedefId);
      if (isNaN(tutar) || tutar < 0 || !hedefId) return;
      if (!hedefler.some(function (x) { return x.id === hedefId; })) {
        toast('Bu kasaya devir yapma yetkiniz bulunmuyor.');
        return;
      }
      if (!anaKasaYetkili() && (anaKasaIdMi(hedefId) || anaKasaIdMi(ks.id))) {
        toast('Ana Kasa yetkiniz olmadığı için Ana Kasa ile transfer yapamazsınız.');
        return;
      }

      var today = bugunIso(), kul = aktifKul();
      var maxId = data.kayitlar.reduce(function (m, x) { return Math.max(m, Number(x.id) || 0); }, 0);
      var devirId = Math.max(Date.now(), maxId + 1);
      data.kayitlar.forEach(function (k) {
        if (k.kasaId === ks.id && !k.teslimEdildi) {
          k.teslimEdildi = true;
          k.devirId = devirId;
        }
      });
      if (tutar > 0) {
        var gId = devirId, aId = devirId + 1;
        var ortak = { tarih: today, tur: 'transfer', banka: null, hedefBanka: null, aciklama: acik, tutar: tutar, fotolar: [], kutular: { s: false, m: false, k: false }, olusturanId: kul.id, olusturanAd: kul.ad, devirId: devirId };
        data.kayitlar.unshift(
          Object.assign({}, ortak, { id: gId, kasaId: ks.id, ad: 'Kasa Transferi (Giden)', hedefKasa: hedefId, esId: aId, teslimEdildi: true }),
          Object.assign({}, ortak, { id: aId, kasaId: hedefId, ad: 'Kasa Transferi (Gelen)', kaynakKasa: ks.id, esId: gId, teslimEdildi: false })
        );
      }
      save(); closeModal(); render(); toast(ks.ad + ' devredildi (' + paraFormat(tutar) + ').');
    };
  }

  function kasaYonetModalAc() {
    var yetkiliAdaylar = data.kullanicilar.filter(function (u) { return !isAnaYonetici(u); });
    function cizKasaModal(keepScroll) {
      var siraliKasalar = data.kasalar.slice().sort(function (a, b) {
        var aAktif = a.aktif !== false ? 1 : 0;
        var bAktif = b.aktif !== false ? 1 : 0;
        if (aAktif !== bAktif) return bAktif - aAktif;
        if (a.tur === 'ana' && b.tur !== 'ana') return -1;
        if (b.tur === 'ana' && a.tur !== 'ana') return 1;
        return 0;
      });
      var kartlar = siraliKasalar.map(function (k) {
        var pasif = k.aktif === false;
        var atama = yetkiliAdaylar.length ? '<div style="margin-top:8px; display:flex; flex-wrap:wrap; gap:10px; align-items:center;"><span style="font-size:11.5px; color:#3e5975; font-weight:600;">Yetkili Kullanıcılar:</span>' + yetkiliAdaylar.map(function (u) {
          var chk = k.yetkiliIds.indexOf(u.id) !== -1 ? ' checked' : '';
          var tumAcik = kulTumKasalarYetkili(u);
          return '<label style="font-size:12.5px; font-weight:600; cursor:pointer;"><input type="checkbox" data-ka="' + esc(k.id) + ':' + esc(u.id) + '"' + chk + '> ' + esc(u.ad) + (tumAcik ? ' <span style="font-size:10.5px; color:#1565c0;">(Tümü açık)</span>' : '') + '</label>';
        }).join('') + '</div>' : '';
        return '<div class="liste-kart"' + (pasif ? ' style="opacity:0.72; background:#eff4fa;"' : '') + '><div class="liste-kart-baslik" style="margin-bottom:0;">' +
          '<span>' + (k.tur === 'saha' ? '' : '') + esc(k.ad) + (pasif ? ' <span style="font-size:11px; color:#b92b27;">(Pasif)</span>' : '') + '</span>' +
          '<div style="display:flex; gap:6px;">' +
            '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:12px;" data-kad="' + esc(k.id) + '">İsim</button>' +
            (k.tur !== 'ana' ? '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:12px;" data-kdrm="' + esc(k.id) + '">' + (pasif ? 'Aktif Et' : 'Pasife Al') + '</button>' : '') +
            (k.tur !== 'ana' ? '<button type="button" class="islem-btn sil-btn" style="padding:4px 8px; font-size:12px;" data-ksil="' + esc(k.id) + '" title="Kasayı Sil (Eski kayıtlar korunur)">Sil</button>' : '') +
          '</div></div>' + atama + '</div>';
      }).join('');

      showModal(
        '<div class="modal-ust"><h2>KASA YÖNETİMİ</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        '<div class="filtre-panel"><div class="filtre-satiri">' +
          '<div class="filtre-alan" style="flex:1;"><label>Yeni Saha Kasası Adı</label><input type="text" id="yeniKAd" placeholder="Örn: Kasa 20 (Mehmet)"></div>' +
          '<button type="button" class="aksiyon-btn koyu" id="yeniKEkle">+ Kasa Aç</button>' +
        '</div></div>' + kartlar,
        false,
        Boolean(keepScroll)
      );
      document.getElementById('mKapat').onclick = closeModal;
      document.getElementById('yeniKEkle').onclick = function () {
        var ad = document.getElementById('yeniKAd').value.trim();
        if (!ad) return;
        data.kasalar.push({ id: 'kasa_' + Date.now(), ad: ad, tur: 'saha', aktif: true, yetkiliIds: ['u_admin'] });
        save(); cizKasaModal(true); render(); toast(ad + ' açıldı.');
      };
      document.querySelectorAll('[data-ka]').forEach(function (cb) {
        cb.onchange = function () {
          var p = cb.getAttribute('data-ka').split(':');
          var ks = data.kasalar.find(function (x) { return x.id === p[0]; });
          var u = data.kullanicilar.find(function (x) { return x.id === p[1]; });
          if (!ks) return;
          if (cb.checked && ks.yetkiliIds.indexOf(p[1]) === -1) ks.yetkiliIds.push(p[1]);
          if (!cb.checked) {
            ks.yetkiliIds = ks.yetkiliIds.filter(function (id) { return id !== p[1]; });
            if (u) {
              var ky = getKisiYetki(u);
              if (ky.islemKasaId === ks.id) {
                var kalanlar = data.kasalar.filter(function (x) {
                  return x.aktif && x.id !== ks.id && Array.isArray(x.yetkiliIds) && x.yetkiliIds.indexOf(u.id) !== -1;
                });
                var yeniOncelik = kalanlar.find(function (x) { return x.tur === 'ana'; }) || kalanlar[0] || (kulTumKasalarYetkili(u) ? anaKasa() : null);
                setKisiYetki(u, {
                  islemKasaId: yeniOncelik ? yeniOncelik.id : '__aktif__',
                  islemKasaKilit: false
                });
                var ekUyari = kulTumKasalarYetkili(u) ? ' ("Tüm Kasaları Gör" açık olduğu için hâlâ görebilir.)' : '';
                toast(u.ad + ' için "' + ks.ad + '" yetkisi kaldırıldı' + (yeniOncelik ? '; öncelikli kasa ' + yeniOncelik.ad + ' yapıldı.' : '.') + ekUyari);
              } else if (kulTumKasalarYetkili(u)) {
                toast(u.ad + ' için "Tüm Kasaları Gör" açık olduğundan bu kasayı hâlâ görebilir. Tamamen kapatmak için Kullanıcı Yönetimi ekranından "Tüm Kasaları Gör" işaretini kaldırın.');
              }
            }
          }
          save(); render();
        };
      });
      document.querySelectorAll('[data-kdrm]').forEach(function (btn) {
        btn.onclick = function () {
          var ks = data.kasalar.find(function (x) { return x.id === btn.getAttribute('data-kdrm'); });
          if (ks) ks.aktif = !ks.aktif;
          save(); cizKasaModal(true); render();
        };
      });
      document.querySelectorAll('[data-ksil]').forEach(function (btn) {
        btn.onclick = function () {
          var kId = btn.getAttribute('data-ksil');
          var ks = data.kasalar.find(function (x) { return x.id === kId; });
          if (!ks || ks.tur === 'ana') return;
          showConfirm(
            'Kasayı Sil',
            '"' + ks.ad + '" kasası kalıcı olarak silinecek. Bu kasaya ait geçmiş işlemler Kayıtlar sekmesinde korunmaya devam eder. Onaylıyor musunuz?',
            'Kasayı Sil',
            function () {
              data.yetkiAyar = data.yetkiAyar || defaultYetkiAyar();
              data.yetkiAyar.silinenKasalar = data.yetkiAyar.silinenKasalar || {};
              data.yetkiAyar.silinenKasalar[ks.id] = ks.ad;
              data.kasalar = data.kasalar.filter(function (x) { return x.id !== ks.id; });
              if (data.aktifKasaId === ks.id) data.aktifKasaId = anaKasa().id;
              save();
              kasaYonetModalAc();
              render();
              toast(ks.ad + ' silindi. Eski işlemler Kayıtlar bölümünde korundu.');
            }
          );
        };
      });
      document.querySelectorAll('[data-kad]').forEach(function (btn) {
        btn.onclick = function () {
          var ks = data.kasalar.find(function (x) { return x.id === btn.getAttribute('data-kad'); });
          if (!ks) return;
          var d = document.getElementById('yeniKAd');
          d.value = ks.ad;
          d.focus();
          document.getElementById('yeniKEkle').textContent = 'İsmi Güncelle';
          document.getElementById('yeniKEkle').onclick = function () {
            if (d.value.trim()) ks.ad = d.value.trim();
            save(); cizKasaModal(true); render(); toast('Kasa adı güncellendi.');
          };
        };
      });
    }
    cizKasaModal(false);
  }

  function kulYonetModalAc() {
    var duzKulId = null;
    function cizKulModal(keepScroll) {
      var duzKul = duzKulId ? data.kullanicilar.find(function (x) { return x.id === duzKulId; }) : null;
      var aktifKasalar = data.kasalar.filter(function (r) { return r.aktif; });
      var rows = data.kullanicilar.map(function (u) {
        var anaAdmin = isAnaYonetici(u);
        var odemeAcik = isKulOpEnabled(u, 'nakit-odeme');
        var transferAcik = isKulOpEnabled(u, 'kasa-transferi');
        var trfGonderAcik = kulTransferGondermeYetkili(u);
        var tumKasalarAcik = kulTumKasalarYetkili(u);
        var ayarlarAcik = kulAyarlarYetkili(u);
        var aramaAcik = kulAramaYetkili(u);
        var bakiyeAcik = kulBakiyeYetkili(u);
        var cariAcik = kulCariYetkili(u);
        var islemKasaVal = kulIslemKasaId(u);
        var islemKilitAcik = kulIslemKasaKilitli(u);
        var ozelSay = u.ozelOps ? Object.keys(u.ozelOps).length : 0;
        var kasaSelectOpts = aktifKasalar.map(function (r) {
          return '<option value="' + esc(r.id) + '"' + (islemKasaVal === r.id ? ' selected' : '') + '>' + esc(r.ad) + '</option>';
        }).join('') + '<option value="__aktif__"' + (islemKasaVal === '__aktif__' ? ' selected' : '') + '>Son Seçili Kasa (Serbest)</option>';

        var uKutuGor = kutuGorunurluk(u);
        var uKutuOzel = Boolean(getKisiYetki(u).kutuYetki);
        var yetkiHtml = anaAdmin
          ? '<span style="font-size:12px; color:#1558a8; font-weight:600;">Ana Yönetici (Tüm Sekmeler, Kasalar ve Ayarlar)</span>'
          : '<div style="display:flex; flex-direction:column; gap:6px;">' +
              '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;"><input type="checkbox" data-kyet="' + esc(u.id) + ':aramaYetki"' + (aramaAcik ? ' checked' : '') + '> Kayıtlar</label>' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;"><input type="checkbox" data-kyet="' + esc(u.id) + ':bakiyeYetki"' + (bakiyeAcik ? ' checked' : '') + '> Bakiye</label>' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;"><input type="checkbox" data-kcari="' + esc(u.id) + '"' + (cariAcik ? ' checked' : '') + '> Cari Listesi</label>' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;"><input type="checkbox" data-kayar="' + esc(u.id) + '"' + (ayarlarAcik ? ' checked' : '') + '> Ayarlar</label>' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;" title="İşaretliyse tüm aktif kasaları görebilir; kapalıysa yalnızca atandığı kasaları görür"><input type="checkbox" data-ktumkasa="' + esc(u.id) + '"' + (tumKasalarAcik ? ' checked' : '') + '> Tüm Kasaları Gör</label>' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;" title="Kasalar arası transfer yetkisi ver/al"><input type="checkbox" data-ktransfer="' + esc(u.id) + '"' + (transferAcik ? ' checked' : '') + '> Kasa Transferi</label>' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;" title="İşaretliyse yetkili olduğu kasadan (ör. Ana Kasa) diğer aktif kasalara transfer gönderebilir"><input type="checkbox" data-ktrfgonder="' + esc(u.id) + '"' + (trfGonderAcik ? ' checked' : '') + '> Diğer Kasalara Transfer</label>' +
                '<label style="font-size:12px; cursor:pointer; white-space:nowrap;" title="Nakit Ödeme yetkisi ver/al"><input type="checkbox" data-kodeme="' + esc(u.id) + '"' + (odemeAcik ? ' checked' : '') + '> Nakit Ödeme</label>' +
              '</div>' +
              '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:7px;">' +
                '<span style="font-size:11.5px; color:#3e5975; font-weight:600;">Kutular:</span>' +
                '<label style="font-size:11.5px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><input type="checkbox" data-kkutu="' + esc(u.id) + ':s"' + (uKutuGor.s ? ' checked' : '') + '><span class="kutu-renk-nokta s"></span>Siyah</label>' +
                '<label style="font-size:11.5px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><input type="checkbox" data-kkutu="' + esc(u.id) + ':m"' + (uKutuGor.m ? ' checked' : '') + '><span class="kutu-renk-nokta m"></span>Mavi</label>' +
                '<label style="font-size:11.5px; cursor:pointer; display:inline-flex; align-items:center; gap:4px; white-space:nowrap;"><input type="checkbox" data-kkutu="' + esc(u.id) + ':k"' + (uKutuGor.k ? ' checked' : '') + '><span class="kutu-renk-nokta k"></span>Kırmızı</label>' +
                (uKutuOzel ? '<span style="font-size:10.5px; color:#1558a8; font-weight:600;">(özel)</span>' : '<span style="font-size:10.5px; color:#6b829c;">(varsayılan)</span>') +
              '</div>' +
              '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">' +
                '<span style="font-size:11.5px; color:#3e5975; font-weight:600;" title="Giriş yaptığında varsayılan açılacak kasa">Öncelikli Kasa:</span>' +
                '<select data-kislemkasa="' + esc(u.id) + '" style="padding:3px 7px; font-size:12px; border:1px solid #bfd3e7; border-radius:5px; background:#fff; color:#0e2239; font-weight:600;">' + kasaSelectOpts + '</select>' +
                (islemKasaVal !== '__aktif__'
                  ? '<label style="font-size:11.5px; color:#3e5975; cursor:pointer; white-space:nowrap;" title="Kapalıysa girişte öncelikli kasa açılır ama diğer yetkili kasayı seçerse oraya işlem yapabilir. Açıkken tüm işlemler sadece öncelikli kasaya işlenir."><input type="checkbox" data-kislemkilit="' + esc(u.id) + '"' + (islemKilitAcik ? ' checked' : '') + '> Sabit kilitle</label>'
                  : '') +
                '<button type="button" class="aksiyon-btn" style="padding:3px 8px; font-size:11.5px;" data-kmodul="' + esc(u.id) + '">İşlemler' + (ozelSay ? ' (' + ozelSay + ')' : '') + '</button>' +
              '</div>' +
            '</div>';
        return '<tr' + (duzKulId === u.id ? ' style="background:#e8f2fd;"' : '') + '><td><strong>' + esc(u.ad) + '</strong></td><td>' + (u.rol === 'yonetici' ? 'Yönetici' : 'Saha') + '</td>' +
          '<td><span style="font-size:12px; color:#47627e; font-weight:600;">Gizli</span></td>' +
          '<td>' + yetkiHtml + '</td>' +
          '<td style="white-space:nowrap;">' +
            '<button type="button" class="islem-btn duzenle-btn" data-kduz="' + esc(u.id) + '" title="Düzenle">Düzenle</button>' +
            (u.id !== data.aktifKulId && !anaAdmin ? '<button type="button" class="islem-btn sil-btn" data-ksil="' + esc(u.id) + '" title="Sil">Sil</button>' : '') +
          '</td></tr>';
      }).join('');
      showModal(
        '<div class="modal-ust"><h2>KULLANICI, YETKİ &amp; KASA ATAMALARI</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        '<div class="filtre-panel"><div class="filtre-satiri">' +
          '<div class="filtre-alan" style="flex:1;"><label>Ad Soyad</label><input type="text" id="ykAd" value="' + esc(duzKul ? duzKul.ad : '') + '" placeholder="Örn: Mustafa"></div>' +
          '<div class="filtre-alan"><label>Rol</label><select id="ykRol"' + (duzKul && (duzKul.id === data.aktifKulId || isAnaYonetici(duzKul)) ? ' disabled' : '') + '><option value="saha"' + (duzKul && duzKul.rol === 'saha' ? ' selected' : '') + '>Saha Personeli</option><option value="yonetici"' + (duzKul && duzKul.rol === 'yonetici' ? ' selected' : '') + '>Yönetici</option></select></div>' +
          '<div class="filtre-alan"><label>' + (duzKul ? 'Yeni Şifre (Opsiyonel)' : 'Şifre (En az 4 hane)') + '</label><div style="display:flex; gap:6px; align-items:stretch;"><input type="password" id="ykSif" value="" autocomplete="new-password" placeholder="' + (duzKul ? 'Boşsa değişmez' : 'En az 4 karakter') + '" style="width:140px;"><button type="button" class="aksiyon-btn" id="ykSifGoster" style="padding:0 10px; font-size:12px; white-space:nowrap;">Göster</button></div></div>' +
          '<button type="button" class="aksiyon-btn koyu" id="ykEkle">' + (duzKul ? 'Güncelle' : '+ Ekle') + '</button>' +
          (duzKul ? '<button type="button" class="aksiyon-btn" id="ykIptal">İptal</button>' : '') +
        '</div></div>' +
        '<div class="tablo-sarmal" style="display:block;"><table><thead><tr><th>Ad</th><th>Rol</th><th>Şifre</th><th>Sekme, Kasa &amp; İşlem Yetkileri</th><th style="width:90px;">İşlem</th></tr></thead><tbody>' + rows + '</tbody></table></div>',
        false,
        Boolean(keepScroll)
      );
      document.getElementById('mKapat').onclick = closeModal;
      var ykSifGosterBtn = document.getElementById('ykSifGoster');
      if (ykSifGosterBtn) ykSifGosterBtn.onclick = function () {
        var inp = document.getElementById('ykSif');
        if (!inp) return;
        var goster = inp.type === 'password';
        inp.type = goster ? 'text' : 'password';
        ykSifGosterBtn.textContent = goster ? 'Gizle' : 'Göster';
      };
      document.getElementById('ykEkle').onclick = function () {
        var ad = document.getElementById('ykAd').value.trim();
        var rol = document.getElementById('ykRol').value;
        var sif = document.getElementById('ykSif').value.trim();
        if (!ad) { toast('Lütfen kullanıcı adı girin.'); return; }
        if (duzKulId) {
          if (sif && sif.length < 4) { toast('Yeni şifre en az 4 karakter olmalıdır.'); return; }
          var u = data.kullanicilar.find(function (x) { return x.id === duzKulId; });
          if (u) {
            u.ad = ad;
            if (u.id !== data.aktifKulId && !isAnaYonetici(u)) u.rol = rol;
            if (sif) u.sifre = sif;
          }
          duzKulId = null; toast('Kullanıcı güncellendi.');
        } else {
          if (sif.length < 4) { toast('Yeni kullanıcı için en az 4 karakterli şifre belirleyin.'); return; }
          var yeniKul = { id: 'u_' + Date.now(), ad: ad, rol: rol, sifre: sif, aramaYetki: rol === 'yonetici', bakiyeYetki: rol === 'yonetici' };
          data.kullanicilar.push(yeniKul);
          setKisiYetki(yeniKul, {
            ayarlarYetki: false,
            tumKasalarYetki: false,
            cariYetki: rol === 'yonetici',
            islemKasaId: rol === 'yonetici' ? anaKasa().id : '__aktif__',
            islemKasaKilit: false
          });
          toast(ad + ' eklendi.');
        }
        save(); cizKulModal(true); render();
      };
      document.querySelectorAll('[data-kyet]').forEach(function (cb) {
        cb.onchange = function () {
          var p = cb.getAttribute('data-kyet').split(':');
          var u = data.kullanicilar.find(function (x) { return x.id === p[0]; });
          if (u) u[p[1]] = cb.checked;
          save(); render();
        };
      });
      document.querySelectorAll('[data-kcari]').forEach(function (cb) {
        cb.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === cb.getAttribute('data-kcari'); });
          if (!u) return;
          setKisiYetki(u, { cariYetki: cb.checked });
          save(); render();
          toast(u.ad + ' için Cari Listesi sekmesi ' + (cb.checked ? 'açıldı.' : 'kapatıldı.'));
        };
      });
      document.querySelectorAll('[data-kayar]').forEach(function (cb) {
        cb.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === cb.getAttribute('data-kayar'); });
          if (!u) return;
          setKisiYetki(u, { ayarlarYetki: cb.checked });
          save(); render();
          toast(u.ad + ' için Ayarlar sekmesi ' + (cb.checked ? 'açıldı.' : 'kapatıldı.'));
        };
      });
      document.querySelectorAll('[data-ktumkasa]').forEach(function (cb) {
        cb.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === cb.getAttribute('data-ktumkasa'); });
          if (!u) return;
          setKisiYetki(u, { tumKasalarYetki: cb.checked });
          save(); render();
          toast(u.ad + (cb.checked ? ' artık tüm kasaları görebilir.' : ' yalnızca yetkili olduğu kasaları görür.'));
        };
      });
      document.querySelectorAll('[data-kkutu]').forEach(function (cb) {
        cb.onchange = function () {
          var p = cb.getAttribute('data-kkutu').split(':');
          var u = data.kullanicilar.find(function (x) { return x.id === p[0]; });
          if (!u) return;
          var cur = kutuGorunurluk(u);
          cur[p[1]] = cb.checked;
          setKisiYetki(u, { kutuYetki: cur });
          save(); cizKulModal(true); render();
        };
      });
      document.querySelectorAll('[data-ktransfer]').forEach(function (cb) {
        cb.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === cb.getAttribute('data-ktransfer'); });
          if (!u) return;
          u.ozelOps = u.ozelOps || {};
          u.ozelOps['kasa-transferi'] = cb.checked;
          save(); cizKulModal(true); render();
          toast(u.ad + ' için Kasa Transferi ' + (cb.checked ? 'açıldı.' : 'kapatıldı.'));
        };
      });
      document.querySelectorAll('[data-ktrfgonder]').forEach(function (cb) {
        cb.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === cb.getAttribute('data-ktrfgonder'); });
          if (!u) return;
          setKisiYetki(u, { transferGondermeYetki: cb.checked });
          if (cb.checked) {
            u.ozelOps = u.ozelOps || {};
            u.ozelOps['kasa-transferi'] = true;
          }
          save(); cizKulModal(true); render();
          toast(u.ad + (cb.checked ? ' artık yetkili kasasından diğer kasalara transfer gönderebilir.' : ' için diğer kasalara transfer gönderme kapatıldı.'));
        };
      });
      document.querySelectorAll('[data-kodeme]').forEach(function (cb) {
        cb.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === cb.getAttribute('data-kodeme'); });
          if (!u) return;
          u.ozelOps = u.ozelOps || {};
          u.ozelOps['nakit-odeme'] = cb.checked;
          save(); cizKulModal(true); render();
          toast(u.ad + ' için Nakit Ödeme ' + (cb.checked ? 'açıldı.' : 'kapatıldı.'));
        };
      });
      document.querySelectorAll('[data-kislemkasa]').forEach(function (sel) {
        sel.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === sel.getAttribute('data-kislemkasa'); });
          if (!u) return;
          var patch = { islemKasaId: sel.value };
          if (sel.value === '__aktif__') patch.islemKasaKilit = false;
          setKisiYetki(u, patch);
          if (sel.value !== '__aktif__') {
            var hedefKs = data.kasalar.find(function (x) { return x.aktif && x.id === sel.value; });
            if (hedefKs && Array.isArray(hedefKs.yetkiliIds) && hedefKs.yetkiliIds.indexOf(u.id) === -1) {
              hedefKs.yetkiliIds.push(u.id);
            }
          }
          save(); cizKulModal(true); render();
          toast(u.ad + (sel.value === '__aktif__' ? ' için öncelikli kasa serbest bırakıldı.' : ' için öncelikli kasa ' + kasaAd(sel.value) + ' olarak ayarlandı.'));
        };
      });
      document.querySelectorAll('[data-kislemkilit]').forEach(function (cb) {
        cb.onchange = function () {
          var u = data.kullanicilar.find(function (x) { return x.id === cb.getAttribute('data-kislemkilit'); });
          if (!u) return;
          setKisiYetki(u, { islemKasaKilit: cb.checked });
          save(); cizKulModal(true); render();
          toast(u.ad + (cb.checked ? ' artık yalnızca öncelikli kasasına işlem yapabilir.' : ' artık seçtiği diğer yetkili kasalara da işlem yapabilir.'));
        };
      });
      document.querySelectorAll('[data-kmodul]').forEach(function (btn) {
        btn.onclick = function () { modulYonetModalAc(btn.getAttribute('data-kmodul')); };
      });
      var ipt = document.getElementById('ykIptal');
      if (ipt) ipt.onclick = function () { duzKulId = null; cizKulModal(true); };
      document.querySelectorAll('[data-kduz]').forEach(function (btn) {
        btn.onclick = function () { duzKulId = btn.getAttribute('data-kduz'); cizKulModal(true); };
      });
      document.querySelectorAll('[data-ksil]').forEach(function (btn) {
        btn.onclick = function () {
          var id = btn.getAttribute('data-ksil');
          if (duzKulId === id) duzKulId = null;
          data.kullanicilar = data.kullanicilar.filter(function (u) { return u.id !== id; });
          if (data.yetkiAyar && data.yetkiAyar.kisiYetki) delete data.yetkiAyar.kisiYetki[id];
          save(); cizKulModal(true); render(); toast('Kullanıcı silindi.');
        };
      });
    }
    cizKulModal(false);
  }

  function switchCompany(companyId) {
    if (!window.ErtuCloud || Number(companyId) === Number(activeCompanyId)) return;
    toast('Firma yükleniyor...');
    window.ErtuCloud.loadCompany(Number(companyId)).then(function (res) {
      offlinePendingCount = 0;
      offlineModeRestored = false;
      offlineNeedsLogin = false;
      applyLoadedCompany(res.company, { skipCache: true });
      render();
      applyPendingAndSyncAfterLoad(res.company);
      toast('Aktif firma: ' + data.firmaAd);
    }).catch(function (err) {
      toast('Firma açılamadı: ' + (err && err.message ? err.message : 'Hata'));
    });
  }

  function adminFirmaAcModalAc() {
    if (!isProgramOwner || companySession) return;
    showModal(
      '<div class="modal-ust"><h2>YENİ MÜŞTERİ FİRMASI AÇ</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
      '<form id="yeniFirmaForm" style="display:flex; flex-direction:column; gap:10px;">' +
        '<div class="filtre-alan"><label>Firma / İşletme Adı *</label><input type="text" id="yfAd" required placeholder="Örn: ABC Tekstil Ltd. Şti."></div>' +
        '<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">' +
          '<div class="filtre-alan"><label>Lisans Türü</label><select id="yfLisans"><option value="active">Aktif Lisans (Süresiz)</option><option value="trial">Deneme Süresi</option></select></div>' +
          '<div class="filtre-alan"><label>Süre (Gün — Deneme ise)</label><input type="number" id="yfGun" min="1" value="60"></div>' +
        '</div>' +
        '<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">' +
          '<div class="filtre-alan"><label>Ana Kasa Adı</label><input type="text" id="yfAnaKasa" value="Ana Kasa"></div>' +
          '<div class="filtre-alan"><label>İlk Saha Kasası (Opsiyonel)</label><input type="text" id="yfSahaKasa" placeholder="Örn: Kasa 01 (Saha)"></div>' +
        '</div>' +
        '<div style="display:grid; grid-template-columns:2fr 1fr; gap:8px;">' +
          '<div class="filtre-alan"><label>Yönetici Adı</label><input type="text" id="yfYonAd" value="Yönetici"></div>' +
          '<div class="filtre-alan"><label>Yönetici Şifresi</label><input type="text" id="yfYonPin" value="1234"></div>' +
        '</div>' +
        '<div id="yfHata" style="color:#b71c1c; font-size:12.5px; font-weight:bold;"></div>' +
        '<div style="display:flex; gap:8px; margin-top:4px;">' +
          '<button type="submit" class="aksiyon-btn koyu" style="flex:1;" id="yfKaydetBtn">Firmayı Aç</button>' +
          '<button type="button" class="aksiyon-btn" id="mIptal">Vazgeç</button>' +
        '</div>' +
      '</form>',
      true
    );
    document.getElementById('mKapat').onclick = closeModal;
    document.getElementById('mIptal').onclick = closeModal;
    var inp = document.getElementById('yfAd');
    if (inp) inp.focus();
    document.getElementById('yeniFirmaForm').onsubmit = function (ev) {
      ev.preventDefault();
      var name = document.getElementById('yfAd').value.trim();
      if (!name) { document.getElementById('yfHata').textContent = 'Firma adı girin.'; return; }
      var licType = document.getElementById('yfLisans').value;
      var trialDays = licType === 'trial' ? (Number(document.getElementById('yfGun').value) || 60) : null;
      var btn = document.getElementById('yfKaydetBtn');
      btn.disabled = true;
      btn.textContent = 'Oluşturuluyor...';
      window.ErtuCloud.adminCreateCompany({
        name: name,
        licenseStatus: licType,
        trialDays: trialDays,
        mainRegisterName: document.getElementById('yfAnaKasa').value.trim() || 'Ana Kasa',
        fieldRegisterName: document.getElementById('yfSahaKasa').value.trim(),
        adminName: document.getElementById('yfYonAd').value.trim() || 'Yönetici',
        adminPin: document.getElementById('yfYonPin').value.trim() || '1234'
      }).then(function (res) {
        cloudCompanies = res.companies || cloudCompanies;
        closeModal();
        toast(name + ' açıldı! Giriş Kodu: ' + (res.company.firmaKod || ''));
        adminFirmaYonetModalAc();
      }).catch(function (err) {
        btn.disabled = false;
        btn.textContent = 'Firmayı Aç';
        document.getElementById('yfHata').textContent = err && err.message ? err.message : 'Firma açılamadı.';
      });
    };
  }

  function adminSifreSifirlaModalAc(company) {
    if (!isProgramOwner || companySession || !company) return;
    showModal('<div class="modal-ust"><h2>ŞİFRE SIFIRLAMA (' + esc(company.name) + ')</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div><div style="padding:18px; text-align:center; color:#666;">Kullanıcılar yükleniyor...</div>', true);
    document.getElementById('mKapat').onclick = closeModal;

    function rastgeleSifreUret() {
      var chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz';
      var buf = new Uint8Array(6);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf);
      else for (var i = 0; i < 6; i++) buf[i] = Math.floor(Math.random() * 256);
      var out = '';
      for (var j = 0; j < buf.length; j++) out += chars[buf[j] % chars.length];
      return out;
    }

    window.ErtuCloud.adminListCompanyStaff(company.id).then(function (info) {
      var staffOpts = (info.staff || []).map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.name) + ' (' + (s.role === 'yonetici' ? 'Yönetici' : 'Saha') + ')</option>';
      }).join('');
      showModal(
        '<div class="modal-ust"><h2>ŞİFRE SIFIRLAMA</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        '<div style="background:#eef5fc; border:1px solid #bfd7ef; border-radius:7px; padding:9px 11px; margin-bottom:11px; font-size:12.5px; color:#123861;">' +
          '<div><strong>Firma:</strong> ' + esc(info.companyName) + ' (<code>' + esc(info.companyCode) + '</code>)</div>' +
          '<div style="margin-top:3px;">Bu işlem yalnızca seçilen kullanıcının giriş şifresini yeniler; firmanın kayıtları görüntülenmez ve hiçbir verisi silinmez.</div>' +
        '</div>' +
        '<form id="rsPassForm" style="display:flex; flex-direction:column; gap:10px;">' +
          '<div class="filtre-alan"><label>Kullanıcı Seçin</label><select id="rsStaffSel">' + staffOpts + '</select></div>' +
          '<div class="filtre-alan"><label>Yeni Geçici Şifre (en az 4 karakter)</label>' +
            '<div style="display:flex; gap:6px;"><input type="text" id="rsNewPass" required minlength="4" maxlength="64" placeholder="Örn: 4829 veya geçici şifre" style="flex:1;"><button type="button" class="aksiyon-btn" id="rsGenBtn">Üret</button></div>' +
          '</div>' +
          '<div id="rsResultBox" style="display:none; background:#eefaf3; border:1px solid #9ad3b3; border-radius:7px; padding:10px; font-size:12.5px; color:#0f5a33;"></div>' +
          '<div id="rsErr" style="color:#b71c1c; font-size:12px; font-weight:bold;"></div>' +
          '<div style="display:flex; gap:8px;">' +
            '<button type="submit" class="aksiyon-btn koyu" style="flex:1;" id="rsSubmitBtn">Şifreyi Sıfırla (Kayıtlar Korunur)</button>' +
            '<button type="button" class="aksiyon-btn" id="rsBackBtn">← Listeye Dön</button>' +
          '</div>' +
        '</form>',
        true
      );
      document.getElementById('mKapat').onclick = closeModal;
      document.getElementById('rsBackBtn').onclick = adminFirmaYonetModalAc;
      document.getElementById('rsGenBtn').onclick = function () {
        document.getElementById('rsNewPass').value = rastgeleSifreUret();
      };
      document.getElementById('rsPassForm').onsubmit = function (ev) {
        ev.preventDefault();
        var staffKey = document.getElementById('rsStaffSel').value;
        var newPass = document.getElementById('rsNewPass').value.trim();
        var errEl = document.getElementById('rsErr');
        var resBox = document.getElementById('rsResultBox');
        var btn = document.getElementById('rsSubmitBtn');
        errEl.textContent = '';
        resBox.style.display = 'none';
        if (newPass.length < 4) { errEl.textContent = 'Yeni şifre en az 4 karakter olmalıdır.'; return; }
        btn.disabled = true;
        btn.textContent = 'Sıfırlanıyor...';
        window.ErtuCloud.adminResetCompanyPassword(company.id, { staffKey: staffKey, newPassword: newPass }).then(function (out) {
          btn.disabled = false;
          btn.textContent = 'Şifreyi Sıfırla (Kayıtlar Korunur)';
          var r = out.reset;
          var shareText = 'Firma Kodu: ' + r.companyCode + '\nKullanıcı: ' + r.staffName + '\nYeni Şifre: ' + newPass;
          resBox.innerHTML =
            '<div style="font-weight:700; margin-bottom:5px;">Şifre başarıyla sıfırlandı (tüm kayıtlar korundu)</div>' +
            '<div>Firma Kodu: <code>' + esc(r.companyCode) + '</code> · Kullanıcı: <strong>' + esc(r.staffName) + '</strong> · Yeni Şifre: <code>' + esc(newPass) + '</code></div>' +
            '<button type="button" class="aksiyon-btn" id="rsCopyBtn" style="margin-top:7px; padding:4px 10px; font-size:12px;">Giriş Bilgilerini Kopyala</button>';
          resBox.style.display = 'block';
          var copyBtn = document.getElementById('rsCopyBtn');
          if (copyBtn) copyBtn.onclick = function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(shareText).then(function () { toast('Giriş bilgileri kopyalandı.'); });
            } else {
              toast(shareText);
            }
          };
          toast(r.staffName + ' şifresi sıfırlandı.');
        }).catch(function (err) {
          btn.disabled = false;
          btn.textContent = 'Şifreyi Sıfırla (Kayıtlar Korunur)';
          errEl.textContent = err && err.message ? err.message : 'Şifre sıfırlanamadı.';
        });
      };
    }).catch(function (err) {
      toast(err && err.message ? err.message : 'Kullanıcı listesi alınamadı.');
      adminFirmaYonetModalAc();
    });
  }

  function adminFirmaYonetModalAc() {
    if (!isProgramOwner || companySession) return;
    showModal('<div class="modal-ust"><h2>PROGRAM SAHİBİ · FİRMA &amp; LİSANS YÖNETİMİ</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div><div style="padding:20px; text-align:center; color:#666;">Firmalar yükleniyor...</div>');
    document.getElementById('mKapat').onclick = closeModal;

    var sonMetrikler = null;
    function formatSayi(n) {
      return Number(n || 0).toLocaleString('tr-TR');
    }

    function cizAdminModal(list, metrics) {
      if (metrics !== undefined) sonMetrikler = metrics;
      var m = sonMetrikler;
      var metrikHtml = m ? (
        '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(135px, 1fr)); gap:8px; margin-bottom:14px;">' +
          '<div style="background:#f3f8fe; border:1px solid #cfe0f5; border-radius:8px; padding:10px 12px;">' +
            '<div style="font-size:11px; color:#47627e; font-weight:600; margin-bottom:2px;">Toplam Ziyaret</div>' +
            '<div style="font-size:19px; font-weight:700; color:#0e2239; line-height:1.15;">' + formatSayi(m.totalVisits) + '</div>' +
          '</div>' +
          '<div style="background:#f3f8fe; border:1px solid #cfe0f5; border-radius:8px; padding:10px 12px;">' +
            '<div style="font-size:11px; color:#47627e; font-weight:600; margin-bottom:2px;">Bugün Ziyaret</div>' +
            '<div style="font-size:19px; font-weight:700; color:#1558a8; line-height:1.15;">' + formatSayi(m.todayVisits) + '</div>' +
          '</div>' +
          '<div style="background:#f3f8fe; border:1px solid #cfe0f5; border-radius:8px; padding:10px 12px;">' +
            '<div style="font-size:11px; color:#47627e; font-weight:600; margin-bottom:2px;">Son 7 Gün</div>' +
            '<div style="font-size:19px; font-weight:700; color:#0e2239; line-height:1.15;">' + formatSayi(m.last7DaysVisits) + '</div>' +
          '</div>' +
          '<div style="background:#eefaf3; border:1px solid #b8e3cb; border-radius:8px; padding:10px 12px;">' +
            '<div style="font-size:11px; color:#1f6a46; font-weight:600; margin-bottom:2px;">Ücretsiz Sürüm İndirme</div>' +
            '<div style="font-size:19px; font-weight:700; color:#0f7644; line-height:1.15;">' + formatSayi(m.totalDownloads) + ' <span style="font-size:11px; font-weight:600; color:#3d7a5c;">(Bugün: ' + formatSayi(m.todayDownloads) + ')</span></div>' +
          '</div>' +
        '</div>'
      ) : '';
      var listHtml = list.map(function (c) {
        var aktif = Number(c.id) === Number(activeCompanyId);
        var badgeStyle = 'background:#e8f5e9; color:#1b5e20; border:1px solid #a5d6a7;';
        var durumText = 'Lisanslı (Süresiz)';
        if (c.licenseStatus === 'suspended') {
          badgeStyle = 'background:#ffebee; color:#b71c1c; border:1px solid #ef9a9a;';
          durumText = 'Durduruldu';
        } else if (c.expired) {
          badgeStyle = 'background:#ffebee; color:#b71c1c; border:1px solid #ef9a9a;';
          durumText = 'Süresi Doldu';
        } else if (c.licenseStatus === 'trial') {
          badgeStyle = 'background:#e8f2fd; color:#1558a8; border:1px solid #b7d4ef;';
          durumText = 'Deneme (' + (c.remainingDays != null ? c.remainingDays + ' gün kaldı' : '') + ')';
        } else if (c.expiresAt) {
          badgeStyle = 'background:#e3f2fd; color:#0d47a1; border:1px solid #90caf9;';
          durumText = 'Lisanslı (' + tarihTr(String(c.expiresAt).slice(0, 10)) + ' · ' + c.remainingDays + 'g)';
        }

        var gizlilikBadge = '';
        var girisBtn = '';
        if (c.isOwnPersonalCompany) {
          gizlilikBadge = '<span style="font-size:11px; padding:2px 7px; border-radius:4px; background:#e8f2fd; color:#1558a8; border:1px solid #b7d4ef;">Kendi Firmanız</span>';
          if (!aktif) girisBtn = '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:11.5px;" data-fgec="' + c.id + '">Firmaya Geç</button>';
        } else if (c.supportAccessActive) {
          gizlilikBadge = '<span style="font-size:11px; padding:2px 7px; border-radius:4px; background:#eefaf3; color:#0f7644; border:1px solid #9ad3b3;">Destek İzni Açık (' + (c.supportAccessRemainingMinutes || 1) + ' dk)</span>';
          if (!aktif) girisBtn = '<button type="button" class="aksiyon-btn koyu" style="padding:4px 8px; font-size:11.5px;" data-fgec="' + c.id + '">Destek Olarak Gir</button>';
        } else {
          gizlilikBadge = '<span style="font-size:11px; padding:2px 7px; border-radius:4px; background:#f2f5f9; color:#47627e; border:1px solid #cbd9e8;" title="Firma kendi Ayarlar ekranından geçici Destek İzni vermeden kayıtları görüntülenemez">Kayıtlar Gizli</span>';
        }

        return '<div class="liste-kart" style="margin-bottom:8px;">' +
          '<div class="liste-kart-baslik" style="margin-bottom:6px;">' +
            '<span>' + esc(c.name) + ' <code style="font-size:11.5px; color:#0d47a1;">[' + esc(c.companyCode) + ']</code>' + (aktif ? ' <span class="kasa-rozet">Açık</span>' : '') + '</span>' +
            '<div style="display:flex; gap:5px; flex-wrap:wrap; align-items:center;">' + gizlilikBadge + '<span style="font-size:11.5px; padding:2px 8px; border-radius:4px; ' + badgeStyle + '">' + durumText + '</span></div>' +
          '</div>' +
          '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; font-size:12px; color:#555; margin-bottom:8px;">' +
            '<span>' + c.transactionCount + ' işlem · ' + c.registerCount + ' kasa · ' + c.staffCount + ' kullanıcı' + (c.ownerEmail ? ' · ' + esc(c.ownerEmail) : '') + '</span>' +
          '</div>' +
          '<div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center;">' +
            '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:11.5px;" data-lic="' + c.id + ':15">+15 Gün</button>' +
            '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:11.5px;" data-lic="' + c.id + ':30">+30 Gün</button>' +
            '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:11.5px;" data-lic="' + c.id + ':365">+1 Yıl</button>' +
            '<button type="button" class="aksiyon-btn koyu" style="padding:4px 8px; font-size:11.5px;" data-lic="' + c.id + ':unlimited">Süresiz Onayla</button>' +
            (c.licenseStatus === 'suspended'
              ? '<button type="button" class="aksiyon-btn turuncu" style="padding:4px 8px; font-size:11.5px;" data-lic="' + c.id + ':activate">Yeniden Aç</button>'
              : '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:11.5px; color:#b71c1c; border-color:#ef9a9a;" data-lic="' + c.id + ':suspend">Durdur</button>') +
            '<span style="margin-left:auto; display:flex; gap:5px; align-items:center;">' +
              '<button type="button" class="aksiyon-btn" style="padding:4px 8px; font-size:11.5px;" data-fsifresifirla="' + c.id + '" title="Kayıtları görmeden ve silmeden kullanıcı şifresini sıfırla">Şifre Sıfırla</button>' +
              girisBtn +
              (list.length > 1 ? '<button type="button" class="islem-btn sil-btn" data-fsil="' + c.id + '" title="Firmayı Sil">Sil</button>' : '') +
            '</span>' +
          '</div>' +
        '</div>';
      }).join('');

      showModal(
        '<div class="modal-ust"><h2>PROGRAM SAHİBİ · FİRMA &amp; LİSANS YÖNETİMİ</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        metrikHtml +
        '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:12px;">' +
          '<span style="font-size:13px; color:#555;">Sistemde toplam <strong>' + list.length + '</strong> kayıtlı firma · <span style="font-size:12px; color:#47627e;">Müşteri kayıtları firma onayı olmadan gizlidir</span></span>' +
          '<button type="button" class="aksiyon-btn koyu" id="fmYeniBtn">+ Yeni Müşteri Firması Aç</button>' +
        '</div>' + listHtml
      );
      document.getElementById('mKapat').onclick = closeModal;
      document.getElementById('fmYeniBtn').onclick = adminFirmaAcModalAc;
      document.querySelectorAll('[data-lic]').forEach(function (btn) {
        btn.onclick = function () {
          var p = btn.getAttribute('data-lic').split(':');
          var id = Number(p[0]), act = p[1];
          var body = {};
          if (act === 'unlimited') body = { licenseStatus: 'active', unlimited: true };
          else if (act === 'suspend') body = { licenseStatus: 'suspended' };
          else if (act === 'activate') body = { licenseStatus: 'active' };
          else body = { licenseStatus: 'active', addDays: Number(act) };

          window.ErtuCloud.adminUpdateLicense(id, body).then(function (res) {
            cizAdminModal(res.companies || []);
            if (Number(activeCompanyId) === id && res.company) {
              companyLicense = { status: res.company.licenseStatus, expiresAt: res.company.expiresAt, remainingDays: res.company.remainingDays };
              render();
            }
            toast('Lisans güncellendi.');
          }).catch(function (err) {
            toast(err && err.message ? err.message : 'Lisans güncellenemedi.');
          });
        };
      });
      document.querySelectorAll('[data-fsifresifirla]').forEach(function (btn) {
        btn.onclick = function () {
          var id = Number(btn.getAttribute('data-fsifresifirla'));
          var hedef = list.find(function (x) { return Number(x.id) === id; });
          if (hedef) adminSifreSifirlaModalAc(hedef);
        };
      });
      document.querySelectorAll('[data-fgec]').forEach(function (btn) {
        btn.onclick = function () {
          closeModal();
          switchCompany(Number(btn.getAttribute('data-fgec')));
        };
      });
      document.querySelectorAll('[data-fsil]').forEach(function (btn) {
        btn.onclick = function () {
          var id = Number(btn.getAttribute('data-fsil'));
          var hedef = list.find(function (x) { return Number(x.id) === id; });
          showConfirm('Firmayı Sil', '"' + (hedef ? hedef.name : 'Firma') + '" ve tüm kayıtları kalıcı olarak silinsin mi?', 'Sil', function () {
            window.ErtuCloud.adminDeleteCompany(id).then(function (res) {
              var nextList = res.companies || [];
              if (Number(activeCompanyId) === id && nextList.length) {
                switchCompany(nextList[0].id);
              } else {
                adminFirmaYonetModalAc();
              }
              toast('Firma silindi.');
            }).catch(function (err) {
              toast(err && err.message ? err.message : 'Firma silinemedi.');
            });
          });
        };
      });
    }

    var metricsPromise = window.ErtuCloud.adminGetMetrics
      ? window.ErtuCloud.adminGetMetrics().catch(function () { return null; })
      : Promise.resolve(null);

    Promise.all([window.ErtuCloud.adminListCompanies(), metricsPromise]).then(function (results) {
      cizAdminModal((results[0] && results[0].companies) || [], results[1]);
    }).catch(function (err) {
      closeModal();
      toast(err && err.message ? err.message : 'Firmalar alınamadı.');
    });
  }

  function modulYonetModalAc(seciliKulId) {
    var hedefId = typeof seciliKulId === 'string' ? seciliKulId : '__saha_genel__';
    function cizModulModal(keepScroll) {
      var ya = data.yetkiAyar || defaultYetkiAyar();
      var kGor = kutuVarsayilan();
      var ozelKulList = data.kullanicilar.filter(function (u) { return !isAnaYonetici(u); });
      var sahaList = ozelKulList.filter(function (u) { return u.rol === 'saha'; });
      var hedefKul = hedefId !== '__saha_genel__' ? ozelKulList.find(function (u) { return u.id === hedefId; }) : null;
      if (!hedefKul) hedefId = '__saha_genel__';
      var hedefKutuGor = hedefKul ? kutuGorunurluk(hedefKul) : kGor;
      var hedefKutuOzel = Boolean(hedefKul && getKisiYetki(hedefKul).kutuYetki);

      var sahaArama = hedefKul
        ? kulAramaYetkili(hedefKul)
        : (sahaList.length ? sahaList.some(function (u) { return u.aramaYetki !== false; }) : false);
      var sahaBakiye = hedefKul
        ? kulBakiyeYetkili(hedefKul)
        : (sahaList.length ? sahaList.some(function (u) { return u.bakiyeYetki !== false; }) : false);
      var sahaCari = hedefKul
        ? kulCariYetkili(hedefKul)
        : (sahaList.length ? sahaList.some(function (u) { return kulCariYetkili(u); }) : false);
      var yonOzelList = ozelKulList.filter(function (u) { return u.rol === 'yonetici'; });
      var yonCari = yonOzelList.length ? yonOzelList.some(function (u) { return kulCariYetkili(u); }) : true;
      var hedefAyarlar = hedefKul ? kulAyarlarYetkili(hedefKul) : false;
      var sahaSutunBaslik = hedefKul ? ('' + esc(hedefKul.ad)) : 'Saha Geneli';
      var ozelVar = hedefKul && hedefKul.ozelOps && Object.keys(hedefKul.ozelOps).length > 0;

      var hedefOpts = '<option value="__saha_genel__"' + (!hedefKul ? ' selected' : '') + '>Saha Geneli (Varsayılan)</option>' +
        ozelKulList.map(function (u) {
          var oz = u.ozelOps && Object.keys(u.ozelOps).length ? ' ★' : '';
          var rolEt = u.rol === 'yonetici' ? ' (Yönetici)' : ' (Saha)';
          return '<option value="' + esc(u.id) + '"' + (hedefKul && hedefKul.id === u.id ? ' selected' : '') + '>' + esc(u.ad) + rolEt + oz + '</option>';
        }).join('');

      var sekmeRows =
        '<tr>' +
          '<td><strong>Kayıtlar Sekmesi</strong> <span style="font-size:11.5px; color:#666;">(Tüm kayıt arama)</span></td>' +
          '<td class="merkez"><input type="checkbox" data-mod-sekme="yon:arama"' + (ya.yoneticiArama !== false ? ' checked' : '') + '></td>' +
          '<td class="merkez">' + ((hedefKul || sahaList.length) ? '<input type="checkbox" data-mod-sekme="saha:arama"' + (sahaArama ? ' checked' : '') + '>' : '<span style="color:#999;">—</span>') + '</td>' +
        '</tr>' +
        '<tr>' +
          '<td><strong>Bakiye Sekmesi</strong> <span style="font-size:11.5px; color:#666;">(Cari defter takibi)</span></td>' +
          '<td class="merkez"><input type="checkbox" data-mod-sekme="yon:bakiye"' + (ya.yoneticiBakiye !== false ? ' checked' : '') + '></td>' +
          '<td class="merkez">' + ((hedefKul || sahaList.length) ? '<input type="checkbox" data-mod-sekme="saha:bakiye"' + (sahaBakiye ? ' checked' : '') + '>' : '<span style="color:#999;">—</span>') + '</td>' +
        '</tr>' +
        '<tr>' +
          '<td><strong>Cari Listesi Sekmesi</strong> <span style="font-size:11.5px; color:#666;">(Excel müşteri bakiye listesi)</span></td>' +
          '<td class="merkez">' + (yonOzelList.length ? '<input type="checkbox" data-mod-sekme="yon:cari"' + (yonCari ? ' checked' : '') + '>' : '<span style="color:#1558a8; font-size:11.5px;">Ana Yönetici</span>') + '</td>' +
          '<td class="merkez">' + ((hedefKul || sahaList.length) ? '<input type="checkbox" data-mod-sekme="' + (hedefKul ? 'kisi:cari' : 'saha:cari') + '"' + (sahaCari ? ' checked' : '') + '>' : '<span style="color:#999;">—</span>') + '</td>' +
        '</tr>' +
        (hedefKul ? (
          '<tr>' +
            '<td><strong>Ayarlar Sekmesi</strong> <span style="font-size:11.5px; color:#666;">(Kullanıcı, kasa ve yetki ayarları)</span></td>' +
            '<td class="merkez"><span style="color:#1558a8; font-size:11.5px;">Ana Yönetici</span></td>' +
            '<td class="merkez"><input type="checkbox" data-mod-sekme="kisi:ayarlar"' + (hedefAyarlar ? ' checked' : '') + '></td>' +
          '</tr>'
        ) : '');

      var opRows = CATEGORIES.map(function (c) {
        var ops = OPERATIONS.filter(function (o) { return o.cat === c.key; });
        var yonAll = ops.every(function (o) { return isOpEnabled('yonetici', o.id); });
        var hedefOpsList = hedefKul ? ops : ops.filter(function (o) { return !o.managerOnly; });
        var sahaAll = hedefOpsList.length > 0 && hedefOpsList.every(function (o) {
          return hedefKul ? isKulOpEnabled(hedefKul, o.id) : isOpEnabled('saha', o.id);
        });

        var catRow =
          '<tr class="kat-satir">' +
            '<td>' + c.icon + ' ' + esc(c.label) + '</td>' +
            '<td class="merkez"><label class="yetki-kutu-lbl"><input type="checkbox" data-mod-kat="yonetici:' + c.key + '"' + (yonAll ? ' checked' : '') + '> Tümü</label></td>' +
            '<td class="merkez">' + (!hedefKul && c.managerOnly ? '<span style="color:#888; font-weight:normal;">Kişiye Özel Seçin</span>' : '<label class="yetki-kutu-lbl"><input type="checkbox" data-mod-kat="saha:' + c.key + '"' + (sahaAll ? ' checked' : '') + '> Tümü</label>') + '</td>' +
          '</tr>';

        var subRows = ops.map(function (o) {
          var yonOn = isOpEnabled('yonetici', o.id);
          var kisiAktif = hedefKul ? isKulOpEnabled(hedefKul, o.id) : (!o.managerOnly && isOpEnabled('saha', o.id));
          var varsayilanRolOn = hedefKul ? isOpEnabled(hedefKul.rol === 'yonetici' ? 'yonetici' : 'saha', o.id) : isOpEnabled('saha', o.id);
          var kisiOzelFark = hedefKul && hedefKul.ozelOps && Object.prototype.hasOwnProperty.call(hedefKul.ozelOps, o.id) && (!!hedefKul.ozelOps[o.id] !== varsayilanRolOn);
          return '<tr>' +
            '<td style="padding-left:24px;">' + esc(o.name) + ' <span style="font-size:11px; color:#777;">(' + esc(o.btn) + ')</span></td>' +
            '<td class="merkez"><input type="checkbox" data-mod-op="yonetici:' + o.id + '"' + (yonOn ? ' checked' : '') + '></td>' +
            '<td class="merkez">' + (!hedefKul && o.managerOnly ? '<span style="color:#999;">—</span>' : '<label class="yetki-kutu-lbl"><input type="checkbox" data-mod-op="saha:' + o.id + '"' + (kisiAktif ? ' checked' : '') + '>' + (kisiOzelFark ? ' <span style="font-size:10px; color:#1565c0;">(özel)</span>' : '') + '</label>') + '</td>' +
          '</tr>';
        }).join('');

        return catRow + subRows;
      }).join('');

      showModal(
        '<div class="modal-ust"><h2>SEKME, KUTU &amp; İŞLEM YETKİLERİ</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
        '<div class="filtre-panel" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">' +
          (hedefKul
            ? ('<div><strong>' + esc(hedefKul.ad) + ' — İşaret Kutuları</strong><div style="font-size:12px; color:#666;">Bu kullanıcının görebileceği kutuları tek tek seçin (hiçbiri seçilmezse kutu sütunu gizlenir).' + (hedefKutuOzel ? ' <strong>(Kişiye özel ayarlı)</strong>' : ' (Şu an genel varsayılanı kullanıyor)') + '</div></div>' +
               '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">' +
                 kutuSecimHtml('data-mod-kisi-kutu', hedefKutuGor) +
                 (hedefKutuOzel ? '<button type="button" class="aksiyon-btn" id="modKisiKutuSifirlaBtn" style="padding:5px 9px; font-size:11.5px;">↺ Varsayılana Dön</button>' : '') +
               '</div>')
            : ('<div><strong>Yönetici / Varsayılan İşaret Kutuları</strong><div style="font-size:12px; color:#666;">Ana yönetici ve özel kural verilmeyen kullanıcıların göreceği kutular. Kişiye özel kutu ayarlamak için aşağıdan kullanıcı seçin.</div></div>' +
               kutuSecimHtml('data-mod-kutu-gor', kGor))) +
        '</div>' +
        (ozelKulList.length ? (
          '<div class="filtre-panel" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; background:#f0f6fc; border-color:#90caf9;">' +
            '<div><strong>Kişiye Özel Yetki Hedefi</strong><div style="font-size:12px; color:#0d47a1;">' + (hedefKul ? esc(hedefKul.ad) + ' için işaret kutuları, sekme, kasa transferi ve işlem yetkilerini tek tek özelleştiriyorsunuz.' : 'Genel saha ayarını veya listeden bir kullanıcı (Mustafa, Ahmet vb.) seçip özel yetki verin.') + '</div></div>' +
            '<div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">' +
              '<select id="modHedefKulSel" style="padding:7px 10px; border:2px solid #1565c0; border-radius:6px; font-weight:bold; font-size:13px; background:#fff;">' + hedefOpts + '</select>' +
              (ozelVar ? '<button type="button" class="aksiyon-btn" id="modKisiSifirlaBtn" style="padding:6px 10px; font-size:12px;">↺ Rol Varsayılanına Dön</button>' : '') +
            '</div>' +
          '</div>'
        ) : '') +
        '<div style="font-weight:bold; font-size:12.5px; color:#555; text-transform:uppercase; margin:8px 0 6px;">1. Üst Sekme Görünürlüğü</div>' +
        '<div class="tablo-sarmal" style="display:block; margin-bottom:12px;"><table class="yetki-matris"><thead><tr><th>Sekme</th><th class="merkez">Yönetici</th><th class="merkez">' + sahaSutunBaslik + '</th></tr></thead><tbody>' + sekmeRows + '</tbody></table></div>' +
        '<div style="font-weight:bold; font-size:12.5px; color:#555; text-transform:uppercase; margin:8px 0 6px;">2. İşlem Yap — İşlem Türleri (Örn: Kişiye Özel Transfer veya Sadece Gerekli İşlemleri Açın)</div>' +
        '<div class="tablo-sarmal" style="display:block;"><table class="yetki-matris"><thead><tr><th>Kategori / İşlem Kalemi</th><th class="merkez">Yönetici</th><th class="merkez">' + sahaSutunBaslik + '</th></tr></thead><tbody>' + opRows + '</tbody></table></div>' +
        '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-top:12px;">' +
          '<button type="button" class="aksiyon-btn" id="modVarsayilanBtn">↺ Tümünü Varsayılana Döndür</button>' +
          '<button type="button" class="aksiyon-btn koyu" id="mKapatAlt">Kaydet ve Kapat</button>' +
        '</div>',
        false,
        Boolean(keepScroll)
      );

      document.getElementById('mKapat').onclick = closeModal;
      document.getElementById('mKapatAlt').onclick = closeModal;

      var hks = document.getElementById('modHedefKulSel');
      if (hks) hks.onchange = function () { hedefId = hks.value; cizModulModal(true); };
      var ksb = document.getElementById('modKisiSifirlaBtn');
      if (ksb && hedefKul) ksb.onclick = function () {
        delete hedefKul.ozelOps;
        save(); cizModulModal(true); render();
        toast(hedefKul.ad + ' rol varsayılanına döndürüldü.');
      };

      document.querySelectorAll('[data-mod-kutu-gor]').forEach(function (cb) {
        cb.onchange = function () {
          var key = cb.getAttribute('data-mod-kutu-gor');
          var g = kutuVarsayilan();
          g[key] = cb.checked;
          kutuGorunurlukAyarla(g);
          save(); cizModulModal(true); render();
        };
      });
      document.querySelectorAll('[data-mod-kisi-kutu]').forEach(function (cb) {
        cb.onchange = function () {
          if (!hedefKul) return;
          var key = cb.getAttribute('data-mod-kisi-kutu');
          var g = kutuGorunurluk(hedefKul);
          g[key] = cb.checked;
          setKisiYetki(hedefKul, { kutuYetki: g });
          save(); cizModulModal(true); render();
        };
      });
      var mkkSif = document.getElementById('modKisiKutuSifirlaBtn');
      if (mkkSif && hedefKul) mkkSif.onclick = function () {
        var ky = getKisiYetki(hedefKul);
        if (ky && ky.kutuYetki) delete ky.kutuYetki;
        save(); cizModulModal(true); render();
        toast(hedefKul.ad + ' için kutu görünürlüğü genel varsayılana döndürüldü.');
      };

      document.querySelectorAll('[data-mod-sekme]').forEach(function (cb) {
        cb.onchange = function () {
          var p = cb.getAttribute('data-mod-sekme').split(':');
          if (p[0] === 'yon') {
            if (p[1] === 'arama') data.yetkiAyar.yoneticiArama = cb.checked;
            if (p[1] === 'bakiye') data.yetkiAyar.yoneticiBakiye = cb.checked;
            if (p[1] === 'cari') {
              data.kullanicilar.forEach(function (u) {
                if (u.rol === 'yonetici' && !isAnaYonetici(u)) setKisiYetki(u, { cariYetki: cb.checked });
              });
            }
          } else if (p[0] === 'kisi' && hedefKul) {
            if (p[1] === 'ayarlar') setKisiYetki(hedefKul, { ayarlarYetki: cb.checked });
            if (p[1] === 'cari') setKisiYetki(hedefKul, { cariYetki: cb.checked });
          } else if (hedefKul) {
            if (p[1] === 'arama') hedefKul.aramaYetki = cb.checked;
            if (p[1] === 'bakiye') hedefKul.bakiyeYetki = cb.checked;
          } else {
            data.kullanicilar.forEach(function (u) {
              if (u.rol === 'saha') {
                if (p[1] === 'arama') u.aramaYetki = cb.checked;
                if (p[1] === 'bakiye') u.bakiyeYetki = cb.checked;
                if (p[1] === 'cari') setKisiYetki(u, { cariYetki: cb.checked });
              }
            });
          }
          save(); render();
        };
      });

      document.querySelectorAll('[data-mod-kat]').forEach(function (cb) {
        cb.onchange = function () {
          var p = cb.getAttribute('data-mod-kat').split(':');
          var rol = p[0], catKey = p[1];
          var hedefMap;
          if (rol === 'yonetici') {
            hedefMap = data.yetkiAyar.yoneticiOps;
          } else if (hedefKul) {
            hedefKul.ozelOps = hedefKul.ozelOps || {};
            hedefMap = hedefKul.ozelOps;
          } else {
            hedefMap = data.yetkiAyar.sahaOps;
          }
          OPERATIONS.forEach(function (o) {
            if (o.cat === catKey && !(rol === 'saha' && !hedefKul && o.managerOnly)) {
              hedefMap[o.id] = cb.checked;
            }
          });
          save(); cizModulModal(true); render();
        };
      });

      document.querySelectorAll('[data-mod-op]').forEach(function (cb) {
        cb.onchange = function () {
          var p = cb.getAttribute('data-mod-op').split(':');
          var rol = p[0], opId = p[1];
          if (rol === 'yonetici') {
            data.yetkiAyar.yoneticiOps[opId] = cb.checked;
          } else if (hedefKul) {
            hedefKul.ozelOps = hedefKul.ozelOps || {};
            hedefKul.ozelOps[opId] = cb.checked;
          } else {
            data.yetkiAyar.sahaOps[opId] = cb.checked;
          }
          save(); cizModulModal(true); render();
        };
      });

      document.getElementById('modVarsayilanBtn').onclick = function () {
        var keepCari = data.yetkiAyar && Array.isArray(data.yetkiAyar.cariListesi) ? data.yetkiAyar.cariListesi : [];
        var keepCariGun = data.yetkiAyar && data.yetkiAyar.cariGuncelleme ? data.yetkiAyar.cariGuncelleme : null;
        var keepCariBazTs = data.yetkiAyar && data.yetkiAyar.cariBazTs ? data.yetkiAyar.cariBazTs : null;
        var keepCariBazTarih = data.yetkiAyar && data.yetkiAyar.cariBazTarih ? data.yetkiAyar.cariBazTarih : null;
        var keepSilinen = data.yetkiAyar && data.yetkiAyar.silinenKasalar ? data.yetkiAyar.silinenKasalar : {};
        data.yetkiAyar = defaultYetkiAyar();
        data.yetkiAyar.cariListesi = keepCari;
        data.yetkiAyar.cariGuncelleme = keepCariGun;
        data.yetkiAyar.cariBazTs = keepCariBazTs;
        data.yetkiAyar.cariBazTarih = keepCariBazTarih;
        data.yetkiAyar.silinenKasalar = keepSilinen;
        data.kullanicilar.forEach(function (u) {
          if (u.rol === 'saha') { u.aramaYetki = true; u.bakiyeYetki = true; delete u.ozelOps; }
          else if (!isAnaYonetici(u)) { delete u.aramaYetki; delete u.bakiyeYetki; delete u.ozelOps; }
        });
        save(); cizModulModal(true); render(); toast('Tüm sekme ve işlem yetkileri varsayılana döndürüldü.');
      };
    }
    cizModulModal(false);
  }

  function compressImg(file, cb, errCb) {
    if (!file) { if (errCb) errCb('Dosya bulunamadı.'); return; }
    var urlObj = '';
    var done = false;
    function finishErr(msg) {
      if (done) return;
      done = true;
      if (urlObj && typeof URL !== 'undefined' && URL.revokeObjectURL) {
        try { URL.revokeObjectURL(urlObj); } catch (e) {}
      }
      if (errCb) errCb(msg);
    }
    function drawAndExport(img) {
      try {
        var w = img.naturalWidth || img.width || 0;
        var h = img.naturalHeight || img.height || 0;
        if (!w || !h) { finishErr('Fotoğraf okunamadı.'); return; }
        var maxDim = 1400;
        if (w > maxDim || h > maxDim) {
          if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
          else { w = Math.round(w * maxDim / h); h = maxDim; }
        }
        var c = document.createElement('canvas');
        c.width = Math.max(1, w);
        c.height = Math.max(1, h);
        var ctx = c.getContext('2d');
        if (!ctx) { finishErr('Cihaz fotoğrafı işleyemedi.'); return; }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        var out = '';
        try { out = c.toDataURL('image/jpeg', 0.8); } catch (e) {}
        if (!out || !safeImgSrc(out)) {
          var s = 0.7;
          c.width = Math.max(1, Math.round(w * s));
          c.height = Math.max(1, Math.round(h * s));
          ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', 0.62);
        }
        done = true;
        if (urlObj && typeof URL !== 'undefined' && URL.revokeObjectURL) {
          try { URL.revokeObjectURL(urlObj); } catch (e) {}
        }
        if (safeImgSrc(out)) cb(out);
        else if (errCb) errCb('Fotoğraf formatı desteklenmiyor.');
      } catch (e) {
        finishErr('Fotoğraf işlenirken bir sorun oluştu.');
      }
    }
    function loadFromDataUrl() {
      var r = new FileReader();
      r.onload = function (ev) {
        var img = new Image();
        img.onload = function () { drawAndExport(img); };
        img.onerror = function () { finishErr('Fotoğraf açılamadı. Lütfen tekrar deneyin.'); };
        img.src = ev.target.result;
      };
      r.onerror = function () { finishErr('Fotoğraf okunamadı.'); };
      r.readAsDataURL(file);
    }
    if (typeof URL !== 'undefined' && URL.createObjectURL) {
      try {
        urlObj = URL.createObjectURL(file);
        var imgObj = new Image();
        imgObj.onload = function () { drawAndExport(imgObj); };
        imgObj.onerror = function () {
          try { URL.revokeObjectURL(urlObj); } catch (e) {}
          urlObj = '';
          loadFromDataUrl();
        };
        imgObj.src = urlObj;
        return;
      } catch (e) {
        urlObj = '';
      }
    }
    loadFromDataUrl();
  }

  function bindEvents() {
    document.querySelectorAll('[data-makbuz]').forEach(function (b) {
      b.onclick = function () { makbuzAc(Number(b.getAttribute('data-makbuz'))); };
    });
    document.querySelectorAll('[data-kutu]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-kutu').split(':');
        var id = Number(p[0]), col = p[1];
        if (!kutuToggleYetkili(col)) return;
            var tog = function (list) {
              list.forEach(function (k) { if (k.id === id) { k.kutular = k.kutular || { s: false, m: false, k: false }; k.kutular[col] = !k.kutular[col]; } });
            };
            tog(data.kayitlar);
            save(); render();
      };
    });
    document.querySelectorAll('[data-duz]').forEach(function (b) {
      b.onclick = function () {
        var k = bulKayit(Number(b.getAttribute('data-duz')));
        if (!k || !kayitYetkili(k)) return;
        ui.duzId = k.id;
        ui.tarih = k.tarih; ui.banka = k.banka || ''; ui.hedefBanka = k.hedefBanka || '';
        var ayrDuz = aciklamaAyir(k.aciklama);
        ui.aciklama = ayrDuz.ad;
        ui.aciklamaNot = ayrDuz.not;
        ui.fotolar = (k.fotolar || []).slice(); ui.hata = ''; ui.bakiyeDuzeltKesinti = '';
        if (transferMi(k)) {
          ui.kat = 'kasa'; ui.opId = 'kasa-transferi';
          ui.kaynakKasa = k.ad === 'Kasa Transferi (Giden)' ? k.kasaId : (k.kaynakKasa || '');
          ui.hedefKasa = k.ad === 'Kasa Transferi (Giden)' ? (k.hedefKasa || '') : k.kasaId;
          ui.tutar = numToInput(k.tutar);
        } else if (k.ad && k.ad.indexOf('Banka Bakiye Düzelt') === 0) {
          ui.kat = 'banka'; ui.opId = 'banka-bakiye-duzelt';
          var oncekiBak = bankaHesaplananBakiye(k.banka, k.id);
          var hedefBak = oncekiBak + (k.ad === 'Banka Bakiye Düzelt (-)' ? -Number(k.tutar || 0) : Number(k.tutar || 0));
          ui.tutar = numToInput(Number(Math.max(0, hedefBak).toFixed(2)));
          ui.bakiyeDuzeltKesinti = 'hayir';
        } else if (k.ad === 'Visa Kart Ödemesi') {
          ui.kat = 'kredi'; ui.opId = 'kk-hesaptan-odeme';
          ui.tutar = numToInput(k.tutar);
        } else {
          var op = OPERATIONS.find(function (o) { return o.name === k.ad; });
          if (op) { ui.kat = op.cat; ui.opId = op.id; }
          ui.tutar = numToInput(k.tutar);
        }
        data.aktifKasaId = k.kasaId;
        ui.sekme = 'islem';
        render(); window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });
    document.querySelectorAll('[data-sil]').forEach(function (b) {
      b.onclick = function () {
        kayitSilOnayla(Number(b.getAttribute('data-sil')), render);
      };
    });

    var dgaBtn = document.getElementById('devirGeriAlBtn');
    if (dgaBtn) dgaBtn.onclick = function () {
      var ks = aktifKasa(), say = 0;
      data.kayitlar.forEach(function (k) {
        if (k.kasaId !== ks.id || !k.teslimEdildi || transferMi(k)) return;
        if (!kayitAktifDevirdeMi(k)) {
          k.teslimEdildi = false;
          delete k.devirId;
          say++;
        }
      });
      save(); render();
      toast(say + ' adet işlem ve bakiye ' + ks.ad + ' kasasına geri yüklendi.');
    };
    var dgBtn = document.getElementById('devredilenGorBtn');
    if (dgBtn) dgBtn.onclick = function () { devredilenModalAc(aktifKasa()); };

    var kutuBtn = document.getElementById('kutuAcKapatBtn');
    if (kutuBtn) kutuBtn.onclick = function () {
      if (!isYonetici()) return;
      if (kutuVarsayilanAdet() > 0) {
        kutuGorunurlukAyarla({ s: false, m: false, k: false });
      } else {
        var son = data.yetkiAyar && data.yetkiAyar.sonKutuGorunurluk;
        var restore = (son && (son.s || son.m || son.k)) ? son : { s: true, m: true, k: true };
        kutuGorunurlukAyarla(restore);
      }
      save(); render();
    };

    if (ui.sekme === 'bilgiler') {
      document.querySelectorAll('[data-bilgi-kasa]').forEach(function (b) {
        b.onclick = function () {
          ui.bilgiKasa = b.getAttribute('data-bilgi-kasa');
          render();
        };
      });
      document.querySelectorAll('[data-bilgi-donem]').forEach(function (b) {
        b.onclick = function () {
          ui.bilgiDonem = b.getAttribute('data-bilgi-donem');
          if (ui.bilgiDonem === 'aralik' && !ui.bilgiBas && !ui.bilgiBit) {
            ui.bilgiBas = bugunIso();
            ui.bilgiBit = bugunIso();
          }
          render();
        };
      });
      var bBas = document.getElementById('bilgiBasInp');
      if (bBas) bBas.onchange = function () { ui.bilgiBas = bBas.value; render(); };
      var bBit = document.getElementById('bilgiBitInp');
      if (bBit) bBit.onchange = function () { ui.bilgiBit = bBit.value; render(); };
      document.querySelectorAll('[data-bilgi-detay]').forEach(function (b) {
        b.onclick = function () { bilgiDetayModalAc(b.getAttribute('data-bilgi-detay')); };
      });
      document.querySelectorAll('[data-bilgi-grup]').forEach(function (b) {
        b.onclick = function () {
          var gk = b.getAttribute('data-bilgi-grup');
          ui.bilgiAcikGruplar = ui.bilgiAcikGruplar || {};
          ui.bilgiAcikGruplar[gk] = !ui.bilgiAcikGruplar[gk];
          render();
        };
      });
    }

    if (ui.sekme === 'islem') {
      var mot = document.getElementById('mobilOzetToggle');
      if (mot) mot.onclick = function () { ui.mobilOzetAcik = !ui.mobilOzetAcik; render(); };
      document.querySelectorAll('[data-ozet-detay]').forEach(function (b) {
        b.onclick = function () { ozetDetayModalAc(b.getAttribute('data-ozet-detay')); };
      });

      document.querySelectorAll('[data-kat]').forEach(function (b) {
        b.onclick = function () {
          ui.kat = b.getAttribute('data-kat');
          var first = getAvailOps().find(function (o) { return o.cat === ui.kat; });
          if (first) ui.opId = first.id;
          ui.bakiyeDuzeltKesinti = '';
          ui.hata = ''; render();
        };
      });
      document.querySelectorAll('[data-op]').forEach(function (b) {
        b.onclick = function () { ui.opId = b.getAttribute('data-op'); ui.bakiyeDuzeltKesinti = ''; ui.hata = ''; render(); };
      });
      bindKasaKapanisEvents();

      function guncelleBakiyeDuzeltPanel() {
        var panel = document.getElementById('bakiyeDuzeltPanel');
        if (!panel) return;
        panel.innerHTML = bakiyeDuzeltPanelHtml();
        panel.querySelectorAll('input[name="bakiyeDuzeltKesinti"]').forEach(function (r) {
          r.onchange = function () {
            ui.bakiyeDuzeltKesinti = r.value;
            guncelleBakiyeDuzeltPanel();
          };
        });
      }

      var fd = document.getElementById('fTarih');
      if (fd) fd.onchange = function () { ui.tarih = fd.value; };
      var fb = document.getElementById('fBanka');
      if (fb) {
        fb.value = fb.disabled ? '' : ui.banka;
        fb.onchange = function () {
          ui.banka = fb.value;
          guncelleBakiyeDuzeltPanel();
        };
      }
      var fhb = document.getElementById('fHedefBanka');
      if (fhb) { fhb.value = ui.hedefBanka; fhb.onchange = function () { ui.hedefBanka = fhb.value; }; }
      var fkk = document.getElementById('fKaynakKasa');
      if (fkk) fkk.onchange = function () {
        ui.kaynakKasa = fkk.value;
        if (!transferCiftiGecerliMi(ui.kaynakKasa, ui.hedefKasa)) {
          var uyumluAlicilar = transferAlabilirKasalar().filter(function (r) {
            return transferCiftiGecerliMi(ui.kaynakKasa, r.id);
          });
          ui.hedefKasa = uyumluAlicilar[0] ? uyumluAlicilar[0].id : '';
          render();
        }
      };
      var fhk = document.getElementById('fHedefKasa');
      if (fhk) fhk.onchange = function () {
        ui.hedefKasa = fhk.value;
        var gonderenler = transferGonderebilirKasalar(ui.hedefKasa);
        if (!gonderenler.some(function (r) { return r.id === ui.kaynakKasa; })) {
          ui.kaynakKasa = gonderenler[0] ? gonderenler[0].id : '';
        }
        render();
      };

      function guncelleCariIpucuAlani(val) {
        var box = document.getElementById('fCariBakiyeBilgi');
        if (!box) return;
        box.innerHTML = cariIpucuHtml(val);
        box.querySelectorAll('[data-cari-sec]').forEach(function (btn) {
          btn.onclick = function () {
            var secAd = btn.getAttribute('data-cari-sec') || '';
            var fa = document.getElementById('fAciklama');
            if (fa) fa.value = secAd;
            ui.aciklama = secAd;
            var acUl = document.getElementById('fAciklamaAc');
            if (acUl) acUl.style.display = 'none';
            guncelleCariIpucuAlani(secAd);
            var ftFocus = document.getElementById('fTutar');
            if (ftFocus) ftFocus.focus();
          };
        });
      }

      baglaAutocomplete('fAciklama', 'fAciklamaAc', oneriler(false), function (val) {
        ui.aciklama = val;
        guncelleCariIpucuAlani(val);
      }, function () {
        var n = document.getElementById('fAciklamaNot');
        if (n) { n.focus(); return; }
        var t = document.getElementById('fTutar'); if (t) t.focus();
      }, { renderItem: cariOneriItemHtml });
      guncelleCariIpucuAlani(ui.aciklama);
      var fNot = document.getElementById('fAciklamaNot');
      if (fNot) {
        fNot.oninput = function () { ui.aciklamaNot = fNot.value; };
        fNot.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            var t = document.getElementById('fTutar');
            if (t) { t.focus(); if (t.select) t.select(); }
          }
        });
      }
      var ft = document.getElementById('fTutar');
      if (ft) {
        ft.dataset.sonDeger = ft.value;
        ft.oninput = function () {
          ui.tutar = tutarCanliFormatla(ft);
          guncelleBakiyeDuzeltPanel();
        };
      }
      guncelleBakiyeDuzeltPanel();

      function formDegerleriniKoru() {
        var tEl = document.getElementById('fTarih'); if (tEl) ui.tarih = tEl.value;
        var aEl = document.getElementById('fAciklama'); if (aEl) ui.aciklama = aEl.value;
        var anEl = document.getElementById('fAciklamaNot'); if (anEl) ui.aciklamaNot = anEl.value;
        var tutEl = document.getElementById('fTutar'); if (tutEl) ui.tutar = tutEl.value;
        var bEl = document.getElementById('fBanka'); if (bEl && !bEl.disabled) ui.banka = bEl.value;
        var hbEl = document.getElementById('fHedefBanka'); if (hbEl) ui.hedefBanka = hbEl.value;
      }
      var fotoYukle = function (ev) {
        var files = Array.prototype.slice.call(ev.target.files || []);
        ev.target.value = '';
        if (!files.length) return;
        formDegerleriniKoru();
        if (ui.fotolar.length >= 10) {
          toast('En fazla 10 fotoğraf ekleyebilirsiniz.');
          return;
        }
        var kalan = 10 - ui.fotolar.length;
        var eklenecek = files.slice(0, kalan);
        if (files.length > kalan) {
          toast('En fazla 10 fotoğraf eklenebilir, ilk ' + kalan + ' fotoğraf seçildi.');
        }
        ui.fotoYukleniyor = (ui.fotoYukleniyor || 0) + eklenecek.length;
        render();
        eklenecek.forEach(function (f) {
          compressImg(f, function (src) {
            ui.fotoYukleniyor = Math.max(0, (ui.fotoYukleniyor || 1) - 1);
            if (ui.fotolar.length < 10) ui.fotolar.push(src);
            formDegerleriniKoru();
            render();
          }, function (msg) {
            ui.fotoYukleniyor = Math.max(0, (ui.fotoYukleniyor || 1) - 1);
            toast(msg || 'Fotoğraf eklenemedi.');
            formDegerleriniKoru();
            render();
          });
        });
      };
      var fci = document.getElementById('fCamInp'); if (fci) fci.onchange = fotoYukle;
      var fgi = document.getElementById('fGalInp'); if (fgi) fgi.onchange = fotoYukle;
      document.querySelectorAll('[data-rmf]').forEach(function (b) {
        b.onclick = function () {
          formDegerleriniKoru();
          ui.fotolar.splice(Number(b.getAttribute('data-rmf')), 1);
          render();
        };
      });

      var diBtn = document.getElementById('duzIptalBtn');
      if (diBtn) diBtn.onclick = function () { ui.duzId = null; ui.aciklama = ''; ui.aciklamaNot = ''; ui.tutar = ''; ui.bakiyeDuzeltKesinti = ''; ui.fotolar = []; ui.hata = ''; render(); };
      var fBtn = document.getElementById('filtreBtn');
      if (fBtn) fBtn.onclick = function () { ui.sadeceIslenmeyen = !ui.sadeceIslenmeyen; ui.islemLimit = SAYFA_BOYUTU; render(); };
      document.querySelectorAll('[data-daha-fazla^="islem:"]').forEach(function (b) {
        b.onclick = function () {
          var mode = b.getAttribute('data-daha-fazla').split(':')[1];
          ui.islemLimit = mode === 'tumu' ? 1000000 : ((ui.islemLimit || SAYFA_BOYUTU) + SAYFA_BOYUTU);
          render();
        };
      });

      var submitFormKaydet = function (sonraYazdir) {
        var op = OPERATIONS.find(function (o) { return o.id === ui.opId; });
        var tarih = document.getElementById('fTarih').value;
        var tutar = parseTutar(document.getElementById('fTutar').value);
        var aciklamaAd = document.getElementById('fAciklama').value.trim();
        var fNotEl = document.getElementById('fAciklamaNot');
        var aciklamaNot = fNotEl ? fNotEl.value.trim() : '';
        var aciklama = aciklamaBirlestir(aciklamaAd, aciklamaNot);
        var banka = (op.bank !== 'hayir' && op.bank !== 'kasa' && document.getElementById('fBanka')) ? document.getElementById('fBanka').value : '';
        var hBanka = (op.bank === 'cift' && document.getElementById('fHedefBanka')) ? document.getElementById('fHedefBanka').value : '';

        if (!tarih) { ui.hata = 'Lütfen tarih seçin.'; render(); return; }
        if ((op.bank === 'evet' || op.bank === 'cift') && !banka) { ui.hata = 'Lütfen banka seçin.'; render(); return; }
        if (op.bank === 'cift' && (!hBanka || banka === hBanka)) { ui.hata = 'Farklı bir hedef banka seçin.'; render(); return; }
        if (op.bank === 'kasa') {
          if (!ui.kaynakKasa || !ui.hedefKasa || ui.kaynakKasa === ui.hedefKasa) { ui.hata = 'Farklı gönderen ve alıcı kasa seçin.'; render(); return; }
          if (!anaKasaYetkili() && (anaKasaIdMi(ui.kaynakKasa) || anaKasaIdMi(ui.hedefKasa))) {
            ui.hata = 'Ana Kasa yetkiniz olmadığı için Ana Kasa ile transfer yapamazsınız.'; render(); return;
          }
          if (!transferCiftiGecerliMi(ui.kaynakKasa, ui.hedefKasa)) {
            ui.hata = kulTransferGondermeYetkili()
              ? 'Kasa transferini yalnızca yetkili olduğunuz kasadan veya kasaya yapabilirsiniz.'
              : 'Kasa transferini yalnızca Alıcı Kasa başlatabilir.';
            render(); return;
          }
        }
        if (op.id === 'banka-bakiye-duzelt') {
          if (isNaN(tutar) || tutar < 0) { ui.hata = 'Geçerli bir güncel banka bakiyesi girin.'; render(); return; }
        } else if (isNaN(tutar) || tutar <= 0) {
          ui.hata = 'Geçerli bir tutar girin.'; render(); return;
        }

        var kul = aktifKul();
        var finalAcik = aciklama || (op.bank === 'kasa' ? ('Kasa transferi: ' + kasaAd(ui.kaynakKasa) + ' ➔ ' + kasaAd(ui.hedefKasa)) : op.name);
        var yazdirId = null;

        if (op.id === 'banka-bakiye-duzelt') {
          var kayitliBak = bankaHesaplananBakiye(banka, ui.duzId || null);
          var fark = Number((tutar - kayitliBak).toFixed(2));
          if (Math.abs(fark) < 0.005) {
            ui.hata = 'Girilen güncel bakiye zaten kayıtlı banka bakiyesi ile aynı.'; render(); return;
          }
          var hedefKasaObjB = islemHedefKasa();
          var hedefKasaIdB = hedefKasaObjB ? hedefKasaObjB.id : '__none__';
          if (!ui.duzId && hedefKasaIdB === '__none__') { ui.hata = 'Size atanmış aktif bir kasa bulunmuyor.'; render(); return; }

          var kaydetBakiyeDuzelt = function (kesintiOlarak) {
            var mutlakFark = Number(Math.abs(fark).toFixed(2));
            var giderMi = kesintiOlarak && fark < 0;
            var recTur = giderMi ? 'gider' : 'transfer';
            var recAd = giderMi ? 'Banka Kesintiler' : (fark > 0 ? 'Banka Bakiye Düzelt (+)' : 'Banka Bakiye Düzelt (-)');
            var recAcik = (aciklama ? aciklama + ' · ' : '') + (giderMi
              ? ('Bakiye düzeltme kesintisi (' + paraFormat(kayitliBak) + ' ➔ ' + paraFormat(tutar) + ')')
              : ('Güncel bakiye: ' + paraFormat(tutar) + ' (Önceki: ' + paraFormat(kayitliBak) + ')'));
            var bdYazdirId = null;

            if (ui.duzId) {
              bdYazdirId = ui.duzId;
              data.kayitlar.forEach(function (x) {
                if (x.id === ui.duzId) {
                  x.tarih = tarih; x.tur = recTur; x.ad = recAd; x.banka = banka; x.hedefBanka = null;
                  x.aciklama = recAcik; x.tutar = mutlakFark; x.fotolar = ui.fotolar.slice();
                }
              });
              ui.duzId = null;
              toast(giderMi ? 'Fark Banka Kesintilerine gider olarak güncellendi.' : 'Banka bakiyesi güncellendi.');
            } else {
              bdYazdirId = Date.now();
              data.kayitlar.unshift({
                id: bdYazdirId, kasaId: hedefKasaIdB, tarih: tarih, tur: recTur, ad: recAd,
                banka: banka, hedefBanka: null, aciklama: recAcik, tutar: mutlakFark,
                fotolar: ui.fotolar.slice(), kutular: { s: false, m: false, k: false }, olusturanId: kul.id, olusturanAd: kul.ad
              });
              if (data.aktifKasaId !== hedefKasaIdB) data.aktifKasaId = hedefKasaIdB;
              toast(giderMi
                ? (banka + ' bakiyesi düzeltildi ve fark Banka Kesintilerine gider işlendi.')
                : (banka + ' bakiyesi ' + paraFormat(tutar) + ' olarak düzeltildi.'));
            }
            ui.aciklama = ''; ui.aciklamaNot = ''; ui.tutar = ''; ui.bakiyeDuzeltKesinti = ''; ui.banka = ''; ui.hedefBanka = ''; ui.fotolar = []; ui.hata = ''; ui.seciliKayitId = null;
            save(); render();
            if (sonraYazdir && bdYazdirId) makbuzAc(bdYazdirId);
          };

          if (fark < 0 && ui.bakiyeDuzeltKesinti !== 'evet' && ui.bakiyeDuzeltKesinti !== 'hayir') {
            showModal(
              '<div class="modal-ust"><h2>Banka Bakiye Düzeltme Farkı</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
              '<div style="background:#f5f9ff; border:1px solid #c7daed; border-radius:7px; padding:10px 12px; margin-bottom:12px; font-size:13px;">' +
                '<div><strong>Banka:</strong> ' + esc(banka) + '</div>' +
                '<div style="margin-top:4px;"><strong>Kayıtlı Bakiye:</strong> ' + paraFormat(kayitliBak) + ' ➔ <strong>Güncel:</strong> ' + paraFormat(tutar) + '</div>' +
                '<div style="margin-top:4px; color:#b92b27; font-weight:700;">Düzeltme Farkı: - ' + paraFormat(Math.abs(fark)) + '</div>' +
              '</div>' +
              '<p style="font-size:13.5px; margin:0 0 14px; line-height:1.45;">Bu düzeltme farkı <strong>Masraf &gt; Banka Kesintilerine</strong> gider olarak işlensin mi?<br><span style="font-size:12px; color:#47627e;">İstemiyorsanız gider olarak işlenmez, yalnızca banka bakiyesi düzeltilir.</span></p>' +
              '<div style="display:flex; flex-direction:column; gap:8px;">' +
                '<button type="button" class="aksiyon-btn koyu" id="bdEvetBtn">Evet, Banka Kesintilerine Gider İşle</button>' +
                '<button type="button" class="aksiyon-btn" id="bdHayirBtn">Hayır, Sadece Banka Bakiyesini Düzelt</button>' +
                '<button type="button" class="aksiyon-btn" id="mIptal">Vazgeç</button>' +
              '</div>',
              true
            );
            document.getElementById('mKapat').onclick = closeModal;
            document.getElementById('mIptal').onclick = closeModal;
            document.getElementById('bdEvetBtn').onclick = function () { closeModal(); kaydetBakiyeDuzelt(true); };
            document.getElementById('bdHayirBtn').onclick = function () { closeModal(); kaydetBakiyeDuzelt(false); };
            return;
          }

          kaydetBakiyeDuzelt(fark < 0 && ui.bakiyeDuzeltKesinti === 'evet');
          return;
        }

        if (op.bank === 'kasa') {
          if (ui.duzId) {
            yazdirId = ui.duzId;
            var old = bulKayit(ui.duzId);
            var pairId = old ? old.esId : null;
            data.kayitlar.forEach(function (x) {
              if (x.id === ui.duzId || (pairId && x.id === pairId)) {
                var out = x.ad === 'Kasa Transferi (Giden)';
                x.tarih = tarih; x.kasaId = out ? ui.kaynakKasa : ui.hedefKasa;
                x.kaynakKasa = out ? null : ui.kaynakKasa; x.hedefKasa = out ? ui.hedefKasa : null;
                x.aciklama = finalAcik; x.tutar = tutar; x.fotolar = ui.fotolar.slice();
              }
            });
            ui.duzId = null; toast('Kasa transferi güncellendi.');
          } else {
            var id1 = Date.now(), id2 = id1 + 1;
            yazdirId = id1;
            var ortak = { tarih: tarih, tur: 'transfer', aciklama: finalAcik, tutar: tutar, fotolar: ui.fotolar.slice(), kutular: { s: false, m: false, k: false }, olusturanId: kul.id, olusturanAd: kul.ad };
            data.kayitlar.unshift(
              Object.assign({}, ortak, { id: id1, kasaId: ui.kaynakKasa, ad: 'Kasa Transferi (Giden)', hedefKasa: ui.hedefKasa, esId: id2 }),
              Object.assign({}, ortak, { id: id2, kasaId: ui.hedefKasa, ad: 'Kasa Transferi (Gelen)', kaynakKasa: ui.kaynakKasa, esId: id1 })
            );
            toast('Kasa transferi kaydedildi.');
          }
        } else if (ui.duzId) {
          yazdirId = ui.duzId;
          data.kayitlar.forEach(function (x) {
            if (x.id === ui.duzId) {
              x.tarih = tarih; x.tur = op.tur; x.ad = op.name; x.banka = banka || null; x.hedefBanka = hBanka || null;
              x.aciklama = finalAcik; x.tutar = tutar; x.fotolar = ui.fotolar.slice();
            }
          });
          ui.duzId = null; toast('Kayıt güncellendi.');
        } else {
          var hedefKasaObj = islemHedefKasa();
          var hedefKasaId = hedefKasaObj ? hedefKasaObj.id : '__none__';
          if (hedefKasaId === '__none__') { ui.hata = 'Size atanmış aktif bir kasa bulunmuyor.'; render(); return; }
          yazdirId = Date.now();
          data.kayitlar.unshift({
            id: yazdirId, kasaId: hedefKasaId, tarih: tarih, tur: op.tur, ad: op.name,
            banka: banka || null, hedefBanka: hBanka || null, aciklama: finalAcik, tutar: tutar,
            fotolar: ui.fotolar.slice(), kutular: { s: false, m: false, k: false }, olusturanId: kul.id, olusturanAd: kul.ad
          });
          if (data.aktifKasaId !== hedefKasaId) {
            data.aktifKasaId = hedefKasaId;
            toast(op.name + ' ' + hedefKasaObj.ad + ' kasasına kaydedildi.');
          } else if (hedefKasaId === anaKasa().id && tarih !== bugunIso()) {
            toast(op.name + ' kaydedildi (Kayıtlar sekmesinde görüntülenir).');
          } else {
            toast(op.name + ' kaydedildi.');
          }
        }
        ui.aciklama = ''; ui.aciklamaNot = ''; ui.tutar = ''; ui.bakiyeDuzeltKesinti = ''; ui.banka = ''; ui.hedefBanka = ''; ui.fotolar = []; ui.hata = ''; ui.seciliKayitId = null;
        save(); render();
        if (sonraYazdir && yazdirId) makbuzAc(yazdirId);
      };

      var form = document.getElementById('islemForm');
      if (form) form.onsubmit = function (ev) { ev.preventDefault(); submitFormKaydet(false); };
      var kyb = document.getElementById('kaydetYazdirBtn');
      if (kyb) kyb.onclick = function () { submitFormKaydet(true); };
    }

    if (ui.sekme === 'arama' || ui.sekme === 'bakiye') {
      var bMi = ui.sekme === 'bakiye';
      var guncelleSonuc = function () {
        var alan = document.getElementById('abSonucAlan');
        if (alan) {
          alan.innerHTML = aramaSonucHtml(bMi);
          bindTableAndOzetEvents(bMi);
        }
      };
      function bindTableAndOzetEvents(isBak) {
        document.querySelectorAll('[data-makbuz]').forEach(function (b) {
          b.onclick = function () { makbuzAc(Number(b.getAttribute('data-makbuz'))); };
        });
        document.querySelectorAll('[data-kutu]').forEach(function (b) {
          b.onclick = function () {
            var p = b.getAttribute('data-kutu').split(':');
            var id = Number(p[0]), col = p[1];
            if (!kutuToggleYetkili(col)) return;
            data.kayitlar.forEach(function (k) {
              if (k.id === id) { k.kutular = k.kutular || { s: false, m: false, k: false }; k.kutular[col] = !k.kutular[col]; }
            });
            save(); guncelleSonuc();
          };
        });
        document.querySelectorAll('[data-duz]').forEach(function (b) {
          b.onclick = function () {
            var k = bulKayit(Number(b.getAttribute('data-duz')));
            if (!k || !kayitYetkili(k)) return;
            ui.duzId = k.id;
            ui.tarih = k.tarih; ui.banka = k.banka || ''; ui.hedefBanka = k.hedefBanka || '';
            ui.aciklama = k.aciklama === '-' ? '' : k.aciklama;
            ui.fotolar = (k.fotolar || []).slice(); ui.hata = ''; ui.bakiyeDuzeltKesinti = '';
            if (transferMi(k)) {
              ui.kat = 'kasa'; ui.opId = 'kasa-transferi';
              ui.kaynakKasa = k.ad === 'Kasa Transferi (Giden)' ? k.kasaId : (k.kaynakKasa || '');
              ui.hedefKasa = k.ad === 'Kasa Transferi (Giden)' ? (k.hedefKasa || '') : k.kasaId;
              ui.tutar = numToInput(k.tutar);
            } else if (k.ad && k.ad.indexOf('Banka Bakiye Düzelt') === 0) {
              ui.kat = 'banka'; ui.opId = 'banka-bakiye-duzelt';
              var oncekiBak = bankaHesaplananBakiye(k.banka, k.id);
              var hedefBak = oncekiBak + (k.ad === 'Banka Bakiye Düzelt (-)' ? -Number(k.tutar || 0) : Number(k.tutar || 0));
              ui.tutar = numToInput(Number(Math.max(0, hedefBak).toFixed(2)));
              ui.bakiyeDuzeltKesinti = 'hayir';
            } else if (k.ad === 'Visa Kart Ödemesi') {
              ui.kat = 'kredi'; ui.opId = 'kk-hesaptan-odeme';
              ui.tutar = numToInput(k.tutar);
            } else {
              var op = OPERATIONS.find(function (o) { return o.name === k.ad; });
              if (op) { ui.kat = op.cat; ui.opId = op.id; }
              ui.tutar = numToInput(k.tutar);
            }
            data.aktifKasaId = k.kasaId;
            ui.sekme = 'islem';
            render(); window.scrollTo({ top: 0, behavior: 'smooth' });
          };
        });
        document.querySelectorAll('[data-sil]').forEach(function (b) {
          b.onclick = function () {
            kayitSilOnayla(Number(b.getAttribute('data-sil')), function () { renderTop(); guncelleSonuc(); });
          };
        });
        document.querySelectorAll('[data-arama-ozet]').forEach(function (b) {
          b.onclick = function () { aramaOzetDetayModalAc(b.getAttribute('data-arama-ozet')); };
        });
        var abOz = document.getElementById('abOzetToggle');
        if (abOz) abOz.onclick = function () { if (isBak) ui.bakiyeOzetAcik = !ui.bakiyeOzetAcik; else ui.aramaOzetAcik = !ui.aramaOzetAcik; guncelleSonuc(); };
        document.querySelectorAll('[data-daha-fazla]').forEach(function (b) {
          b.onclick = function () {
            var p = b.getAttribute('data-daha-fazla').split(':');
            if (p[0] === 'bakiye') {
              ui.bakiyeLimit = p[1] === 'tumu' ? 1000000 : ((ui.bakiyeLimit || SAYFA_BOYUTU) + SAYFA_BOYUTU);
            } else if (p[0] === 'arama') {
              ui.aramaLimit = p[1] === 'tumu' ? 1000000 : ((ui.aramaLimit || SAYFA_BOYUTU) + SAYFA_BOYUTU);
            }
            guncelleSonuc();
          };
        });
      }

      baglaAutocomplete('abKelime', 'abKelimeAc', oneriler(true), function (val) {
        if (bMi) { ui.bakiyeKelime = val; ui.bakiyeLimit = SAYFA_BOYUTU; }
        else { ui.aramaKelime = val; ui.aramaLimit = SAYFA_BOYUTU; }
        guncelleSonuc();
      }, function () { guncelleSonuc(); }, { renderItem: cariOneriItemHtml });

      bindTableAndOzetEvents(bMi);
      document.querySelectorAll('[data-arama-donem]').forEach(function (b) {
        b.onclick = function () {
          var d = b.getAttribute('data-arama-donem') || 'tumu';
          ui.aramaDonem = d;
          var ar = donemTarihAraligi(d);
          ui.aramaBas = ar.bas;
          ui.aramaBit = ar.bit;
          ui.aramaOzetAcik = d !== 'tumu';
          ui.aramaLimit = SAYFA_BOYUTU;
          render();
        };
      });
      var abB = document.getElementById('abBas'); if (abB) abB.onchange = function () {
        if (bMi) { ui.bakiyeBas = abB.value; ui.bakiyeLimit = SAYFA_BOYUTU; }
        else { ui.aramaBas = abB.value; ui.aramaLimit = SAYFA_BOYUTU; ui.aramaDonem = ''; document.querySelectorAll('[data-arama-donem]').forEach(function (x) { x.classList.remove('aktif'); }); }
        guncelleSonuc();
      };
      var abBit = document.getElementById('abBit'); if (abBit) abBit.onchange = function () {
        if (bMi) { ui.bakiyeBit = abBit.value; ui.bakiyeLimit = SAYFA_BOYUTU; }
        else { ui.aramaBit = abBit.value; ui.aramaLimit = SAYFA_BOYUTU; ui.aramaDonem = ''; document.querySelectorAll('[data-arama-donem]').forEach(function (x) { x.classList.remove('aktif'); }); }
        guncelleSonuc();
      };
      var abT = document.getElementById('abTur'); if (abT) abT.onchange = function () { if (bMi) { ui.bakiyeTur = abT.value; ui.bakiyeLimit = SAYFA_BOYUTU; } else { ui.aramaTur = abT.value; ui.aramaLimit = SAYFA_BOYUTU; } guncelleSonuc(); };
      var abKs = document.getElementById('abKasa'); if (abKs) abKs.onchange = function () { if (bMi) { ui.bakiyeKasa = abKs.value; ui.bakiyeLimit = SAYFA_BOYUTU; } else { ui.aramaKasa = abKs.value; ui.aramaLimit = SAYFA_BOYUTU; } guncelleSonuc(); };
      var abKt = document.getElementById('abKutu'); if (abKt) abKt.onchange = function () { ui.aramaKutu = abKt.value; ui.aramaLimit = SAYFA_BOYUTU; guncelleSonuc(); };
      var abClr = document.getElementById('abTemizleBtn');
      if (abClr) abClr.onclick = function () {
        if (bMi) { ui.bakiyeKelime = ''; ui.bakiyeBas = ''; ui.bakiyeBit = ''; ui.bakiyeTur = ''; ui.bakiyeKasa = 'hepsi'; ui.bakiyeLimit = SAYFA_BOYUTU; }
        else { ui.aramaDonem = 'tumu'; ui.aramaKelime = ''; ui.aramaBas = ''; ui.aramaBit = ''; ui.aramaTur = ''; ui.aramaKasa = 'hepsi'; ui.aramaKutu = 'hepsi'; ui.aramaOzetAcik = false; ui.aramaLimit = SAYFA_BOYUTU; }
        render();
      };
      var abExcelBtn = document.getElementById('abExcelBtn');
      if (abExcelBtn) abExcelBtn.onclick = kayitlarExcelIndir;
      var abPrintBtn = document.getElementById('abPrintBtn');
      if (abPrintBtn) abPrintBtn.onclick = kayitlarA4YazdirAc;
      var abBazBtn = document.getElementById('abBazSonrasiBtn');
      if (abBazBtn) abBazBtn.onclick = function () {
        ui.bakiyeSadeceBazSonrasi = !ui.bakiyeSadeceBazSonrasi;
        ui.bakiyeLimit = SAYFA_BOYUTU;
        render();
      };
      var abBakEx = document.getElementById('abBakiyeExcelBtn');
      if (abBakEx) abBakEx.onclick = bakiyeExcelModalAc;
    }

    if (ui.sekme === 'cari') {
      function bindCariSatirEvents() {
        document.querySelectorAll('[data-cari-ekstre]').forEach(function (b) {
          b.onclick = function () {
            var ad = b.getAttribute('data-cari-ekstre') || '';
            ui.bakiyeKelime = ad;
            ui.bakiyeBas = '';
            ui.bakiyeBit = '';
            ui.bakiyeTur = '';
            ui.bakiyeSadeceBazSonrasi = false;
            ui.bakiyeLimit = SAYFA_BOYUTU;
            ui.sekme = 'bakiye';
            render();
          };
        });
        document.querySelectorAll('[data-cari-islem]').forEach(function (b) {
          b.onclick = function () {
            var ad = b.getAttribute('data-cari-islem') || '';
            ui.aciklama = ad;
            ui.sekme = 'islem';
            ui.hata = '';
            render();
            var ftFocus = document.getElementById('fTutar');
            if (ftFocus) ftFocus.focus();
          };
        });
        document.querySelectorAll('[data-cari-sil]').forEach(function (b) {
          b.onclick = function () {
            var idx = Number(b.getAttribute('data-cari-sil'));
            var liste = cariListesi();
            if (idx >= 0 && idx < liste.length) {
              liste.splice(idx, 1);
              data.yetkiAyar.cariListesi = liste;
              save();
              guncelleCariSonuc();
              toast('Müşteri listeden kaldırıldı.');
            }
          };
        });
        var hfb = document.getElementById('cariHareketFiltreBtn');
        if (hfb) hfb.onclick = function () {
          ui.cariSadeceHareketli = !ui.cariSadeceHareketli;
          ui.cariLimit = 50;
          guncelleCariSonuc();
        };
        document.querySelectorAll('[data-cari-daha]').forEach(function (b) {
          b.onclick = function () {
            var mode = b.getAttribute('data-cari-daha');
            ui.cariLimit = mode === 'tumu' ? 100000 : ((ui.cariLimit || 50) + 50);
            guncelleCariSonuc();
          };
        });
        var legacyBtn = document.getElementById('cariLegacyAktarBtn');
        if (legacyBtn) legacyBtn.onclick = function () {
          var liste = cariListesi();
          var aktarilacak = [];
          for (var i = 0; i < liste.length; i++) {
            var b = Number(liste[i].bakiye) || 0;
            if (Math.abs(b) > 0.004) {
              aktarilacak.push({ ad: liste[i].ad, tutar: b, not: liste[i].not || '' });
            }
          }
          if (!aktarilacak.length) return;
          var res = cariDevirYazToplu(aktarilacak, 'ekle');
          data.yetkiAyar.cariListesi = liste.map(function (c) {
            return { ad: c.ad, bakiye: 0, not: c.not || '' };
          });
          data.yetkiAyar.cariBazTs = null;
          data.yetkiAyar.cariBazTarih = null;
          ui.bakiyeSadeceBazSonrasi = false;
          save();
          render();
          toast(res.eklenen + ' adet geriye dönük Cari Devir kaydı Bakiye İşlemlerine aktarıldı.');
        };
      }
      function guncelleCariSonuc() {
        var alan = document.getElementById('cariSonucAlan');
        if (alan) {
          alan.innerHTML = cariSonucHtml();
          bindCariSatirEvents();
        }
      }
      bindCariSatirEvents();

      baglaAutocomplete('cariAraInp', 'cariAraAc', cariListesi().map(function (c) { return c.ad; }), function (val) {
        ui.cariKelime = val;
        ui.cariLimit = 50;
        guncelleCariSonuc();
      }, function () { guncelleCariSonuc(); }, { renderItem: cariOneriItemHtml });

      var cex = document.getElementById('cariExcelInp');
      if (cex) cex.onchange = function (ev) {
        var f = ev.target.files && ev.target.files[0];
        ev.target.value = '';
        if (!f || !window.ErtuCloud || !window.ErtuCloud.parseExcelCari) return;
        toast('Excel dosyası okunuyor...');
        window.ErtuCloud.parseExcelCari(f).then(function (items) {
          if (!items || !items.length) {
            toast('Dosyada geçerli müşteri adı ve bakiye satırı bulunamadı.');
            return;
          }
          function uygulaCariExcel(mod) {
            var d = new Date();
            var gTxt = tarihTr(bugunIso()) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
            var devirGirisleri = items.map(function (it) {
              return { ad: it.ad, tutar: Number(it.bakiye) || 0, not: it.not ? String(it.not).trim() : '' };
            });
            var res = cariDevirYazToplu(devirGirisleri, mod);
            data.yetkiAyar.cariListesi = items.map(function (it) {
              return { ad: it.ad, bakiye: 0, not: it.not ? String(it.not).trim() : '' };
            });
            data.yetkiAyar.cariGuncelleme = gTxt;
            data.yetkiAyar.cariBazTs = null;
            data.yetkiAyar.cariBazTarih = null;
            ui.bakiyeSadeceBazSonrasi = false;
            ui.cariSadeceHareketli = false;
            ui.cariLimit = 50;
            save();
            render();
            toast(items.length + ' cari yüklendi · ' + res.eklenen + ' geriye dönük Cari Devir kaydı işlendi.');
          }

          var hMap = cariHareketHaritasi();
          var cakisanSay = 0;
          for (var i = 0; i < items.length; i++) {
            var h = hMap[normCariKey(items[i].ad)];
            if (h && h.islemAdet > 0) cakisanSay++;
          }
          if (!cakisanSay) {
            uygulaCariExcel('ekle');
            return;
          }
          showModal(
            '<div class="modal-ust"><h3>Cari Excel Aktarım Yöntemi</h3><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
            '<div class="modal-govde">' +
              '<p style="margin:0 0 10px; font-size:13px; color:#24405c;">Yüklediğiniz listedeki <strong>' + cakisanSay + '</strong> caride zaten kayıtlı işlem bulunuyor. Geriye dönük <strong>Cari Devir</strong> kayıtları nasıl oluşturulsun?</p>' +
              '<div style="display:flex; flex-direction:column; gap:8px;">' +
                '<button type="button" class="aksiyon-btn koyu" id="cxEkleBtn" style="padding:10px; text-align:left;"><strong>Mevcut İşlemlere Ekle (Önerilen)</strong><div style="font-size:11.5px; font-weight:400; opacity:0.9; margin-top:2px;">Excel bakiyesini geriye dönük Cari Devir olarak ekler (Mevcut İşlemler + Excel = Güncel Bakiye).</div></button>' +
                '<button type="button" class="aksiyon-btn" id="cxEsitleBtn" style="padding:10px; text-align:left;"><strong>Excel Bakiyesine Eşitle</strong><div style="font-size:11.5px; font-weight:400; color:#47627e; margin-top:2px;">Geriye dönük düzeltme kaydı ekleyerek toplam bakiyeyi tam olarak Excel rakamına eşitler.</div></button>' +
              '</div>' +
            '</div>',
            true
          );
          var mK = document.getElementById('mKapat'); if (mK) mK.onclick = closeModal;
          document.getElementById('cxEkleBtn').onclick = function () { closeModal(); uygulaCariExcel('ekle'); };
          document.getElementById('cxEsitleBtn').onclick = function () { closeModal(); uygulaCariExcel('esitle'); };
        }).catch(function (err) {
          toast('Excel okunamadı: ' + (err && err.message ? err.message : 'Geçersiz dosya'));
        });
      };

      var cye = document.getElementById('cariYeniEkleBtn');
      if (cye) cye.onclick = function () {
        var ad = (document.getElementById('cariYeniAd').value || '').trim();
        var bak = parseTutar((document.getElementById('cariYeniBakiye').value || '').trim());
        var notVal = (document.getElementById('cariYeniNot').value || '').trim();
        if (!ad) { toast('Lütfen müşteri adı yazın.'); return; }
        if (isNaN(bak)) bak = 0;
        var mevcut = cariListesi();
        var normAd = normCariKey(ad);
        var idx = mevcut.findIndex(function (c) { return normCariKey(c.ad) === normAd; });
        var yeniKayit = { ad: ad, bakiye: 0, not: notVal };
        if (idx !== -1) mevcut[idx] = yeniKayit;
        else mevcut.unshift(yeniKayit);
        data.yetkiAyar.cariListesi = mevcut;
        cariDevirYazToplu([{ ad: ad, tutar: bak, not: notVal }], 'ekle');
        var d = new Date();
        data.yetkiAyar.cariGuncelleme = tarihTr(bugunIso()) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
        save();
        render();
        var cbSon = cariCanliBilgi(yeniKayit);
        var biSon = cariBakiyeBilgi(cbSon.guncelBakiye);
        toast(ad + ' için geriye dönük bakiye işlendi · Güncel: ' + biSon.metin);
      };

      var ctl = document.getElementById('cariTemizleListeBtn');
      if (ctl) ctl.onclick = function () {
        showConfirm('Cari Listesini Temizle', 'Yüklenen Excel müşteri bakiye listesi tamamen temizlensin mi?', 'Temizle', function () {
          data.yetkiAyar.cariListesi = [];
          data.yetkiAyar.cariGuncelleme = null;
          data.yetkiAyar.cariBazTs = null;
          data.yetkiAyar.cariBazTarih = null;
          ui.cariSadeceHareketli = false;
          save();
          render();
          toast('Cari listesi temizlendi.');
        });
      };
    }

    if (ui.sekme === 'ayarlar') {
      var sfb = document.getElementById('setFirmaBtn');
      if (sfb) sfb.onclick = function () { data.firmaAd = document.getElementById('setFirmaInp').value.trim() || 'ErtuKasa'; save(); render(); toast('İşletme adı kaydedildi.'); };
      var oap = document.getElementById('openAdminPanelBtn'); if (oap) oap.onclick = adminFirmaYonetModalAc;
      var oyfa = document.getElementById('openYeniFirmaAdminBtn'); if (oyfa) oyfa.onclick = adminFirmaAcModalAc;
      var addBtn = document.getElementById('ayarDestekDonBtn');
      if (addBtn) addBtn.onclick = function () { if (cloudCompanies.length) switchCompany(cloudCompanies[0].id); };
      var grantSup = document.getElementById('grantSupportBtn');
      if (grantSup) grantSup.onclick = function () {
        var durSel = document.getElementById('supportDurationSel');
        var hrs = durSel ? (Number(durSel.value) || 1) : 1;
        grantSup.disabled = true;
        window.ErtuCloud.setSupportAccess(activeCompanyId, { action: 'grant', durationHours: hrs }).then(function (res) {
          companySupportAccess = res.destekErisim;
          render();
          toast('Geçici destek erişim izni (' + hrs + ' saat) açıldı.');
        }).catch(function (err) {
          grantSup.disabled = false;
          toast(err && err.message ? err.message : 'Destek izni açılamadı.');
        });
      };
      var revSup = document.getElementById('revokeSupportBtn');
      if (revSup) revSup.onclick = function () {
        revSup.disabled = true;
        window.ErtuCloud.setSupportAccess(activeCompanyId, { action: 'revoke' }).then(function (res) {
          companySupportAccess = res.destekErisim;
          render();
          toast('Destek erişim izni kapatıldı.');
        }).catch(function (err) {
          revSup.disabled = false;
          toast(err && err.message ? err.message : 'Destek izni kapatılamadı.');
        });
      };
      var ckBtn = document.getElementById('copyFirmaKodBtn');
      if (ckBtn) ckBtn.onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(activeCompanyCode).then(function () { toast('Firma kodu kopyalandı: ' + activeCompanyCode); });
        } else {
          toast('Firma Kodu: ' + activeCompanyCode);
        }
      };
      var swGoogleBtn = document.getElementById('switchToGoogleAuthBtn');
      if (swGoogleBtn) swGoogleBtn.onclick = function () {
        var prevCompanyId = activeCompanyId;
        swGoogleBtn.disabled = true;
        window.ErtuCloud.signOut().then(function () {
          try { sessionStorage.removeItem('ertukasa_boot_mode'); } catch (e) {}
          clearUiViewState(prevCompanyId);
          companySession = null;
          cloudUser = null;
          isProgramOwner = false;
          companyLicense = null;
          activeCompanyId = null;
          activeCompanyCode = '';
          cloudCompanies = [];
          showAuthScreen('Program Sahibi veya kendi Google hesabınızla giriş yapın.', true, '');
        }).catch(function (err) {
          swGoogleBtn.disabled = false;
          toast(err && err.message ? err.message : 'Oturum değiştirilemedi.');
        });
      };
      document.querySelectorAll('[data-kutu-gor]').forEach(function (cb) {
        cb.onchange = function () {
          var key = cb.getAttribute('data-kutu-gor');
          var g = kutuVarsayilan();
          g[key] = cb.checked;
          kutuGorunurlukAyarla(g);
          save(); render();
        };
      });
      var omm = document.getElementById('openModulModalBtn'); if (omm) omm.onclick = modulYonetModalAc;
      var okm = document.getElementById('openKasaModalBtn'); if (okm) okm.onclick = kasaYonetModalAc;
      var okl = document.getElementById('openKulModalBtn'); if (okl) okl.onclick = kulYonetModalAc;

      var csvB = document.getElementById('csvIndirBtn');
      if (csvB) csvB.onclick = function () {
        if (!data.kayitlar.length) { toast('Aktarılacak kayıt yok.'); return; }
        var rows = [['Durum', 'Kasa', 'Tarih', 'İşlem Türü', 'Banka', 'Açıklama', 'Tutar', 'Kaydeden']].concat(data.kayitlar.map(function (k) {
          return [k.teslimEdildi ? 'Devredildi' : 'Aktif', kasaAd(k.kasaId), tarihTr(k.tarih), k.ad, k.hedefBanka ? k.banka + ' -> ' + k.hedefBanka : (k.banka || '-'), k.aciklama, Number(k.tutar).toFixed(2).replace('.', ','), k.olusturanAd];
        }));
        var csv = '\uFEFF' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';'); }).join('\r\n');
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.download = 'ErtuKasa_' + bugunIso() + '.csv'; a.click();
      };
      var yb = document.getElementById('yedekIndirBtn');
      if (yb) yb.onclick = function () {
        var exportCopy = Object.assign({}, data, {
          kullanicilar: (data.kullanicilar || []).map(function (u) {
            return Object.assign({}, u, { sifre: '' });
          })
        });
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(exportCopy, null, 2)], { type: 'application/json' })); a.download = 'ErtuKasa_Yedek_' + bugunIso() + '.json'; a.click();
      };
      var yi = document.getElementById('yedekYukleInp');
      if (yi) yi.onchange = function (ev) {
        var f = ev.target.files[0]; if (!f) return;
        var r = new FileReader();
        r.onload = function (res) {
          try {
            var p = JSON.parse(res.target.result);
            if (!p || !Array.isArray(p.kayitlar)) { toast('Geçersiz yedek dosyası.'); return; }
            var yedekData = normalizeData(p);
            var existingStaff = (data.kullanicilar || []).map(function (u) {
              var copy = Object.assign({}, u, { sifre: '' });
              if (copy.ozelOps && typeof copy.ozelOps === 'object') copy.ozelOps = Object.assign({}, copy.ozelOps);
              return copy;
            });
            var currentAktifKulId = data.aktifKulId;
            if (!Array.isArray(yedekData.kullanicilar) || !yedekData.kullanicilar.length) {
              yedekData.kullanicilar = existingStaff;
              yedekData.aktifKulId = currentAktifKulId;
            }
            if (!Array.isArray(yedekData.kasalar) || !yedekData.kasalar.length) {
              yedekData.kasalar = (data.kasalar || []).slice();
            }
            if (!yedekData.kasalar.some(function (ks) { return ks.id === yedekData.aktifKasaId; })) {
              var ilkAktif = yedekData.kasalar.find(function (ks) { return ks.aktif !== false; }) || yedekData.kasalar[0];
              if (ilkAktif) yedekData.aktifKasaId = ilkAktif.id;
            }

            var existingIds = {};
            existingStaff.forEach(function (u) { existingIds[u.id] = true; });
            var gorulenId = {};
            var temizYedekKul = [];
            yedekData.kullanicilar.forEach(function (u) {
              if (!u || !u.id || gorulenId[u.id]) return;
              gorulenId[u.id] = true;
              var copy = Object.assign({}, u);
              if (copy.ozelOps && typeof copy.ozelOps === 'object') copy.ozelOps = Object.assign({}, copy.ozelOps);
              var rawSif = typeof copy.sifre === 'string' ? copy.sifre.trim() : '';
              var validSif = rawSif && rawSif !== '***' && rawSif.length >= 4 && rawSif.length <= 64 ? rawSif : '';
              copy.sifre = existingIds[copy.id] ? '' : validSif;
              temizYedekKul.push(copy);
            });
            yedekData.kullanicilar = temizYedekKul.length ? temizYedekKul : existingStaff;

            var eksikSifreli = yedekData.kullanicilar.filter(function (u) {
              return !existingIds[u.id] && !u.sifre;
            });

            function uygulaVeKaydetYedek(sonData) {
              var prevData = data;
              var prevSynced = {
                settings: lastSynced.settings,
                staff: lastSynced.staff,
                registers: lastSynced.registers,
                transactions: lastSynced.transactions
              };
              data = sonData;
              showModal(
                '<div class="modal-ust"><h2>Yedek Kaydediliyor</h2></div>' +
                '<div style="padding:18px 4px; font-size:14px; color:#334155;">' +
                'Yedek verileri sunucuya kaydediliyor (' + (sonData.kayitlar ? sonData.kayitlar.length : 0) + ' işlem). Lütfen bekleyin...</div>',
                true
              );
              save(true, { silentError: true }).then(function () {
                closeModal();
                render();
                toast('Yedek başarıyla kaydedildi (' + (data.kayitlar ? data.kayitlar.length : 0) + ' işlem).');
              }).catch(function (err) {
                data = prevData;
                lastSynced = prevSynced;
                render();
                var errMsg = err && err.message ? err.message : 'Bağlantı sorunu';
                showModal(
                  '<div class="modal-ust"><h2>Yedek Kaydedilemedi</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
                  '<p style="font-size:14px; color:#b91c1c; margin:0 0 12px;">' + esc(errMsg) + '</p>' +
                  '<p style="font-size:13px; color:#475569; margin:0 0 16px;">Mevcut verileriniz değiştirilmeden korundu.</p>' +
                  '<button type="button" class="aksiyon-btn koyu" style="width:100%;" id="mTamam">Tamam</button>',
                  true
                );
                var mk = document.getElementById('mKapat'); if (mk) mk.onclick = closeModal;
                var mt = document.getElementById('mTamam'); if (mt) mt.onclick = closeModal;
              });
            }

            if (!eksikSifreli.length) {
              if (!yedekData.kullanicilar.some(function (u) { return u.id === yedekData.aktifKulId; })) {
                yedekData.aktifKulId = yedekData.kullanicilar.some(function (u) { return u.id === currentAktifKulId; })
                  ? currentAktifKulId
                  : yedekData.kullanicilar[0].id;
              }
              uygulaVeKaydetYedek(yedekData);
              return;
            }

            var isimListesi = eksikSifreli.map(function (u) {
              return '<li>' + esc(u.ad || u.id) + ' (' + (u.rol === 'yonetici' ? 'Yönetici' : 'Saha') + ')</li>';
            }).join('');
            showModal(
              '<div class="modal-ust"><h2>Yedek Kullanıcıları</h2><button type="button" class="kapat-btn" id="mKapat">Kapat</button></div>' +
              '<p style="font-size:13.5px; color:#334155; margin:0 0 10px;">' +
              'Yedek dosyasında güvenlik nedeniyle şifreler saklanmadığından aşağıdaki yeni kullanıcıların şifresi boş görünüyor:</p>' +
              '<ul style="margin:0 0 14px; padding-left:18px; font-size:13px; color:#1e293b;">' + isimListesi + '</ul>' +
              '<button type="button" class="aksiyon-btn koyu" style="width:100%; margin-bottom:12px;" id="yedekKoruBtn">' +
              'Kayıtları Geri Yükle (Mevcut Kullanıcıları Koru)</button>' +
              '<div style="border-top:1px solid #cbd5e1; padding-top:12px;">' +
              '<label for="yedekGeciciSifre" style="display:block; font-size:12.5px; font-weight:600; color:#334155; margin-bottom:6px;">' +
              'Yeni kullanıcıları da eklemek için geçici şifre (en az 4 karakter)</label>' +
              '<div style="display:flex; gap:6px; align-items:stretch; margin-bottom:8px;">' +
              '<input type="password" id="yedekGeciciSifre" placeholder="En az 4 karakter geçici şifre" autocomplete="new-password" ' +
              'style="flex:1; min-width:0; box-sizing:border-box; padding:9px 10px; border:1px solid #94a3b8; border-radius:6px; font-size:14px;">' +
              '<button type="button" class="aksiyon-btn" id="yedekSifreGoster" style="padding:0 12px; font-size:12.5px; white-space:nowrap;">Göster</button>' +
              '</div>' +
              '<div id="yedekSifreHata" style="display:none; font-size:12.5px; color:#b91c1c; margin-bottom:8px;"></div>' +
              '<div style="display:flex; gap:8px;">' +
              '<button type="button" class="aksiyon-btn" style="flex:1;" id="yedekEkleBtn">Kullanıcıları da Ekle ve Geri Yükle</button>' +
              '<button type="button" class="aksiyon-btn" id="mIptal">Vazgeç</button>' +
              '</div></div>',
              true
            );
            var mkEl = document.getElementById('mKapat'); if (mkEl) mkEl.onclick = closeModal;
            var miEl = document.getElementById('mIptal'); if (miEl) miEl.onclick = closeModal;
            var yedekGosterBtn = document.getElementById('yedekSifreGoster');
            if (yedekGosterBtn) yedekGosterBtn.onclick = function () {
              var sInp = document.getElementById('yedekGeciciSifre');
              if (!sInp) return;
              var goster = sInp.type === 'password';
              sInp.type = goster ? 'text' : 'password';
              yedekGosterBtn.textContent = goster ? 'Gizle' : 'Göster';
            };
            var koruBtn = document.getElementById('yedekKoruBtn');
            if (koruBtn) koruBtn.onclick = function () {
              yedekData.kullanicilar = existingStaff;
              yedekData.aktifKulId = currentAktifKulId;
              uygulaVeKaydetYedek(yedekData);
            };
            var ekleBtn = document.getElementById('yedekEkleBtn');
            if (ekleBtn) ekleBtn.onclick = function () {
              var sInp = document.getElementById('yedekGeciciSifre');
              var hataEl = document.getElementById('yedekSifreHata');
              var gecici = sInp ? sInp.value.trim() : '';
              if (gecici.length < 4 || gecici.length > 64) {
                if (hataEl) {
                  hataEl.textContent = 'Geçici şifre en az 4, en fazla 64 karakter olmalıdır.';
                  hataEl.style.display = 'block';
                }
                return;
              }
              var eksikMap = {};
              eksikSifreli.forEach(function (u) { eksikMap[u.id] = true; });
              yedekData.kullanicilar = yedekData.kullanicilar.map(function (u) {
                if (eksikMap[u.id]) return Object.assign({}, u, { sifre: gecici });
                return u;
              });
              if (!yedekData.kullanicilar.some(function (u) { return u.id === yedekData.aktifKulId; })) {
                yedekData.aktifKulId = yedekData.kullanicilar.some(function (u) { return u.id === currentAktifKulId; })
                  ? currentAktifKulId
                  : yedekData.kullanicilar[0].id;
              }
              uygulaVeKaydetYedek(yedekData);
            };
          } catch (e) { toast('Yedek okunamadı.'); }
        };
        r.readAsText(f); ev.target.value = '';
      };
    }
  }

  // Üst çubuk delegasyonları
  document.getElementById('sekmeCubugu').addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-sekme]');
    if (!b) return;
    var yeniSekme = b.getAttribute('data-sekme');
    var degisti = yeniSekme !== ui.sekme;
    ui.sekme = yeniSekme;
    if (ui.sekme === 'islem') {
      ui.kasalarAcik = ui.kasalarKullaniciTercih !== null ? ui.kasalarKullaniciTercih : masaustuYoneticiKasaVarsayilan();
    }
    ui.seciliKayitId = null;
    if (ui.sekme === 'islem') {
      if (kulIslemKasaKilitli()) {
        var hkSekme = islemHedefKasa();
        if (hkSekme && hkSekme.id && hkSekme.id !== '__none__') {
          data.aktifKasaId = hkSekme.id;
        }
      }
      ui.duzId = null;
      save();
    }
    if (degisti) sekmeGecmisiEkle(yeniSekme);
    render();
  });

  document.getElementById('mainContent').addEventListener('click', function (ev) {
    if (ev.target.closest('button, a, input, select, label, textarea')) return;
    var satir = ev.target.closest('[data-satir-id]');
    if (!satir) return;
    var id = Number(satir.getAttribute('data-satir-id'));
    var ayni = ui.seciliKayitId === id;
    document.querySelectorAll('#mainContent [data-satir-id]').forEach(function (el) {
      el.classList.remove('secili-satir');
      el.classList.remove('secili-kart');
    });
    if (ayni) {
      ui.seciliKayitId = null;
    } else {
      ui.seciliKayitId = id;
      document.querySelectorAll('#mainContent [data-satir-id="' + id + '"]').forEach(function (el) {
        if (el.tagName === 'TR') el.classList.add('secili-satir');
        else el.classList.add('secili-kart');
      });
    }
  });

  document.getElementById('kasaCubugu').addEventListener('click', function (ev) {
    var toggleBtn = ev.target.closest('#kasalarToggleBtn');
    if (toggleBtn) {
      ui.kasalarAcik = !ui.kasalarAcik;
      ui.kasalarKullaniciTercih = ui.kasalarAcik;
      renderTop();
      return;
    }
    var kb = ev.target.closest('[data-kasa]');
    if (kb) {
      var secilenId = kb.getAttribute('data-kasa');
      if (secilenId === data.aktifKasaId && !ui.kasalarAcik) return;
      data.aktifKasaId = secilenId;
      ui.duzId = null;
      ui.seciliKayitId = null;
      ui.islemLimit = SAYFA_BOYUTU;
      var alicilar = transferAlabilirKasalar();
      ui.hedefKasa = alicilar.some(function (r) { return r.id === data.aktifKasaId; })
        ? data.aktifKasaId
        : ((alicilar[0] && alicilar[0].id) || '');
      var gonderenler = ui.hedefKasa ? transferGonderebilirKasalar(ui.hedefKasa) : [];
      ui.kaynakKasa = gonderenler[0] ? gonderenler[0].id : '';
      save(); render(); return;
    }
    if (ev.target.closest('#teslimBtn')) { teslimModalAc(); return; }
  });

  // Bilgisayarda sekmeler arası yön tuşları ile gezinme
  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
    if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight' && ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
    var appEl = document.getElementById('appRoot');
    if (!appEl || appEl.style.display === 'none') return;
    var modalEl = document.getElementById('modalContainer');
    if (modalEl && modalEl.innerHTML.trim()) return;

    var ae = document.activeElement;
    var tag = ae && ae.tagName ? ae.tagName.toUpperCase() : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) return;

    function cycleBtns(container, itemSel, delta, refSelBuilder) {
      if (!container) return false;
      var btns = Array.prototype.slice.call(container.querySelectorAll(itemSel));
      if (!btns.length) return false;
      var curIdx = btns.indexOf(ae);
      if (curIdx === -1) {
        curIdx = btns.findIndex(function (el) { return el.classList.contains('aktif') || el.classList.contains('acik'); });
      }
      if (curIdx === -1) curIdx = 0;
      var nextIdx = (curIdx + delta + btns.length) % btns.length;
      var target = btns[nextIdx];
      var refSel = refSelBuilder(target);
      target.click();
      setTimeout(function () {
        var el = refSel ? document.querySelector(refSel) : null;
        if (el && el.focus) el.focus();
      }, 0);
      return true;
    }

    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      var delta = ev.key === 'ArrowRight' ? 1 : -1;
      if (ae && ae.matches && ae.matches('.grup-baslik')) {
        ev.preventDefault();
        cycleBtns(ae.closest('.islem-gruplari-grid'), '.grup-baslik', delta, function (t) {
          return '.grup-baslik[data-kat="' + t.getAttribute('data-kat') + '"]';
        });
        return;
      }
      if (ae && ae.matches && ae.matches('.kalem-btn')) {
        ev.preventDefault();
        cycleBtns(ae.closest('.kalem-butonlari'), '.kalem-btn', delta, function (t) {
          return '.kalem-btn[data-op="' + t.getAttribute('data-op') + '"]';
        });
        return;
      }
      if (ae && ae.matches && ae.matches('.kasa-btn')) {
        ev.preventDefault();
        cycleBtns(ae.closest('.kasa-butonlar-scroll'), '.kasa-btn', delta, function (t) {
          return '.kasa-btn[data-kasa="' + t.getAttribute('data-kasa') + '"]';
        });
        return;
      }
      if (ae && ae.matches && ae.matches('.bilgi-btn')) {
        ev.preventDefault();
        cycleBtns(ae.closest('.bilgi-bar'), '.bilgi-btn', delta, function (t) {
          var k = t.getAttribute('data-bilgi-kasa');
          if (k) return '.bilgi-btn[data-bilgi-kasa="' + k + '"]';
          var d = t.getAttribute('data-bilgi-donem');
          return d ? '.bilgi-btn[data-bilgi-donem="' + d + '"]' : '';
        });
        return;
      }
      if (ae && ae.matches && ae.matches('.donem-btn')) {
        ev.preventDefault();
        cycleBtns(ae.closest('.donem-grup'), '.donem-btn', delta, function (t) {
          return '.donem-btn[data-arama-donem="' + t.getAttribute('data-arama-donem') + '"]';
        });
        return;
      }
      ev.preventDefault();
      cycleBtns(document.getElementById('sekmeCubugu'), '.sekme-btn', delta, function (t) {
        return '#sekmeCubugu .sekme-btn[data-sekme="' + t.getAttribute('data-sekme') + '"]';
      });
      return;
    }

    if (ev.key === 'ArrowDown') {
      if (ae && ae.matches && ae.matches('.sekme-btn')) {
        var nextGrp = document.querySelector('.grup-baslik.acik, .grup-baslik, .bilgi-btn.aktif, .bilgi-btn');
        if (nextGrp) { ev.preventDefault(); nextGrp.focus(); }
      } else if (ae && ae.matches && ae.matches('.grup-baslik')) {
        var nextOp = document.querySelector('.kalem-btn.aktif, .kalem-btn');
        if (nextOp) { ev.preventDefault(); nextOp.focus(); }
      } else if (ae && ae.matches && ae.matches('.kalem-btn')) {
        var nextInp = document.querySelector('#fBanka:not([disabled]), #fKaynakKasa, #fAciklama, #fTarih');
        if (nextInp) { ev.preventDefault(); nextInp.focus(); }
      }
    } else if (ev.key === 'ArrowUp') {
      if (ae && ae.matches && ae.matches('.kalem-btn')) {
        var prevGrp = document.querySelector('.grup-baslik.acik, .grup-baslik');
        if (prevGrp) { ev.preventDefault(); prevGrp.focus(); }
      } else if (ae && ae.matches && ae.matches('.grup-baslik')) {
        var prevSekme = document.querySelector('#sekmeCubugu .sekme-btn.aktif, #sekmeCubugu .sekme-btn');
        if (prevSekme) { ev.preventDefault(); prevSekme.focus(); }
      }
    }
  });

  function kapatDisAcListeleri(target) {
    document.querySelectorAll('.ac-list').forEach(function (ul) {
      var wrap = ul.closest('.ac-wrap');
      if (!wrap || !wrap.contains(target)) ul.style.display = 'none';
    });
  }
  document.addEventListener('mousedown', function (ev) { kapatDisAcListeleri(ev.target); });
  document.addEventListener('touchstart', function (ev) { kapatDisAcListeleri(ev.target); }, { passive: true });

  (function () {
    var klavyeTimer = null;
    function yaziAlaniMi(el) {
      if (!el || !el.tagName) return false;
      var tag = el.tagName.toUpperCase();
      if (tag === 'TEXTAREA') return true;
      if (tag !== 'INPUT') return false;
      var type = (el.type || 'text').toLowerCase();
      return type !== 'checkbox' && type !== 'radio' && type !== 'file' && type !== 'button' && type !== 'submit' && type !== 'range';
    }
    function mobilMi() {
      return window.matchMedia && window.matchMedia('(max-width: 768px), (pointer: coarse)').matches;
    }
    document.addEventListener('focusin', function (ev) {
      if (!mobilMi() || !yaziAlaniMi(ev.target)) return;
      if (klavyeTimer) { clearTimeout(klavyeTimer); klavyeTimer = null; }
      document.body.classList.add('klavye-acik');
    });
    document.addEventListener('focusout', function () {
      if (klavyeTimer) clearTimeout(klavyeTimer);
      klavyeTimer = setTimeout(function () {
        if (!yaziAlaniMi(document.activeElement)) {
          document.body.classList.remove('klavye-acik');
        }
      }, 180);
    });
  })();

  document.addEventListener('click', function (ev) {
    var img = ev.target.closest('img[data-zoom]');
    if (!img) return;
    var rawSrc = img.getAttribute('data-zoom') || img.src || '';
    var guvSrc = safeImgSrc(rawSrc);
    if (!guvSrc) return;

    var scope = img.closest('.foto-onizleme-liste') || img.closest('.modal-kutu') || img.parentElement || document;
    var allImgs = Array.prototype.slice.call(scope.querySelectorAll('img[data-zoom]'));
    var list = [];
    var startIdx = 0;
    allImgs.forEach(function (el) {
      var s = safeImgSrc(el.getAttribute('data-zoom') || el.src || '');
      if (!s) return;
      if (el === img) startIdx = list.length;
      list.push(s);
    });
    if (!list.length) list = [guvSrc];

    var eski = document.getElementById('fotoViewerOverlay');
    if (eski) eski.remove();

    var idx = startIdx;
    var scale = 1;
    var tx = 0;
    var ty = 0;
    var MIN_SCALE = 1;
    var MAX_SCALE = 6;
    var viewerPushed = false;

    var ov = document.createElement('div');
    ov.id = 'fotoViewerOverlay';
    ov.className = 'foto-viewer-overlay';

    var bar = document.createElement('div');
    bar.className = 'foto-viewer-bar';

    var sayac = document.createElement('span');
    sayac.className = 'foto-viewer-sayac';

    var btnPrev = document.createElement('button');
    btnPrev.type = 'button'; btnPrev.className = 'fv-btn'; btnPrev.textContent = '‹ Önceki';
    var btnNext = document.createElement('button');
    btnNext.type = 'button'; btnNext.className = 'fv-btn'; btnNext.textContent = 'Sonraki ›';
    var btnOut = document.createElement('button');
    btnOut.type = 'button'; btnOut.className = 'fv-btn'; btnOut.textContent = '−'; btnOut.title = 'Küçült';
    var pct = document.createElement('span');
    pct.className = 'foto-viewer-pct'; pct.textContent = '100%';
    var btnIn = document.createElement('button');
    btnIn.type = 'button'; btnIn.className = 'fv-btn'; btnIn.textContent = '+'; btnIn.title = 'Büyüt';
    var btnReset = document.createElement('button');
    btnReset.type = 'button'; btnReset.className = 'fv-btn'; btnReset.textContent = 'Sıfırla';
    var btnClose = document.createElement('button');
    btnClose.type = 'button'; btnClose.className = 'fv-btn fv-kapat'; btnClose.textContent = 'Kapat ×';

    var solGrup = document.createElement('div');
    solGrup.className = 'fv-grup';
    if (list.length > 1) {
      solGrup.appendChild(btnPrev);
      solGrup.appendChild(sayac);
      solGrup.appendChild(btnNext);
    } else {
      sayac.textContent = '1 / 1';
      solGrup.appendChild(sayac);
    }

    var sagGrup = document.createElement('div');
    sagGrup.className = 'fv-grup';
    sagGrup.appendChild(btnOut);
    sagGrup.appendChild(pct);
    sagGrup.appendChild(btnIn);
    sagGrup.appendChild(btnReset);
    sagGrup.appendChild(btnClose);

    bar.appendChild(solGrup);
    bar.appendChild(sagGrup);

    var stage = document.createElement('div');
    stage.className = 'foto-viewer-stage';
    var zoomImg = document.createElement('img');
    zoomImg.className = 'foto-viewer-img';
    zoomImg.draggable = false;
    stage.appendChild(zoomImg);

    var ipucu = document.createElement('div');
    ipucu.className = 'foto-viewer-ipucu';
    ipucu.textContent = list.length > 1
      ? 'Fare tekerleği ile büyütün · Sürükleyerek kaydırın · Önceki/Sonraki ile geçiş yapın'
      : 'Fare tekerleği ile büyütün · Sürükleyerek sağa/sola kaydırın · Çift tık ile yakınlaşın';

    ov.appendChild(bar);
    ov.appendChild(stage);
    ov.appendChild(ipucu);
    document.body.appendChild(ov);

    function clampPan() {
      var sw = stage.clientWidth || window.innerWidth;
      var sh = stage.clientHeight || window.innerHeight;
      var iw = zoomImg.offsetWidth || 0;
      var ih = zoomImg.offsetHeight || 0;
      var maxX = Math.max(0, (iw * scale - sw) / 2 + 80);
      var maxY = Math.max(0, (ih * scale - sh) / 2 + 80);
      if (scale <= 1.01) { tx = 0; ty = 0; }
      else {
        tx = Math.max(-maxX, Math.min(maxX, tx));
        ty = Math.max(-maxY, Math.min(maxY, ty));
      }
    }
    function applyTransform() {
      clampPan();
      zoomImg.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + scale.toFixed(3) + ')';
      pct.textContent = Math.round(scale * 100) + '%';
      stage.classList.toggle('zoomed', scale > 1.02);
    }
    function resetView() {
      scale = 1; tx = 0; ty = 0;
      applyTransform();
    }
    function setZoom(nextScale, pivotClientX, pivotClientY) {
      var clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
      if (Math.abs(clamped - scale) < 0.001) return;
      if (pivotClientX != null && pivotClientY != null) {
        var rect = stage.getBoundingClientRect();
        var cx = pivotClientX - (rect.left + rect.width / 2);
        var cy = pivotClientY - (rect.top + rect.height / 2);
        var ratio = clamped / scale;
        tx = cx - (cx - tx) * ratio;
        ty = cy - (cy - ty) * ratio;
      }
      scale = clamped;
      applyTransform();
    }
    function gosterFoto(yeniIdx) {
      idx = (yeniIdx + list.length) % list.length;
      zoomImg.src = list[idx];
      sayac.textContent = (idx + 1) + ' / ' + list.length;
      resetView();
    }

    function kapat(fromPop) {
      document.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      if (ov.parentNode) ov.remove();
      if (viewerPushed) {
        viewerPushed = false;
        if (fromPop !== true && window.history && window.history.replaceState && window.history.state && window.history.state.fotoViewer) {
          try {
            window.history.replaceState({ ertukasa: true, root: false, sekme: ui.sekme, modal: !!document.getElementById('mArka') }, '');
          } catch (e) {}
        }
      }
    }
    ov.__kapat = kapat;

    if (window.history && window.history.pushState) {
      try {
        window.history.pushState({ ertukasa: true, root: false, sekme: ui.sekme, modal: !!document.getElementById('mArka'), fotoViewer: true }, '');
        viewerPushed = true;
      } catch (e) {}
    }

    btnPrev.onclick = function (e) { e.stopPropagation(); gosterFoto(idx - 1); };
    btnNext.onclick = function (e) { e.stopPropagation(); gosterFoto(idx + 1); };
    btnIn.onclick = function (e) { e.stopPropagation(); setZoom(scale * 1.3); };
    btnOut.onclick = function (e) { e.stopPropagation(); setZoom(scale / 1.3); };
    btnReset.onclick = function (e) { e.stopPropagation(); resetView(); };
    btnClose.onclick = function (e) { e.stopPropagation(); kapat(false); };
    bar.onclick = function (e) { e.stopPropagation(); };

    stage.addEventListener('wheel', function (e) {
      e.preventDefault();
      var factor = e.deltaY < 0 ? 1.18 : (1 / 1.18);
      setZoom(scale * factor, e.clientX, e.clientY);
    }, { passive: false });

    var dragging = false;
    var startX = 0, startY = 0, origTx = 0, origTy = 0;
    var moved = false;
    zoomImg.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging = true;
      moved = false;
      startX = e.clientX; startY = e.clientY;
      origTx = tx; origTy = ty;
      stage.classList.add('dragging');
    });
    function onMouseMove(e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      if (scale > 1.02) {
        tx = origTx + dx;
        ty = origTy + dy;
        applyTransform();
      }
    }
    function onMouseUp() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('dragging');
    }
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    zoomImg.addEventListener('dblclick', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (scale > 1.05) resetView();
      else setZoom(2.5, e.clientX, e.clientY);
    });
    stage.addEventListener('click', function (e) {
      if (e.target === stage && !moved) kapat(false);
      moved = false;
    });

    // Dokunmatik: 2 parmak zoom (pinch) + 1 parmak kaydırma
    var pinchDist = 0, pinchScale = 1;
    var touchPan = false, tStartX = 0, tStartY = 0, tOrigTx = 0, tOrigTy = 0;
    var lastTap = 0;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 2) {
        touchPan = false;
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        pinchDist = Math.hypot(dx, dy);
        pinchScale = scale;
      } else if (e.touches.length === 1) {
        var now = Date.now();
        if (now - lastTap < 280) {
          if (scale > 1.05) resetView();
          else setZoom(2.5, e.touches[0].clientX, e.touches[0].clientY);
          lastTap = 0;
          return;
        }
        lastTap = now;
        if (scale > 1.02) {
          touchPan = true;
          tStartX = e.touches[0].clientX;
          tStartY = e.touches[0].clientY;
          tOrigTx = tx;
          tOrigTy = ty;
        }
      }
    }, { passive: true });
    stage.addEventListener('touchmove', function (e) {
      if (e.touches.length === 2 && pinchDist > 0) {
        e.preventDefault();
        var dx = e.touches[0].clientX - e.touches[1].clientX;
        var dy = e.touches[0].clientY - e.touches[1].clientY;
        var dist = Math.hypot(dx, dy);
        var mx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        var my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        setZoom(pinchScale * (dist / pinchDist), mx, my);
      } else if (touchPan && e.touches.length === 1) {
        e.preventDefault();
        tx = tOrigTx + (e.touches[0].clientX - tStartX);
        ty = tOrigTy + (e.touches[0].clientY - tStartY);
        applyTransform();
      }
    }, { passive: false });
    stage.addEventListener('touchend', function (e) {
      if (e && e.touches && e.touches.length < 2) pinchDist = 0;
      touchPan = false;
    }, { passive: true });

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(false); }
      else if (e.key === '+' || e.key === '=') { e.preventDefault(); e.stopPropagation(); setZoom(scale * 1.25); }
      else if (e.key === '-') { e.preventDefault(); e.stopPropagation(); setZoom(scale / 1.25); }
      else if (e.key === '0') { e.preventDefault(); e.stopPropagation(); resetView(); }
      else if (e.key === 'ArrowLeft' && list.length > 1) { e.preventDefault(); e.stopPropagation(); gosterFoto(idx - 1); }
      else if (e.key === 'ArrowRight' && list.length > 1) { e.preventDefault(); e.stopPropagation(); gosterFoto(idx + 1); }
    }
    document.addEventListener('keydown', onKey, true);

    gosterFoto(startIdx);
  });

  var sonVeriGuncelleZaman = 0;
  var veriGuncelleSuruyor = false;
  function canliVeriGuncelle(sessiz) {
    if (!activeCompanyId || !window.ErtuCloud || (!cloudUser && !companySession)) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      renderOfflineBanner();
      if (!sessiz) toast('İnternet bağlantısı yok.');
      return;
    }
    if (offlinePendingCount > 0 || offlineModeRestored) {
      flushOfflineQueue(sessiz);
      return;
    }
    if (veriGuncelleSuruyor) return;
    if (sessiz) {
      if (Date.now() - sonVeriGuncelleZaman < 8000) return;
      if (ui.duzId || ui.fotoYukleniyor > 0 || (ui.fotolar && ui.fotolar.length)) return;
      var modalEl = document.getElementById('modalContainer');
      if (modalEl && modalEl.innerHTML.trim()) return;
      var activeEl = document.activeElement;
      if (activeEl && /INPUT|TEXTAREA|SELECT/.test(activeEl.tagName)) return;
    }

    var btn = document.getElementById('guncelleVeriBtn');
    veriGuncelleSuruyor = true;
    sonVeriGuncelleZaman = Date.now();
    if (btn && !sessiz) { btn.disabled = true; btn.textContent = 'Yenileniyor...'; }

    var korunanUi = {
      sekme: ui.sekme, kat: ui.kat, opId: ui.opId, tarih: ui.tarih,
      banka: ui.banka, hedefBanka: ui.hedefBanka, kaynakKasa: ui.kaynakKasa,
      hedefKasa: ui.hedefKasa, aciklama: ui.aciklama, aciklamaNot: ui.aciklamaNot, tutar: ui.tutar,
      fotolar: (ui.fotolar || []).slice(), aktifKasaId: data.aktifKasaId
    };

    window.ErtuCloud.loadCompany(Number(activeCompanyId)).then(function (res) {
      if (!res || !res.company) return;
      if (offlinePendingCount > 0) return;
      if (Array.isArray(res.companies)) cloudCompanies = res.companies;
      applyLoadedCompany(res.company);
      ui.sekme = korunanUi.sekme;
      ui.kat = korunanUi.kat;
      ui.opId = korunanUi.opId;
      ui.tarih = korunanUi.tarih;
      ui.banka = korunanUi.banka;
      ui.hedefBanka = korunanUi.hedefBanka;
      ui.kaynakKasa = korunanUi.kaynakKasa;
      ui.hedefKasa = korunanUi.hedefKasa;
      ui.aciklama = korunanUi.aciklama;
      ui.aciklamaNot = korunanUi.aciklamaNot || '';
      ui.tutar = korunanUi.tutar;
      ui.fotolar = korunanUi.fotolar;
      if (korunanUi.aktifKasaId && erisilebilirKasalar().some(function (x) { return x.id === korunanUi.aktifKasaId; })) {
        data.aktifKasaId = korunanUi.aktifKasaId;
      }
      render();
      if (!sessiz) toast('Tüm kasalar ve kayıtlar güncellendi.');
    }).catch(function (err) {
      if (isNetworkError(err)) renderOfflineBanner();
      if (!sessiz) toast('Güncellenemedi: ' + (err && err.message ? err.message : 'Bağlantı hatası'));
    }).finally(function () {
      veriGuncelleSuruyor = false;
      if (btn) { btn.disabled = false; btn.textContent = 'Güncelle'; }
    });
  }

  var guncelleBtnEl = document.getElementById('guncelleVeriBtn');
  if (guncelleBtnEl) guncelleBtnEl.addEventListener('click', function () { canliVeriGuncelle(false); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      if (offlinePendingCount > 0 && navigator.onLine) flushOfflineQueue(true);
      else canliVeriGuncelle(true);
    }
  });
  window.addEventListener('online', function () {
    renderOfflineBanner();
    setTimeout(function () {
      if (activeCompanyId && (offlinePendingCount > 0 || offlineModeRestored)) {
        flushOfflineQueue(true);
      } else {
        canliVeriGuncelle(true);
      }
    }, 600);
  });
  window.addEventListener('offline', function () {
    renderOfflineBanner();
    toast('İnternet bağlantısı kesildi. Çevrimdışı devam edebilirsiniz.');
  });
  setInterval(function () {
    if (activeCompanyId && typeof navigator !== 'undefined' && navigator.onLine !== false && (offlinePendingCount > 0 || offlineModeRestored) && !offlineSyncing && !offlineNeedsLogin) {
      flushOfflineQueue(true);
    }
  }, 15000);

  document.getElementById('googleCikisBtn').addEventListener('click', function () {
    var cikisMsg = offlinePendingCount > 0
      ? 'İnternete henüz yüklenmemiş ' + offlinePendingCount + ' bekleyen işleminiz var. Çıkış yaparsanız bu cihazdaki bekleyen kayıtlar silinebilir. Yine de çıkış yapmak istiyor musunuz?'
      : 'Oturumunuzu kapatmak istiyor musunuz?';
    showConfirm('Oturumu Kapat', cikisMsg, 'Çıkış Yap', function () {
      var prevCompanyId = activeCompanyId;
      window.ErtuCloud.signOut().then(function () {
        try { sessionStorage.removeItem('ertukasa_boot_mode'); } catch (e) {}
        clearUiViewState(prevCompanyId);
        saveOfflineMeta(null);
        ErtuOffline.clearCompany(prevCompanyId);
        offlinePendingCount = 0;
        offlineModeRestored = false;
        offlineNeedsLogin = false;
        offlineLastErr = '';
        renderOfflineBanner();
        companySession = null;
        cloudUser = null;
        isProgramOwner = false;
        companyLicense = null;
        activeCompanyId = null;
        activeCompanyCode = '';
        cloudCompanies = [];
        showAuthScreen('Firmalar kendi şifreleriyle veya Google hesabıyla güvenle giriş yapabilir.', true, '');
      }).catch(function (err) {
        toast(err && err.message ? err.message : 'Çıkış yapılamadı.');
      });
    });
  });

  function hideBootSplash() {
    var bs = document.getElementById('bootSplash');
    if (bs) bs.style.display = 'none';
  }

  function showBootSplash(msg) {
    var bs = document.getElementById('bootSplash');
    var bt = document.getElementById('bootSplashText');
    if (bt && msg) bt.textContent = msg;
    if (bs) bs.style.display = 'flex';
    document.getElementById('appRoot').style.display = 'none';
    document.getElementById('authScreen').style.display = 'none';
  }

  var LAST_COMPANY_LOGIN_KEY = 'ertukasa_last_company_login';
  function restoreRememberedCompanyLogin() {
    var codeEl = document.getElementById('clCode');
    var userEl = document.getElementById('clUser');
    var passEl = document.getElementById('clPass');
    var remEl = document.getElementById('clRemember');
    if (passEl) passEl.value = '';
    try {
      var raw = localStorage.getItem(LAST_COMPANY_LOGIN_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (codeEl && !codeEl.value && parsed.companyCode) codeEl.value = String(parsed.companyCode);
        if (userEl && !userEl.value && parsed.username) userEl.value = String(parsed.username);
        if (remEl) remEl.checked = true;
      }
    } catch (e) {}
  }
  function saveRememberedCompanyLogin(companyCode, username, remember) {
    try {
      if (remember && (companyCode || username)) {
        localStorage.setItem(LAST_COMPANY_LOGIN_KEY, JSON.stringify({
          companyCode: String(companyCode || ''),
          username: String(username || '')
        }));
      } else {
        localStorage.removeItem(LAST_COMPANY_LOGIN_KEY);
      }
    } catch (e) {}
  }

  function showAuthScreen(subtitle, showForms, errText) {
    hideBootSplash();
    document.getElementById('appRoot').style.display = 'none';
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('authSubtitle').textContent = subtitle || '';
    document.getElementById('authFormsWrap').style.display = showForms ? 'block' : 'none';
    var gBtn = document.getElementById('googleSignInBtn');
    if (gBtn) gBtn.disabled = false;
    var clBtn = document.getElementById('clSubmitBtn');
    if (clBtn) { clBtn.disabled = false; clBtn.textContent = 'Giriş Yap'; }
    var crBtn = document.getElementById('crSubmitBtn');
    if (crBtn) { crBtn.disabled = false; crBtn.textContent = 'Firma Hesabı Oluştur'; }
    document.getElementById('authErr').textContent = errText || '';
    restoreRememberedCompanyLogin();
  }

  function showAppScreen() {
    hideBootSplash();
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('appRoot').style.display = 'flex';
  }

  var tabGiris = document.getElementById('tabFirmaGirisBtn');
  var tabKayit = document.getElementById('tabYeniFirmaBtn');
  var formGiris = document.getElementById('companyLoginForm');
  var formKayit = document.getElementById('companyRegisterForm');

  var forgotBtn = document.getElementById('forgotPassToggleBtn');
  var forgotBox = document.getElementById('forgotPassInfo');
  if (forgotBtn && forgotBox) {
    forgotBtn.addEventListener('click', function () {
      forgotBox.style.display = forgotBox.style.display === 'none' ? 'block' : 'none';
    });
  }

  var destekDonEl = document.getElementById('destekDonBtn');
  if (destekDonEl) {
    destekDonEl.addEventListener('click', function () {
      if (cloudCompanies.length) switchCompany(cloudCompanies[0].id);
    });
  }

  tabGiris.addEventListener('click', function () {
    tabGiris.classList.add('aktif');
    tabKayit.classList.remove('aktif');
    formGiris.style.display = 'flex';
    formKayit.style.display = 'none';
    document.getElementById('authErr').textContent = '';
  });

  tabKayit.addEventListener('click', function () {
    tabKayit.classList.add('aktif');
    tabGiris.classList.remove('aktif');
    formKayit.style.display = 'flex';
    formGiris.style.display = 'none';
    document.getElementById('authErr').textContent = '';
  });

  formGiris.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var btn = document.getElementById('clSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Giriş yapılıyor...';
    document.getElementById('authErr').textContent = '';
    var girisKod = document.getElementById('clCode').value.trim();
    var girisKul = document.getElementById('clUser').value.trim();
    var remEl = document.getElementById('clRemember');
    var hatirla = remEl ? remEl.checked : true;
    window.ErtuCloud.companyLogin({
      companyCode: girisKod,
      username: girisKul,
      password: document.getElementById('clPass').value
    }).then(function (res) {
      sessionBootSeq++;
      cloudUser = null;
      companySession = res.session;
      cloudCompanies = res.companies || [];
      saveRememberedCompanyLogin(girisKod, girisKul, hatirla);
      try {
        sessionStorage.setItem('ertukasa_boot_mode', 'company');
        if (res.company && res.company.companyId) {
          sessionStorage.removeItem(uiStateStorageKey(res.company.companyId));
        }
      } catch (e) {}
      offlineNeedsLogin = false;
      offlineModeRestored = false;
      offlinePendingCount = 0;
      applyLoadedCompany(res.company, { skipCache: true });
      showAppScreen();
      render();
      applyPendingAndSyncAfterLoad(res.company);
      toast('Hoş geldiniz, ' + (res.session && res.session.staffName ? res.session.staffName : ''));
    }).catch(function (err) {
      btn.disabled = false;
      btn.textContent = 'Giriş Yap';
      document.getElementById('authErr').textContent = err && err.message ? err.message : 'Giriş yapılamadı.';
    });
  });

  formKayit.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var btn = document.getElementById('crSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Firma oluşturuluyor...';
    document.getElementById('authErr').textContent = '';
    window.ErtuCloud.registerCompany({
      name: document.getElementById('crName').value.trim(),
      companyCode: document.getElementById('crCode').value.trim(),
      adminName: document.getElementById('crAdmin').value.trim() || 'Yönetici',
      adminPassword: document.getElementById('crPass').value,
      mainRegisterName: document.getElementById('crMainReg').value.trim() || 'Ana Kasa'
    }).then(function (res) {
      sessionBootSeq++;
      cloudUser = null;
      companySession = res.session;
      cloudCompanies = res.companies || [];
      saveRememberedCompanyLogin(
        (res.company && res.company.firmaKod) || document.getElementById('crCode').value.trim(),
        document.getElementById('crAdmin').value.trim() || 'Yönetici',
        true
      );
      try {
        sessionStorage.setItem('ertukasa_boot_mode', 'company');
        if (res.company && res.company.companyId) {
          sessionStorage.removeItem(uiStateStorageKey(res.company.companyId));
        }
      } catch (e) {}
      applyLoadedCompany(res.company);
      showAppScreen();
      render();
      toast('Firma oluşturuldu! Giriş Kodunuz: ' + activeCompanyCode);
    }).catch(function (err) {
      btn.disabled = false;
      btn.textContent = 'Firma Hesabı Oluştur';
      document.getElementById('authErr').textContent = err && err.message ? err.message : 'Firma oluşturulamadı.';
    });
  });

  function trAuthError(err) {
    var code = err && err.code ? String(err.code) : '';
    var msg = err && err.message ? String(err.message) : '';
    if (code === 'auth/popup-blocked' || msg.indexOf('popup-blocked') !== -1) {
      return 'Tarayıcı açılır pencereyi (popup) engelledi. Adres çubuğundan pop-up izni verin veya hemen aşağıdaki Firma Girişi ile giriş yapın.';
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Google giriş penceresi kapatıldı. Tekrar deneyebilir veya aşağıdan Firma Girişi yapabilirsiniz.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Bu alan adı Google girişi için yetkili görünmüyor. Aşağıdan Firma Girişi ile giriş yapabilirsiniz.';
    }
    if (code === 'auth/network-request-failed') {
      return 'İnternet bağlantısı hatası. Lütfen tekrar deneyin.';
    }
    return msg || 'Google girişi iptal edildi veya başarısız oldu.';
  }

  document.getElementById('googleSignInBtn').addEventListener('click', function () {
    var btn = document.getElementById('googleSignInBtn');
    btn.disabled = true;
    document.getElementById('authErr').textContent = '';
    var safetyTimer = setTimeout(function () {
      if (document.getElementById('authScreen').style.display !== 'none') {
        btn.disabled = false;
      }
    }, 20000);
    window.ErtuCloud.signIn().then(function (user) {
      clearTimeout(safetyTimer);
      if (user && !cloudUser) {
        bootstrapSession(user);
      }
    }).catch(function (err) {
      clearTimeout(safetyTimer);
      btn.disabled = false;
      document.getElementById('authErr').textContent = trAuthError(err);
    });
  });

  var sessionBootSeq = 0;
  var initialCompanyRestorePromise = null;

  function bootstrapSession(user) {
    var seq = ++sessionBootSeq;
    cloudUser = user;
    if (!user) {
      if (companySession) return;
      if (document.getElementById('appRoot').style.display !== 'flex') {
        showBootSplash('Oturum kontrol ediliyor...');
      }
      var restoreP = initialCompanyRestorePromise || window.ErtuCloud.restoreCompanySession().catch(function (err) {
        return { __restoreError: err };
      });
      initialCompanyRestorePromise = null;
      restoreP.then(function (res) {
        if (seq !== sessionBootSeq || cloudUser) return;
        if (res && res.__restoreError) {
          if (isNetworkError(res.__restoreError)) {
            tryRestoreOfflineSnapshot('company', null, seq).then(function (restored) {
              if (!restored && seq === sessionBootSeq && !cloudUser) {
                activeCompanyId = null;
                activeCompanyCode = '';
                cloudCompanies = [];
                showAuthScreen('İnternet bağlantısı yok. İlk giriş için bağlantı gereklidir.', true, '');
              }
            });
            return;
          }
          activeCompanyId = null;
          activeCompanyCode = '';
          cloudCompanies = [];
          showAuthScreen('Firmalar kendi şifreleriyle veya Google hesabıyla güvenle giriş yapabilir.', true, '');
          return;
        }
        if (res) {
          companySession = res.session;
          cloudCompanies = res.companies || [];
          offlineModeRestored = false;
          offlineNeedsLogin = false;
          try { sessionStorage.setItem('ertukasa_boot_mode', 'company'); } catch (e) {}
          applyLoadedCompany(res.company, { skipCache: true });
          showAppScreen();
          render();
          applyPendingAndSyncAfterLoad(res.company);
          return;
        }
        try { sessionStorage.removeItem('ertukasa_boot_mode'); } catch (e) {}
        activeCompanyId = null;
        activeCompanyCode = '';
        cloudCompanies = [];
        showAuthScreen('Firmalar kendi şifreleriyle veya Google hesabıyla güvenle giriş yapabilir.', true, '');
      }).catch(function (err) {
        if (seq !== sessionBootSeq || cloudUser) return;
        if (isNetworkError(err)) {
          tryRestoreOfflineSnapshot('company', null, seq).then(function (restored) {
            if (!restored && seq === sessionBootSeq && !cloudUser) {
              activeCompanyId = null;
              activeCompanyCode = '';
              cloudCompanies = [];
              showAuthScreen('İnternet bağlantısı yok. İlk giriş için bağlantı gereklidir.', true, '');
            }
          });
          return;
        }
        activeCompanyId = null;
        activeCompanyCode = '';
        cloudCompanies = [];
        showAuthScreen('Firmalar kendi şifreleriyle veya Google hesabıyla güvenle giriş yapabilir.', true, '');
      });
      return;
    }

    companySession = null;
    isProgramOwner = false;
    try { sessionStorage.setItem('ertukasa_boot_mode', 'google'); } catch (e) {}
    if (document.getElementById('appRoot').style.display !== 'flex') {
      showBootSplash('Verileriniz yükleniyor...');
    }

    var lastId = null;
    try { lastId = Number(localStorage.getItem('ertukasa_last_company_' + user.uid)) || null; } catch (e) {}

    Promise.all([
      window.ErtuCloud.listCompanies(),
      lastId ? window.ErtuCloud.loadCompany(lastId).catch(function () { return null; }) : Promise.resolve(null)
    ]).then(function (results) {
      if (seq !== sessionBootSeq) return;
      var listRes = results[0];
      var preloadedRes = results[1];
      isProgramOwner = Boolean(listRes.isProgramOwner);
      cloudCompanies = listRes.companies || [];
      if (!cloudCompanies.length) {
        var legacyRaw = null;
        try { legacyRaw = localStorage.getItem(STORAGE_KEY); } catch (e) {}
        var seedPayload = null;
        if (legacyRaw) {
          try {
            var parsed = normalizeData(JSON.parse(legacyRaw));
            seedPayload = {
              name: parsed.firmaAd || 'Yaşar Manifatura',
              seedState: parsed
            };
          } catch (e) { seedPayload = null; }
        }
        var createInput = seedPayload || {
          name: 'Yaşar Manifatura',
          boxCount: 0,
          adminName: 'Yönetici (Tüm Alanlar)',
          adminPin: '1234',
          mainRegisterName: 'Ana Kasa',
          fieldRegisterName: 'Kasa 19 (Ahmet)',
          fieldStaffName: 'Ahmet (Saha)',
          fieldStaffPin: '0000'
        };
        return window.ErtuCloud.createCompany(createInput).then(function (createdRes) {
          if (seq !== sessionBootSeq) return;
          cloudCompanies = createdRes.companies || [];
          applyLoadedCompany(createdRes.company);
          showAppScreen();
          render();
          if (seedPayload) toast('Mevcut verileriniz "' + data.firmaAd + '" firmasına aktarıldı.');
        });
      }

      var chosen = cloudCompanies.find(function (c) { return Number(c.id) === lastId; }) || cloudCompanies[0];
      if (preloadedRes && preloadedRes.company && Number(preloadedRes.company.companyId) === Number(chosen.id)) {
        offlineModeRestored = false;
        offlineNeedsLogin = false;
        applyLoadedCompany(preloadedRes.company, { skipCache: true });
        showAppScreen();
        render();
        applyPendingAndSyncAfterLoad(preloadedRes.company);
        return;
      }
      return window.ErtuCloud.loadCompany(chosen.id).then(function (compRes) {
        if (seq !== sessionBootSeq) return;
        offlineModeRestored = false;
        offlineNeedsLogin = false;
        applyLoadedCompany(compRes.company, { skipCache: true });
        showAppScreen();
        render();
        applyPendingAndSyncAfterLoad(compRes.company);
      });
    }).catch(function (err) {
      if (seq !== sessionBootSeq) return;
      if (isNetworkError(err)) {
        tryRestoreOfflineSnapshot('google', lastId, seq).then(function (restored) {
          if (!restored && seq === sessionBootSeq) {
            showAuthScreen('İnternet bağlantısı yok. Bağlantı geldiğinde tekrar deneyebilirsiniz.', true, '');
          }
        });
        return;
      }
      showAuthScreen('Veriler yüklenirken bir sorun oluştu. Tekrar deneyebilirsiniz.', true, err && err.message ? err.message : 'Bağlantı hatası');
    });
  }

  function startCloudBridge() {
    if (!window.ErtuCloud) return;
    if (window.ErtuCloud.trackSiteVisit) window.ErtuCloud.trackSiteVisit();
    initialCompanyRestorePromise = window.ErtuCloud.restoreCompanySession().then(function (res) {
      if (res && !cloudUser && !companySession) {
        companySession = res.session;
        cloudCompanies = res.companies || [];
        offlineModeRestored = false;
        offlineNeedsLogin = false;
        try { sessionStorage.setItem('ertukasa_boot_mode', 'company'); } catch (e) {}
        applyLoadedCompany(res.company, { skipCache: true });
        showAppScreen();
        render();
        applyPendingAndSyncAfterLoad(res.company);
      }
      return res;
    }).catch(function (err) {
      return { __restoreError: err };
    });
    window.ErtuCloud.onAuthChange(bootstrapSession);
  }

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  function fitFooterText() {
    var footer = document.getElementById('footerText');
    var inner = document.getElementById('footerInner');
    if (!footer || !inner) return;
    var avail = footer.clientWidth - 20;
    if (avail <= 0) return;
    var testSize = 12;
    inner.style.fontSize = testSize + 'px';
    var w = inner.getBoundingClientRect().width;
    if (!w) return;
    var target = (avail / w) * testSize * 0.96;
    target = Math.max(9.5, Math.min(12.5, target));
    inner.style.fontSize = target.toFixed(2) + 'px';
  }
  var sonFooterGenislik = window.innerWidth;
  fitFooterText();
  window.addEventListener('resize', function () {
    if (window.innerWidth === sonFooterGenislik) return;
    sonFooterGenislik = window.innerWidth;
    fitFooterText();
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(function () {
      sonFooterGenislik = window.innerWidth;
      fitFooterText();
    }, 120);
  });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(fitFooterText).catch(function () {});
  }

  if (window.ErtuCloud) {
    startCloudBridge();
  } else {
    window.__ertuCloudReady = startCloudBridge;
  }
})();
