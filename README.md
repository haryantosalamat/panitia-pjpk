# Panitia PJPK SMK Arshad

App web untuk telefon: RPH mingguan T1 hingga T5, takwim, carian RPH, RPT dan templat panitia 2027.

- `data/` ialah kandungan yang dipaparkan. `fail/` ialah fail Word dan Excel.
- Repo ini awam. Jangan masukkan nama atau maklumat murid. Tab Kelas (kehadiran dan TP) menyimpan nama dan rekod dalam telefon pengguna dan, jika disambung, dalam Google Sheet pengguna sendiri.
- `sheet.js` dan `apps-script/Kod.gs` ialah sambungan Google Sheet. **Jangan commit alamat Web app, KOD atau kod sambungan (PJPK-…).** Jalankan ujian: `node tests/sheet.test.js` (perlukan Playwright).
- Selepas menukar fail `.js`, `app.css` atau `data/`, naikkan nombor `V` dalam `sw.js`.
- Pasang di iPhone: buka dalam Safari, Share, Add to Home Screen.
