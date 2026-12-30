'use strict';
// Simpanan Google Sheet peribadi (apps-script/Kod.gs). Telefon menyimpan salinan penuh, jadi app berfungsi tanpa internet,
// dan hanya perubahan dihantar. Alamat dan kod disimpan dalam telefon sahaja, bukan dalam repo ini, kerana repo ini awam.
// pjpk-sheet: {u,k,versi,asas,url,masa,ops?} (asas = data terakhir yang disahkan Sheet, ops = perubahan yang sedang dihantar)
const SH={sibuk:false,ulang:false,ralat:'',tunda:false,tm:null};
const sheet=()=>{const s=baca('sheet');return s.u?s:null};

// ---------- Data app <-> rekod rata ----------
const keRekod=()=>{
  const r={};
  for(const[k,L]of Object.entries(baca('murid')))L.forEach((m,u)=>{r[`murid/${k}/${m.id}`]={n:m.n,u,...(m.x?{x:1}:{})}});
  for(const[k,S]of Object.entries(baca('rekod')))for(const[t,s]of Object.entries(S)){
    const o={topik:s.topik||'',...(s.k?{k:1}:{})};
    for(const[i,v]of Object.entries(s.h||{}))o['h:'+i]=v;
    for(const[i,v]of Object.entries(s.tp||{}))o['tp:'+i]=v;
    r[`sesi/${k}/${t}`]=o}
  return r;
};
const simpanRekod=r=>{
  const M={},R={};
  for(const[kunci,o]of Object.entries(r)){
    const[j,k,id]=kunci.split('/');
    if(j==='murid')(M[k]??=[]).push({id,n:String(o.n),u:o.u||0,...(o.x?{x:1}:{})});
    else{const s={...(o.k?{k:1}:{}),topik:String(o.topik||''),h:{},tp:{}};
      for(const[m,v]of Object.entries(o)){if(m.startsWith('h:'))s.h[m.slice(2)]=v;else if(m.startsWith('tp:'))s.tp[m.slice(3)]=v}
      (R[k]??={})[id]=s}
  }
  for(const k in M)M[k]=M[k].sort((a,b)=>(a.x||0)-(b.x||0)||a.u-b.u).map(({u,...m})=>m);
  return tulis('murid',M,1)&&tulis('rekod',R,1);
};

// ---------- Perubahan ----------
const beza=(lama,baru)=>{
  const ops=[];
  for(const[k,b]of Object.entries(baru)){
    const a=lama[k];if(!a){ops.push({k,baru:1,p:b});continue}
    const p={},h=Object.keys(a).filter(m=>!(m in b));
    for(const m in b)if(a[m]!==b[m])p[m]=b[m];
    if(h.length||Object.keys(p).length)ops.push({k,p,h});
  }
  // Murid tidak pernah dipadam (ditanda x). Sesi hilang bermaksud dibuang oleh guru, kecuali jika storan telefon sendiri kosong.
  if(ingat('rekod')!==null)for(const k in lama)if(k.startsWith('sesi/')&&!baru[k])ops.push({k,d:1});
  return ops;
};
// Sama seperti terapkan() dalam Kod.gs
const terap=(rekod,ops)=>{
  const H={...rekod};
  for(const op of ops){
    if(op.d){delete H[op.k];continue}
    const ada=H[op.k];if(!ada&&!op.baru)continue;
    const r={...ada};for(const m in op.p){if(op.baru&&ada&&m.startsWith('h:')&&r[m]==='T')continue;r[m]=op.p[m]}
    (op.h||[]).forEach(m=>delete r[m]);H[op.k]=r;
  }
  return H;
};
const terapSheet=(asas,L)=>{const H={...asas};for(const x of L){if(x.d)delete H[x.k];else H[x.k]=x.r}return H};

// ---------- Hubungan ----------
const panggil=async(u,badan)=>{
  const c=new AbortController(),t=setTimeout(()=>c.abort(),60000);
  try{ // Tiada header khas: Apps Script tidak menyokong semakan CORS "preflight"
    const j=await(await fetch(u,{method:'POST',body:JSON.stringify(badan),signal:c.signal})).json();
    if(!j.ok)throw Object.assign(Error(j.ralat),{pelayan:true});return j;
  }finally{clearTimeout(t)}
};
// Satu penyegerakan pada satu masa, termasuk apabila app dibuka dalam dua tab
const berkunci=f=>navigator.locks?navigator.locks.request('pjpk-sheet',f):f();

