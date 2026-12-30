'use strict';
// Kehadiran dan TP. Nama dan rekod disimpan dalam localStorage telefon ini. Jika guru menyambung Google Sheet sendiri, sheet.js menghantarnya ke sana.
// murid: {kelas:[{id,n,x?}]} (x = dikeluarkan daripada senarai, disimpan untuk rekod lama)
// rekod: {kelas:{tarikh:{k,topik,h:{id:'H'|'T'},tp:{id:1..6}}}} (k = kehadiran sudah direkod)
// Guru hanya menanda yang tidak hadir. Sebaik sahaja sesi direkod, murid lain disimpan sebagai 'H',
// jadi hari tanpa rekod berbeza daripada hari semua hadir, dan murid baharu tidak dikira dalam sesi lama.
const baca=k=>{try{return JSON.parse(localStorage.getItem('pjpk-'+k))||{}}catch{return{}}};
// dalaman = ditulis oleh sheet.js, jadi tidak perlu dihantar semula
const tulis=(k,v,dalaman)=>{try{localStorage.setItem('pjpk-'+k,JSON.stringify(v));if(!dalaman)dataDisimpan();return true}catch{mesej('Tidak dapat menyimpan. Storan telefon mungkin penuh atau Safari dalam mod Private.',0);return false}};
const K={kelas:null,tkh:null,mod:'h',sunting:false,panel:false};
const semuaKelas=()=>[1,2,3,4,5].flatMap(t=>KELAS[t].map(x=>`${t} ${x}`));
const murid=()=>(baca('murid')[K.kelas]||[]).filter(m=>!m.x);
const sesi=()=>baca('rekod')[K.kelas]?.[K.tkh]||{topik:'',h:{},tp:{}};
const ubahSesi=f=>{const r=baca('rekod'),s=sesi();f(s);
  if(!s.k||K.tkh>=hariIni())murid().forEach(m=>s.h[m.id]??='H');
  s.k=1;r[K.kelas]??={};r[K.kelas][K.tkh]=s;return tulis('rekod',r)};
const tarikhMs=s=>{const[y,m,d]=s.split('-').map(Number);return `${['Ahad','Isnin','Selasa','Rabu','Khamis','Jumaat','Sabtu'][new Date(y,m-1,d).getDay()]}, ${d} ${BULAN[m-1]} ${y}`};
const bilang=s=>{const M=murid();let h=0,t=0,tp=0;for(const m of M){s.h[m.id]==='H'?h++:s.h[m.id]==='T'?t++:0;if(s.tp[m.id])tp++}return{n:M.length,h,t,tp}};
const teksKira=()=>{const s=sesi(),b=bilang(s);return K.mod==='h'?(s.k?`${b.h} hadir · ${b.t} tidak hadir`:`Belum direkod · ${b.n} murid`):`${b.tp} daripada ${b.n-b.t} murid sudah diberi TP`};

const barisH=(m,s)=>`<li data-id="${m.id}"><span class="nm">${esc(m.n)}</span><span class="ht"><button data-h="T" aria-pressed="${s.h[m.id]==='T'}" aria-label="Tidak hadir: ${esc(m.n)}">Tidak</button></span></li>`;
const barisTP=(m,s)=>s.h[m.id]==='T'?`<li class="tiada"><span class="nm">${esc(m.n)}</span><small>Tidak hadir</small></li>`:
  `<li class="tpb" data-id="${m.id}"><span class="nm">${esc(m.n)}</span><span class="tp" role="group" aria-label="TP ${esc(m.n)}">${[1,2,3,4,5,6].map(n=>`<button data-tp="${n}" aria-pressed="${s.tp[m.id]===n}" aria-label="TP${n}">${n}</button>`).join('')}</span></li>`;

