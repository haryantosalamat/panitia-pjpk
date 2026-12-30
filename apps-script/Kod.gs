/**
 * Simpanan kelas PJPK dalam Google Sheet ini: nama murid, kehadiran dan TP.
 * @OnlyCurrentDoc
 *
 * Salin skrip ini daripada tab Kelas dalam app, kerana app mengisi KOD untuk anda.
 * Sesiapa yang tahu alamat dan KOD boleh membaca dan mengubah data. Jangan letak KOD di tempat awam.
 *
 * Tab "data" ialah simpanan sebenar. Tab kelas (contohnya "5 STEM C") ialah paparan untuk dibaca dan
 * dibina semula setiap kali app menghantar perubahan bagi kelas itu.
 */
const KOD = 'TUKAR_KOD_INI';
const NAMA_HELAIAN = 'data';
const TAJUK = ['kunci', 'versi', 'masa', 'dipadam', 'rekod'];
const KUNCI_SAH = /^(murid|sesi)\/([1-5] [A-Za-z ]{2,20})\/[\w-]{1,40}$/;

function doGet() {
  return ContentService.createTextOutput('Simpanan kelas PJPK aktif.');
}

// Terima { kod, sejak, ubah }: simpan perubahan, kemudian pulangkan semua rekod yang berubah selepas versi "sejak".
function doPost(e) {
  let hasil;
  try {
    const minta = JSON.parse(e.postData.contents);
    if (KOD.length < 12 || minta.kod !== KOD) hasil = { ok: false, ralat: 'kod' };
    else hasil = segerak(minta);
  } catch (err) {
    hasil = { ok: false, ralat: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

function segerak(minta) {
  // Dua peranti yang menghantar serentak diproses satu demi satu.
  const kunci = LockService.getScriptLock();
  kunci.waitLock(25000);
  try {
    const buku = SpreadsheetApp.getActiveSpreadsheet();
    const h = bukaHelaian(buku);
    const n = h.getLastRow() - 1;
    const baris = n > 0 ? h.getRange(2, 1, n, TAJUK.length).getValues() : [];
    let versi = baris.reduce((m, b) => Math.max(m, Number(b[1]) || 0), 0);
    const baharu = versi + 1, masa = new Date().toISOString(), kelas = {};
    const cari = new Map(baris.map((b, i) => [b[0], i]));
    (Array.isArray(minta.ubah) ? minta.ubah : []).forEach(op => {
      const sah = KUNCI_SAH.exec(op.k);
      if (!sah) return;
      const i = cari.get(op.k);
      const ada = i !== undefined && !baris[i][3];
      if (!ada && !op.baru) return; // sudah dibuang oleh peranti lain
      const lama = i !== undefined ? JSON.parse(baris[i][4]) : {};
      const teks = JSON.stringify(op.d ? lama : terapkan(ada ? lama : {}, op, ada));
      if (teks.length > 45000) throw new Error('Rekod terlalu besar: ' + op.k);
      const b = [op.k, baharu, masa, op.d ? 'ya' : '', teks];
      if (i === undefined) { cari.set(op.k, baris.length); baris.push(b); } else baris[i] = b;
      kelas[sah[2]] = 1;
    });
    let amaran = '';
    // Versi naik hanya jika ada baris ditulis, supaya tiada peranti terlepas perubahan.
    if (Object.keys(kelas).length) {
      versi = baharu;
      muatkan(h, baris.length + 1, TAJUK.length);
      h.getRange(2, 1, baris.length, TAJUK.length).setValues(baris);
      SpreadsheetApp.flush();
      // Data sudah selamat di atas. Paparan yang gagal tidak membatalkan simpanan.
      try { Object.keys(kelas).forEach(k => paparKelas(buku, k, baris)); } catch (err) { amaran = String((err && err.message) || err); }
    }
    const sejak = Number(minta.sejak) || 0;
    return { ok: true, versi: versi, url: buku.getUrl(), amaran: amaran, rekod: baris.filter(b => Number(b[1]) > sejak)
      .map(b => b[3] ? { k: b[0], d: 1 } : { k: b[0], r: JSON.parse(b[4]) }) };
  } finally {
    kunci.releaseLock();
  }
}

// p = medan baharu, h = medan dibuang. Sama seperti terapkan() dalam sheet.js.
// Jika dua peranti merekod sesi yang sama berasingan, "Tidak hadir" yang ditanda tidak ditimpa oleh hadir automatik.
function terapkan(rekod, op, sudahAda) {
  const r = Object.assign({}, rekod);
  Object.keys(op.p || {}).forEach(m => {
    if (op.baru && sudahAda && m.slice(0, 2) === 'h:' && r[m] === 'T') return;
    r[m] = op.p[m];
  });
  (op.h || []).forEach(m => delete r[m]);
  return r;
}

// Teks yang bermula dengan simbol formula disimpan sebagai teks biasa.
function selamat(t) {
  t = String(t === undefined || t === null ? '' : t);
  return /^[=+\-@']/.test(t) ? "'" + t : t;
}

function paparKelas(buku, kelas, baris) {
  const murid = [], sesi = [];
  baris.forEach(b => {
    if (b[3]) return;
    const x = b[0].split('/');
    if (x[1] !== kelas) return;
    const r = JSON.parse(b[4]);
    if (x[0] === 'murid') murid.push({ id: x[2], r: r }); else sesi.push({ t: x[2], r: r });
  });
  sesi.sort((a, b) => a.t < b.t ? -1 : 1);
  const adaRekod = m => sesi.some(s => s.r['h:' + m.id] || s.r['tp:' + m.id]);
  const M = murid.filter(m => !m.r.x || adaRekod(m))
    .sort((a, b) => (a.r.x || 0) - (b.r.x || 0) || (a.r.u || 0) - (b.r.u || 0));
  const V = [
    ['', 'Paparan sahaja. Ubah melalui app PJPK.', '', '', 'Tarikh / topik'],
    ['Bil', 'Nama', 'Hari hadir', 'Hari direkod', 'TP terkini'],
  ];
  sesi.forEach(s => { V[0].push(selamat(s.t), selamat(s.r.topik)); V[1].push('Kehadiran', 'TP'); });
  M.forEach((m, i) => {
    let hadir = 0, jumlah = 0, tp = '';
    const b = [];
    sesi.forEach(s => {
      const a = s.r['h:' + m.id], p = s.r['tp:' + m.id];
      if (a) jumlah++;
      if (a === 'H') hadir++;
      if (p) tp = Number(p);
      b.push(a === 'H' ? 'Hadir' : a === 'T' ? 'Tidak' : '', p ? Number(p) : '');
    });
    V.push([i + 1, selamat(m.r.n + (m.r.x ? ' (dikeluarkan)' : '')), hadir, jumlah, tp].concat(b));
  });
  let h = buku.getSheetByName(kelas);
  if (!h) { h = buku.insertSheet(kelas); h.setFrozenRows(2); h.setFrozenColumns(2); h.setColumnWidth(1, 40); h.setColumnWidth(2, 300); }
  h.clearContents();
  muatkan(h, V.length, V[0].length);
  h.getRange(1, 1, V.length, V[0].length).setValues(V);
}

function muatkan(h, baris, lajur) {
  const b = baris - h.getMaxRows(), l = lajur - h.getMaxColumns();
  if (b > 0) h.insertRowsAfter(h.getMaxRows(), b + 200);
  if (l > 0) h.insertColumnsAfter(h.getMaxColumns(), l + 20);
}

function bukaHelaian(buku) {
  let h = buku.getSheetByName(NAMA_HELAIAN);
  if (!h) {
    h = buku.insertSheet(NAMA_HELAIAN);
    h.getRange(1, 1, 1, TAJUK.length).setValues([TAJUK]);
    h.setFrozenRows(1);
  }
  return h;
}