const segerak=async()=>{
  if(!sheet())return;if(SH.sibuk){SH.ulang=true;return}
  SH.sibuk=true;paparStatus();let lagi=false;
  try{await berkunci(async()=>{
    const s=sheet();if(!s)return;
    // Perubahan yang sedang dihantar diingati: jika jawapan hilang, permintaan yang sama diulang dahulu sebelum perubahan seterusnya.
    if(!s.ops){s.ops=beza(s.asas,keRekod());if(s.ops.length&&!tulis('sheet',s,1))throw Object.assign(Error('storan telefon penuh'),{pelayan:true})}
    const j=await panggil(s.u,{kod:s.k,sejak:s.versi,ubah:s.ops}),kini=sheet();
    if(!kini||kini.u!==s.u||kini.k!==s.k)return; // sambungan dihentikan semasa menunggu
    // Tab data dalam Sheet dipadam atau diganti: hantar semula semuanya daripada telefon ini.
    if(j.versi<s.versi){tulis('sheet',{...s,asas:{},versi:0,ops:undefined},1);lagi=true;return}
    const dihantar=terap(s.asas,s.ops),tempatan=keRekod(),asas=terapSheet(s.asas,j.rekod),gabung=terap(asas,beza(dihantar,tempatan));
    const berubah=beza(tempatan,gabung).length>0;
    if(berubah&&!simpanRekod(gabung))throw Object.assign(Error('storan telefon penuh'),{pelayan:true});
    tulis('sheet',{u:s.u,k:s.k,versi:j.versi,asas,url:alamatSheet(j.url),masa:Date.now()},1);
    lagi=beza(asas,keRekod()).length>0;SH.ralat=j.amaran?'paparan':'';
    if(berubah)segarkan();
  })}catch(e){lagi=false;SH.ralat=!e.pelayan?'talian':e.message}
  finally{SH.sibuk=false;paparStatus();if((lagi||SH.ulang)&&(!SH.ralat||SH.ralat==='paparan')){SH.ulang=false;SH.tm=setTimeout(segerak,300)}SH.ulang=false}
};
// Dipanggil oleh tulis() dalam kelas.js selepas guru mengubah data
const dataDisimpan=()=>{if(!sheet())return;clearTimeout(SH.tm);SH.tm=setTimeout(segerak,1200);paparStatus()};
// Jangan lukis semula skrin ketika guru sedang menaip atau memilih.
const segarkan=()=>{
  if(laman()!=='kelas'||K.sunting||K.panel)return;
  if(document.activeElement?.matches('#isi input,#isi select,#isi textarea')){SH.tunda=true;return}
  SH.tunda=false;papar();
};
document.addEventListener('focusout',()=>{if(SH.tunda)setTimeout(segarkan,400)});

// Kali pertama menyambung: rekod dalam telefon dikekalkan dan ditambah kepada Sheet.
const sambung=async(u,k)=>{
  await berkunci(async()=>{
    const j=await panggil(u,{kod:k,sejak:0,ubah:[]}),asas=terapSheet({},j.rekod),lama=baca('murid'),R=baca('rekod');
    if(!tulis('sebelum-sheet',{app:'pjpk-kelas',murid:lama,rekod:R},1))throw Object.assign(Error('storan telefon penuh'),{pelayan:true});
    // Murid yang sama mungkin mempunyai id lain pada peranti lain: padankan ikut nama.
    const id={};for(const[x,r]of Object.entries(asas)){const[a,kls,i]=x.split('/');if(a==='murid')id[kls+'/'+r.n.toUpperCase()]=i}
    for(const[kls,L]of Object.entries(lama)){
      const peta={};L.forEach(m=>{const b=id[kls+'/'+m.n.toUpperCase()];if(b)peta[m.id]=b});
      const tukar=o=>Object.fromEntries(Object.entries(o||{}).map(([i,v])=>[peta[i]||i,v]));
      L.forEach(m=>{m.id=peta[m.id]||m.id});for(const s of Object.values(R[kls]||{})){s.h=tukar(s.h);s.tp=tukar(s.tp)}
    }
    if(!tulis('murid',lama,1)||!tulis('rekod',R,1))throw Object.assign(Error('storan telefon penuh'),{pelayan:true});
    const G=keRekod();
    for(const[x,r]of Object.entries(asas)){const t=G[x],g={...t,...r};
      if(t)for(const m in t)if((m.startsWith('h:')&&t[m]==='T')||(m==='topik'&&!r.topik))g[m]=t[m];
      G[x]=g}
    if(!simpanRekod(G)||!tulis('sheet',{u,k,versi:j.versi,asas,url:alamatSheet(j.url)},1))throw Object.assign(Error('storan telefon penuh'),{pelayan:true});
  });
  SH.ralat='';await segerak();
};