const butangH=s=>s.k?'<button class="btn dua" id="buang">Buang rekod hari ini</button>'.replace('hari ini',K.tkh===hariIni()?'hari ini':'tarikh ini'):'<button class="btn" id="semua-h">Semua hadir</button>';
const paparKelas=async()=>{
  K.kelas??=ingat('kelas-kini');K.tkh??=hariIni();if(!semuaKelas().includes(K.kelas))K.kelas=null;
  const D=baca('murid'),bil=k=>(D[k]||[]).filter(m=>!m.x).length;
  const pilih=`<label for="kk">Kelas</label><select id="kk"><option value="">Pilih kelas</option>${semuaKelas().map(k=>`<option value="${k}"${k===K.kelas?' selected':''}>${k}${bil(k)?` (${bil(k)})`:''}</option>`).join('')}</select>`;
  const kepala=`<section class="tajuk"><h2>Kelas saya</h2><p>Kehadiran dan TP</p><button class="kini st" id="sh-status">${esc(teksStatus())}</button></section>`;
  if(K.panel){isi.innerHTML=`${kepala}<div class="isi borang">${panelSheet()}</div>`;return}
  const M=K.kelas?murid():[];
  if(!K.kelas){isi.innerHTML=`${kepala}<div class="isi borang">${pilih}<p class="kecil">Pilih kelas, kemudian tampal senarai nama murid sekali sahaja.</p>${salinan()}</div>`;return}
  if(K.sunting||!M.length){
    isi.innerHTML=`${kepala}<div class="isi borang">${pilih}<label for="nama">Nama murid ${K.kelas}, satu nama setiap baris</label><textarea id="nama" rows="12" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Tampal senarai nama di sini">${esc(M.map(m=>m.n).join('\n'))}</textarea><button class="btn" id="simpan-nama">Simpan senarai</button>${M.length?'<button class="btn dua" id="batal">Batal</button>':''}<p class="kecil">${sheet()?'Nama disimpan dalam peranti ini dan Google Sheet anda.':'Nama disimpan dalam peranti ini sahaja, tidak di internet.'}</p>${M.length?'':salinan()}</div>`;return}
  const s=sesi(),w=MG.find(x=>x.a<=K.tkh&&K.tkh<=x.b);let L=[];
  if(w)try{L=(await ambil(`data/rph${K.kelas[0]}.json`))[w.m]||[]}catch{}
  if(laman()!=='kelas')return;
  const T=[...new Set(L.map(r=>`${r.komp}: ${kes(r.unit)} – ${kes(r.tajuk)}`))];if(s.topik&&!T.includes(s.topik)&&T.length)T.push(s.topik);
  isi.innerHTML=`${kepala}<div class="isi borang"><div class="dua-l"><div>${pilih}</div><div><label for="tkh">Tarikh</label><input type="date" id="tkh" value="${K.tkh}"></div></div>
  <label for="topik">Topik${w?` (RPH Minggu ${w.m})`:''}</label>${T.length?`<select id="topik"><option value="">Pilih topik</option>${T.map(t=>`<option${t===s.topik?' selected':''}>${esc(t)}</option>`).join('')}</select>`:`<input id="topik" value="${esc(s.topik)}" placeholder="Taip topik" autocomplete="off">`}
  <div class="mod" role="group" aria-label="Paparan">${[['h','Kehadiran'],['tp','TP'],['r','Rekod']].map(([a,b])=>`<button data-mod="${a}" aria-pressed="${K.mod===a}">${b}</button>`).join('')}</div>
  ${K.mod==='r'?rekod(M):`<p class="kira" id="kira" aria-live="polite">${teksKira()}</p>${K.mod==='h'?`<p class="kecil">Tekan Tidak bagi murid yang tidak hadir. Yang lain dikira hadir.</p><div id="rekod-h">${butangH(s)}</div>`:'<p class="kecil">Tekan 1 hingga 6. Tekan sekali lagi untuk membuang TP.</p>'}<ul class="murid">${M.map(m=>K.mod==='h'?barisH(m,s):barisTP(m,s)).join('')}</ul>`}</div>`;
};
const rekod=M=>{
  const R=baca('rekod')[K.kelas]||{},H=Object.keys(R).sort().reverse();
  const purata=m=>{let h=0,j=0,tp=null;for(const t of [...H].reverse()){const s=R[t];if(s.h[m.id]){j++;if(s.h[m.id]==='H')h++}if(s.tp[m.id])tp=s.tp[m.id]}return{h,j,tp}};
  return `${H.length?`<h3 class="sub">Sesi direkod</h3><ul class="senarai">${H.map(t=>{const b=bilang(R[t]);return `<li><button data-sesi="${t}" style="grid-template-columns:1fr"><span>${tarikhMs(t)}<small>${esc(R[t].topik||'Tiada topik')}</small><small>${b.h} hadir, ${b.t} tidak hadir, ${b.tp} diberi TP</small></span></button></li>`}).join('')}</ul>
  <h3 class="sub">Setiap murid</h3><table><thead><tr><th>Nama</th><th>Hadir</th><th>TP terkini</th></tr></thead><tbody>${M.map(m=>{const p=purata(m);return `<tr><td>${esc(m.n)}</td><td>${p.j?`${p.h}/${p.j}`:'–'}</td><td>${p.tp||'–'}</td></tr>`}).join('')}</tbody></table>
  <button class="btn" id="csv">Hantar rekod ${K.kelas} (Excel/Sheets)</button>`:'<p class="kosong">Belum ada rekod untuk kelas ini.</p>'}
  <button class="btn dua" id="sunting">Ubah senarai nama</button>${salinan()}`;
};
const salinan=()=>`<section class="pasang"><h3>Salinan data</h3><p>${sheet()?'Data anda ada dalam Google Sheet. Salinan ini pilihan sahaja.':'Rekod hanya ada dalam peranti ini. Simpan salinan ke Files dari semasa ke semasa.'}</p><button class="btn dua" id="sandar">Simpan salinan</button><label class="btn dua" for="pulih">Pulihkan daripada salinan</label><input type="file" id="pulih" accept=".txt,.json,text/plain" class="sorok"></section>`;