// ---------- Kod sambungan ----------
const rawak=n=>[...crypto.getRandomValues(new Uint32Array(n))].map(x=>'abcdefghjkmnpqrstuvwxyz23456789'[x%31]).join('');
const alamatSah=u=>/^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(u)||(location.hostname==='localhost'&&/^http:\/\/localhost:\d+\/exec$/.test(u));
const alamatSheet=u=>/^https:\/\/docs\.google\.com\/spreadsheets\//.test(u||'')?u:'';
const kodSambungan=s=>'PJPK-'+btoa(JSON.stringify([s.u,s.k])).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const bacaKod=t=>{try{const[u,k]=JSON.parse(atob(String(t).match(/PJPK-([\w-]+)/)[1].replace(/-/g,'+').replace(/_/g,'/')));return alamatSah(u)&&typeof k==='string'?{u,k}:null}catch{return null}};

// ---------- Paparan ----------
const belum=s=>(s.ops?.length||0)+beza(s.ops?terap(s.asas,s.ops):s.asas,keRekod()).length;
const teksStatus=()=>{
  const s=sheet();if(!s)return'Data dalam peranti ini sahaja. Sambung ke Google Sheet';
  const n=belum(s),j=s.masa?new Date(s.masa):null;
  return SH.ralat==='kod'?'Google Sheet menolak kod. Tekan untuk semak'
    :SH.ralat==='talian'?(n?'Belum dihantar. Disimpan di sini dan dihantar bila ada internet':'Tiada sambungan. Akan dicuba semula')
    :SH.ralat==='paparan'?'Data selamat, tetapi tab kelas dalam Sheet gagal dikemas kini'
    :SH.ralat?'Belum dihantar: '+SH.ralat
    :n?'Menghantar ke Google Sheet…'
    :`✓ Disimpan di Google Sheet${j?`, ${String(j.getHours()).padStart(2,'0')}:${String(j.getMinutes()).padStart(2,'0')}`:''}`;
};
const paparStatus=()=>{const b=$('#sh-status');if(b)b.textContent=teksStatus()};
const panelSheet=()=>{
  const s=sheet();
  if(s)return`<h3 class="sub">Tersambung ke Google Sheet</h3><p>Kehadiran, TP dan nama murid dihantar secara automatik. Setiap kelas ada tab sendiri dalam Sheet.</p>
  ${s.url?`<a class="btn dua" href="${esc(s.url)}" target="_blank" rel="noopener">Buka Google Sheet</a>`:''}
  <h3 class="sub">Sambung peranti lain</h3><p>Salin kod ini, kemudian tampal dalam app di peranti lain: Kelas, Sambung ke Google Sheet.</p>
  <textarea id="sh-kod" rows="3" readonly>${esc(kodSambungan(s))}</textarea><button class="btn" id="sh-salin-kod">Salin kod sambungan</button>
  <p class="kecil">Sesiapa yang ada kod ini boleh membaca dan mengubah data murid. Hantar kepada diri sendiri sahaja.</p>
  <button class="btn dua" id="sh-henti">Putuskan sambungan peranti ini</button><button class="btn dua" id="sh-tutup">Kembali ke kelas</button>`;
  return`<h3 class="sub">Sudah ada kod sambungan?</h3><label for="sh-tampal">Tampal kod yang bermula dengan PJPK-</label><textarea id="sh-tampal" rows="3" autocapitalize="off" autocomplete="off" spellcheck="false"></textarea><button class="btn" id="sh-sambung">Sambung peranti ini</button>
  <p class="kecil">Rekod yang sudah ada dalam peranti ini dikekalkan dan ditambah ke Sheet.</p>
  <details id="sh-sedia"><summary><h3>Sediakan Google Sheet</h3><p>Sekali sahaja, guna komputer</p></summary><div class="bl"><ol class="langkah">
  <li>Buka <a href="https://sheets.new" target="_blank" rel="noopener">Google Sheet baharu</a> dengan akaun Gmail peribadi. Namakan "Kelas PJPK 2027".</li>
  <li>Tekan <b>Extensions</b>, kemudian <b>Apps Script</b>. Padam semua kod yang ada di situ.</li>
  <li>Salin skrip ini, tampal di sana, kemudian tekan ikon simpan.<textarea id="sh-skrip" rows="3" readonly aria-label="Skrip">Memuatkan skrip…</textarea><button class="btn dua" id="sh-salin-skrip" disabled>Salin skrip</button></li>
  <li>Tekan <b>Deploy</b>, <b>New deployment</b>, ikon gear di sebelah Select type, kemudian <b>Web app</b>.</li>
  <li>Pilih Execute as: <b>Me</b>, dan Who has access: <b>Anyone</b>. Tekan <b>Deploy</b>.</li>
  <li>Tekan <b>Authorize access</b> dan pilih akaun anda. Jika muncul "Google hasn't verified this app", tekan <b>Advanced</b>, kemudian <b>Go to</b>. Amaran itu muncul kerana skrip ini milik anda sendiri.</li>
  <li>Salin alamat di bawah <b>Web app</b>, <b>URL</b>, dan tampal di sini.<input id="sh-alamat" placeholder="https://script.google.com/macros/s/…/exec" aria-label="Web app URL" autocapitalize="off" autocomplete="off"><button class="btn" id="sh-mula">Sambung</button></li></ol></div></details>
  <button class="btn dua" id="sh-tutup">Kembali ke kelas</button>`;
};
const muatKod=async()=>{
  const x=$('#sh-skrip'),b=$('#sh-salin-skrip');if(!x||!b.disabled)return;
  // Kod dijana sekali dan diingati supaya tetap sepadan jika halaman dimuat semula semasa persediaan.
  const k=ingat('kod-sedia')||rawak(24);simpan('kod-sedia',k);
  try{const r=await fetch('apps-script/Kod.gs');if(!r.ok)throw 0;x.value=(await r.text()).replace('TUKAR_KOD_INI',k);b.disabled=false}
  catch{x.value='Skrip gagal dimuatkan. Semak internet, kemudian tutup dan buka semula bahagian ini.'}
};
const cubaSambung=async(b,u,k)=>{
  const asal=b.textContent;b.disabled=true;b.textContent='Menyambung…';mesej('');
  try{await sambung(u,k);try{localStorage.removeItem('pjpk-kod-sedia')}catch{}scrollTo(0,0);papar();mesej(SH.ralat?'Tersambung, tetapi data belum habis dihantar. App akan mencuba semula.':'Tersambung. Data anda ada dalam Google Sheet.',7000)}
  catch(e){b.disabled=false;b.textContent=asal;mesej(!e.pelayan?'Tidak dapat berhubung. Semak internet, dan pastikan Who has access ialah Anyone.':e.message==='kod'?'Kod tidak sepadan. Salin skrip sekali lagi, simpan, kemudian buat New deployment.':'Ralat: '+e.message,0)}
};
const salinTeks=async(s,b)=>{const x=$(s);try{await navigator.clipboard.writeText(x.value);mesej('Disalin.')}catch{x.focus();x.select();mesej('Tekan Copy untuk menyalin teks yang dipilih.')}};
document.addEventListener('toggle',e=>{if(e.target.id==='sh-sedia'&&e.target.open)muatKod()},true);
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b?.id.startsWith('sh-'))return;
  if(b.id==='sh-status'){K.panel=true;scrollTo(0,0);papar()}
  else if(b.id==='sh-tutup'){K.panel=false;scrollTo(0,0);papar()}
  else if(b.id==='sh-salin-kod')salinTeks('#sh-kod');
  else if(b.id==='sh-salin-skrip')salinTeks('#sh-skrip');
  else if(b.id==='sh-sambung'){const j=bacaKod($('#sh-tampal').value);if(j)cubaSambung(b,j.u,j.k);else mesej('Kod tidak lengkap. Salin keseluruhan kod yang bermula dengan PJPK-.',7000)}
  else if(b.id==='sh-mula'){const u=$('#sh-alamat').value.trim();if(alamatSah(u))cubaSambung(b,u,ingat('kod-sedia'));else mesej('Alamat mesti bermula dengan https://script.google.com dan berakhir dengan /exec.',7000)}
  else if(b.id==='sh-henti'){
    if(!b.dataset.pasti){b.dataset.pasti=1;b.textContent=belum(sheet())?'Ada data belum dihantar. Tekan sekali lagi untuk putuskan':'Tekan sekali lagi untuk putuskan';return}
    try{localStorage.removeItem('pjpk-sheet')}catch{}SH.ralat='';papar();mesej('Sambungan diputuskan. Data kekal dalam peranti ini dan dalam Sheet.')}
});
addEventListener('DOMContentLoaded',segerak);
setInterval(()=>{if(!document.hidden)segerak()},60000);
document.addEventListener('visibilitychange',()=>{const s=sheet();if(s&&(!document.hidden||belum(s)))segerak()});
addEventListener('online',segerak);