const simpanNama=()=>{
  const lama=baca('murid'),A=lama[K.kelas]||[],nampak=new Set(),baharu=[];
  for(const b of $('#nama').value.split(/\r?\n/)){
    const n=b.replace(/^\s*\d+\s*[.)\t]?\s*/,'').replace(/\s+/g,' ').trim(),u=n.toUpperCase();
    if(!n||u==='NAMA'||u==='NAMA MURID'||nampak.has(u))continue;nampak.add(u);
    const m=A.find(x=>x.n.toUpperCase()===u);baharu.push({id:m?m.id:Math.random().toString(36).slice(2,9),n});
  }
  if(!baharu.length){mesej('Tampal sekurang-kurangnya satu nama.');return}
  const ada=new Set(baharu.map(m=>m.id));
  lama[K.kelas]=[...baharu,...A.filter(m=>!ada.has(m.id)).map(m=>({...m,x:1}))];
  if(tulis('murid',lama)){K.sunting=false;K.mod='h';navigator.storage?.persist?.().catch(()=>{});mesej(`${baharu.length} nama disimpan untuk ${K.kelas}.`);scrollTo(0,0);papar()}
};
const csv=()=>{
  const q=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`};
  const R=baca('rekod')[K.kelas]||{},A=baca('murid')[K.kelas]||[],O=[['Kelas','Tarikh','Topik','Nama','Kehadiran','TP']];
  for(const t of Object.keys(R).sort())for(const m of A){const s=R[t],h=s.h[m.id],p=s.tp[m.id];if(m.x&&!h&&!p)continue;O.push([K.kelas,t,s.topik,m.n,h==='H'?'Hadir':h==='T'?'Tidak hadir':'',p||''])}
  return '\ufeff'+O.map(r=>r.map(q).join(',')).join('\r\n');
};
const pulih=async f=>{
  let d;try{d=JSON.parse(await f.text());if(d.app!=='pjpk-kelas'||typeof d.murid!=='object'||typeof d.rekod!=='object')throw 0}catch{mesej('Fail itu bukan salinan data app PJPK.',7000);return}
  // Gabung: rekod dalam telefon dikekalkan, salinan hanya menambah yang tiada.
  const M=baca('murid'),R=baca('rekod');
  for(const[k,L]of Object.entries(d.murid)){if(!semuaKelas().includes(k)||!Array.isArray(L))continue;const peta={};M[k]??=[];
    for(const m of L){const a=M[k].find(x=>x.id===m.id||x.n.toUpperCase()===String(m.n).toUpperCase());if(a)peta[m.id]=a.id;else{const id=String(m.id).replace(/\W/g,'');peta[m.id]=id;M[k].push({id,n:String(m.n),...(m.x?{x:1}:{})})}}
    R[k]??={};const tukar=o=>Object.fromEntries(Object.entries(o||{}).filter(([i])=>peta[i]).map(([i,v])=>[peta[i],v]));
    for(const[t,s]of Object.entries(d.rekod[k]||{})){if(!/^\d{4}-\d\d-\d\d$/.test(t))continue;const a=R[k][t]||{topik:'',h:{},tp:{}};R[k][t]={...(a.k||s.k?{k:1}:{}),topik:a.topik||String(s.topik||''),h:{...tukar(s.h),...a.h},tp:{...tukar(s.tp),...a.tp}}}}
  if(tulis('murid',M)&&tulis('rekod',R)){mesej('Salinan dipulihkan.');papar()}
};
document.addEventListener('click',e=>{
  if(laman()!=='kelas')return;const b=e.target.closest('#isi button');if(!b)return;
  const li=b.closest('li[data-id]'),id=li?.dataset.id;
  if(b.dataset.h){const v=b.dataset.h;if(ubahSesi(s=>{s.h[id]=s.h[id]===v?'H':v;if(s.h[id]==='T')delete s.tp[id]})){const s=sesi();li.querySelectorAll('[data-h]').forEach(x=>x.setAttribute('aria-pressed',s.h[id]===x.dataset.h));$('#kira').textContent=teksKira();$('#rekod-h').innerHTML=butangH(s)}}
  else if(b.dataset.tp){const v=+b.dataset.tp;if(ubahSesi(s=>{if(s.tp[id]===v)delete s.tp[id];else s.tp[id]=v})){const s=sesi();li.querySelectorAll('[data-tp]').forEach(x=>x.setAttribute('aria-pressed',s.tp[id]===+x.dataset.tp));$('#kira').textContent=teksKira()}}
  else if(b.dataset.mod){K.mod=b.dataset.mod;papar()}
  else if(b.dataset.sesi){K.tkh=b.dataset.sesi;K.mod='h';scrollTo(0,0);papar()}
  else if(b.id==='semua-h'){if(ubahSesi(()=>{}))papar()}
  else if(b.id==='buang'){if(!b.dataset.pasti){b.dataset.pasti=1;b.textContent='Tekan sekali lagi untuk buang kehadiran dan TP';return}const r=baca('rekod');delete r[K.kelas]?.[K.tkh];if(tulis('rekod',r)){mesej('Rekod dibuang.');papar()}}
  else if(b.id==='simpan-nama')simpanNama();
  else if(b.id==='sunting'){K.sunting=true;scrollTo(0,0);papar()}
  else if(b.id==='batal'){K.sunting=false;papar()}
  else if(b.id==='csv')hantar(new File([csv()],`Kehadiran dan TP ${K.kelas} ${hariIni()}.csv`,{type:'text/csv'}),b);
  else if(b.id==='sandar')hantar(new File([JSON.stringify({app:'pjpk-kelas',murid:baca('murid'),rekod:baca('rekod')})],`Salinan data PJPK ${hariIni()}.txt`,{type:'text/plain'}),b);
});
document.addEventListener('change',e=>{
  if(laman()!=='kelas')return;const x=e.target;
  if(x.id==='kk'){K.kelas=x.value||null;K.sunting=false;simpan('kelas-kini',x.value);papar()}
  else if(x.id==='tkh'){if(x.value){K.tkh=x.value;papar()}}
  else if(x.id==='topik')ubahSesi(s=>{s.topik=x.value.trim()});
  else if(x.id==='pulih'&&x.files[0]){pulih(x.files[0]);x.value=''}
});
