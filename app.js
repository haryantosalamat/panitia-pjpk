'use strict';
const KELAS={1:['UIA','UMS','UM','USM','UKM','UPM'],2:['Hikmah','Bestari','Ilmuan','Bijaksana','Arif','Intelektual']};
KELAS[3]=KELAS[2];KELAS[4]=KELAS[5]=['STEM A','STEM B','STEM C','Perniagaan','KMK','Geografi','PSV'];
const BULAN=['Jan','Feb','Mac','Apr','Mei','Jun','Jul','Ogo','Sep','Okt','Nov','Dis'];
const MIME={docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
const $=s=>document.querySelector(s),isi=$('#isi');
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const simpan=(k,v)=>{try{localStorage.setItem('pjpk-'+k,v)}catch{}},ingat=k=>{try{return localStorage.getItem('pjpk-'+k)}catch{return null}};
const kes=t=>{t=String(t||'');return t===t.toUpperCase()?t.toLowerCase().replace(/^([\d. ]*)(\p{L})/u,(m,a,b)=>a+b.toUpperCase()).replace(/\b(pjpk|pbd|segak|fitt|imej|peers)\b/g,x=>x.toUpperCase()).replace(/(: )([a-z])/g,(m,a,b)=>a+b.toUpperCase()):t};
const tkh=s=>{const[y,m,d]=s.split('-').map(Number);return{d,m}};
const julat=w=>{const a=tkh(w.a),b=tkh(w.b);return a.m===b.m?`${a.d} – ${b.d} ${BULAN[a.m-1]}`:`${a.d} ${BULAN[a.m-1]} – ${b.d} ${BULAN[b.m-1]}`};
const hariIni=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};

const cache={};
const ambil=f=>cache[f]||(cache[f]=fetch(f).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete cache[f];throw e}));
let T=+ingat('t')||1,M=null,TAK=[],MG=[];
// Minggu semasa; semasa cuti, minggu persekolahan berikutnya.
const kini=()=>{const h=hariIni();return(MG.find(w=>w.b>=h)||MG[MG.length-1]).m};
const berlangsung=w=>{const h=hariIni();return w.a<=h&&h<=w.b};

let tm;const mesej=(t,ms=5000)=>{$('#mesej').textContent=t;clearTimeout(tm);if(ms)tm=setTimeout(()=>$('#mesej').textContent='',ms)};

const ting=()=>`<div class="ting" role="group" aria-label="Tingkatan">${[1,2,3,4,5].map(n=>`<button data-t="${n}" aria-pressed="${n===T}">T${n}</button>`).join('')}</div>`;
const kad=(r,buka)=>`<details${buka?' open':''}><summary><span class="k ${r.komp==='PK'?'pk':''}">${r.komp}</span> <span class="kecil">${esc(r.hari)}</span><h3>${esc(kes(r.unit))}</h3><p>${esc(kes(r.tajuk))}</p></summary><div class="bl">${r.rows.map(([a,b])=>`<h4>${esc(kes(a).replace('i-think','i-THINK').replace('Bbm','BBM').replace(' (pbd)',' (PBD)'))}</h4><p>${esc(b)}</p>`).join('')}</div></details>`;

const paparMinggu=async()=>{
  const w=MG.find(x=>x.m===M),i=MG.indexOf(w),k=kini();
  const R=await ambil(`data/rph${T}.json`);if(laman()!=='minggu')return;
  const L=R[M]||[],simpanan=ingat('kelas-'+T)||'';
  const ringkas=!L.length&&!w.khas?(w.t[T]||[]).map(x=>`<details open><summary style="padding-right:16px"><span class="k ${x[0]==='PK'?'pk':''}">${esc(x[0])}</span><h3>${esc(kes(x[2]))}</h3></summary></details>`).join('')+'<p class="kecil">Tiada RPH disediakan untuk minggu ini. Topik di atas daripada RPT.</p>':'';
  isi.innerHTML=`<section class="tajuk"><div class="pilih"><button class="anak" data-ke="${i>0?MG[i-1].m:''}" ${i>0?'':'disabled'} aria-label="Minggu sebelum">‹</button><div><h2 class="no">Minggu ${w.m}</h2><p>${julat(w)} 2027${berlangsung(w)?' · minggu ini':w.m===k&&w.a>hariIni()?' · akan datang':''}</p></div><button class="anak" data-ke="${i<MG.length-1?MG[i+1].m:''}" ${i<MG.length-1?'':'disabled'} aria-label="Minggu selepas">›</button></div>${w.m!==k?`<button class="kini" data-ke="${k}">Kembali ke Minggu ${k}</button>`:''}</section>
  <div class="isi">${ting()}${w.nota.map(n=>`<p class="nota">${esc(n)}</p>`).join('')}${w.khas?`<p class="nota">${esc(w.khas.replace(/ {2,}/g,'\n')).replace(/\n/g,'<br>')}</p>`:''}
  ${L.map(r=>kad(r)).join('')}${ringkas}
  ${L.length?`<div class="muat"><label for="kelas">Kelas dalam fail Word</label><select id="kelas"><option value="">Biar kosong, pilih dalam Word</option>${KELAS[T].map(x=>`${T} ${x}`).map(x=>`<option${x===simpanan?' selected':''}>${x}</option>`).join('')}</select><button class="btn" id="word">Buka RPH Minggu ${w.m} (Word)</button><p class="kecil">Hari dalam RPH ialah Isnin dan Rabu secara lalai. Tukar dalam Word ikut jadual anda.</p></div>`:''}
  ${pasang()}</div>`;
};
const paparTakwim=()=>{
  const k=kini();
  isi.innerHTML=`<section class="tajuk"><h2>Takwim 2027</h2><p>Kumpulan B, Sabah. Tekan minggu untuk buka RPH.</p></section><div class="isi">${ting()}<ul class="senarai">${TAK.map(w=>w.cuti?`<li class="cuti">${esc(w.cuti)}</li>`:`<li class="${w.m===k?'ini':''}"><button data-ke="${w.m}"><span class="no">M${w.m}</span><span><small>${julat(w)}</small>${w.khas?`<i>${esc(w.khas)}</i>`:w.t[T].map(x=>`<b>${esc(x[0])}</b> ${esc(kes(x[1]||x[2]))}`).filter((x,i,a)=>a.indexOf(x)===i).join('<br>')}${w.nota.map(n=>`<i>${esc(n)}</i>`).join('')}</span></button></li>`).join('')}</ul></div>`;
};
let carian='';
const paparCari=()=>{
  isi.innerHTML=`<section class="tajuk"><h2>Cari RPH</h2><p>Topik, sukan atau kod standard, contohnya bola jaring.</p></section><div class="isi">${ting()}<input type="search" id="q" placeholder="Taip topik…" aria-label="Cari RPH" value="${esc(carian)}" autocomplete="off"><div id="hasil" aria-live="polite"></div></div>`;
  hasil();
};
const hasil=async()=>{
  const q=carian.trim().toLowerCase(),t=T,R=await ambil(`data/rph${t}.json`),h=$('#hasil');
  if(!h||t!==T||q!==carian.trim().toLowerCase())return;
  if(q.length<2){h.innerHTML='<p class="kosong">Taip sekurang-kurangnya dua huruf.</p>';return}
  const kata=q.split(/\s+/),H=[];
  for(const[m,L]of Object.entries(R))for(const r of L){const a=(r.unit+' '+r.tajuk).toLowerCase(),b=a+' '+r.rows.slice(0,2).map(x=>x[1]).join(' ').toLowerCase();if(kata.every(x=>b.includes(x)))H.push([+m,r,kata.every(x=>a.includes(x))?0:1])}
  H.sort((a,b)=>a[2]-b[2]||a[0]-b[0]);
  h.innerHTML=H.length?`<p class="kecil" style="margin-top:12px">${H.length} RPH Tingkatan ${t}</p><ul class="senarai">${H.map(([m,r])=>`<li><button data-ke="${m}"><span class="no">M${m}</span><span><b>${esc(r.komp)}</b> ${esc(kes(r.unit))}<small>${esc(kes(r.tajuk))}</small></span></button></li>`).join('')}</ul>`:`<p class="kosong">Tiada RPH Tingkatan ${t} yang sepadan. Cuba tingkatan lain atau kata lain.</p>`;
};
const paparFail=async()=>{
  const G=await ambil('data/fail.json');if(laman()!=='fail')return;
  isi.innerHTML=`<section class="tajuk"><h2>Fail panitia</h2><p>RPT, RPH setahun, takwim dan templat.</p></section><div class="isi fail">${G.map((g,i)=>`<details${i?'':' open'}><summary><h3>${esc(g.n)}</h3></summary><ul class="senarai">${g.f.map(f=>{const x=f.n.endsWith('xlsx');return `<li><button data-fail="${esc(f.p)}" data-nama="${esc(f.n)}"><span class="jen ${x?'x':''}">${x?'Excel':'Word'}</span><span>${esc(f.n.replace(/\.\w+$/,''))}<small>${f.s} KB</small></span></button></li>`}).join('')}</ul></details>`).join('')}</div>`;
};

// Pasang ke skrin utama
let ajak=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ajak=e;if(laman()==='minggu')papar()});
const pasang=()=>{
  if(matchMedia('(display-mode:standalone)').matches||navigator.standalone||ingat('pasang')==='tutup')return'';
  const ios=/iPhone|iPad/.test(navigator.userAgent)||(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
  if(!ios&&!/Android/.test(navigator.userAgent)&&!ajak)return'';
  return `<section class="pasang"><h3>Letak app ini di skrin utama</h3><p>${ios?'Dalam Safari, tekan Kongsi (Share), kemudian Add to Home Screen.':ajak?'Ikon PJPK akan muncul bersama app lain.':'Dalam Chrome, tekan menu ⋮, kemudian Add to Home screen.'}</p>${ajak?'<button class="btn" id="pasang">Pasang app</button>':''}<button class="tutup" id="tutup">Jangan tunjuk lagi</button></section>`;
};

// Fail: telefon guna helaian kongsi (Word, Files, WhatsApp); komputer muat turun terus.
let sedia=null;
const muatSkrip=s=>new Promise((y,n)=>{if(window.JSZip)return y();const e=document.createElement('script');e.src=s;e.onload=y;e.onerror=n;document.head.append(e)});
const isiKelas=async(buf,k)=>{
  await muatSkrip('lib/jszip.min.js');const z=await JSZip.loadAsync(buf),p='word/document.xml';let x=await z.file(p).async('string');
  x=x.replace(/(<w:alias w:val="KELAS"\/>[\s\S]*?<w:sdtContent>)([\s\S]*?)(<\/w:sdtContent>)/g,(m,a,b,c)=>a+b.replace('<w:color w:val="808080"/>','').replace('<w:t>Pilih kelas</w:t>',()=>`<w:t>${esc(k)}</w:t>`)+c);
  z.file(p,x);return z.generateAsync({type:'arraybuffer',compression:'DEFLATE'});
};
const hantar=async(f,b)=>{
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){
    try{await navigator.share({files:[f]});mesej('');return}
    catch(e){if(e.name==='AbortError'){mesej('');return}
      if(e.name==='NotAllowedError'&&sedia?.b!==b){sedia={b,f};mesej('Fail sudah sedia. Tekan butang itu sekali lagi untuk membukanya.',0);return}}
  }
  const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);mesej(`Fail dimuat turun: ${f.name}`);
};
const bukaFail=async(b,url,nama,kelas)=>{
  if(sedia?.b===b&&sedia.f.name===nama){const f=sedia.f;await hantar(f,b);sedia=null;return}
  sedia=null;b.disabled=true;mesej('Menyediakan fail…',0);
  try{const r=await fetch(url);if(!r.ok)throw Error(r.status);let d=await r.arrayBuffer();if(kelas)d=await isiKelas(d,kelas);
    b.disabled=false;await hantar(new File([d],nama,{type:MIME[nama.split('.').pop()]}),b)}
  catch{mesej(navigator.onLine?'Fail tidak dapat dibuka. Cuba lagi.':'Tiada internet. Fail ini belum pernah dibuka di telefon ini, jadi sambung internet dahulu.',7000)}
  finally{b.disabled=false}
};

const laman=()=>{const h=location.hash.slice(1);return['kelas','takwim','cari','fail'].includes(h)?h:'minggu'};
const papar=async()=>{
  const l=laman();document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+l?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  try{await{minggu:paparMinggu,kelas:paparKelas,takwim:paparTakwim,cari:paparCari,fail:paparFail}[l]()}
  catch{isi.innerHTML='<div class="isi"><p class="kosong">Data tidak dapat dimuatkan. Semak internet, kemudian cuba lagi.</p><button class="btn" id="semula">Cuba lagi</button></div>'}
};
isi.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.t){T=+b.dataset.t;simpan('t',T);papar().then(()=>$(`[data-t="${T}"]`)?.focus({preventScroll:true}))}
  else if(b.dataset.ke){M=+b.dataset.ke;if(laman()==='minggu')papar();else location.hash='minggu'}
  else if(b.dataset.fail)bukaFail(b,b.dataset.fail,b.dataset.nama);
  else if(b.id==='word'){const k=$('#kelas').value,n=String(M).padStart(2,'0');bukaFail(b,`fail/rph/t${T}/M${n}.docx`,`M${n} RPH PJPK T${T} 2027${k?' - '+k:''}.docx`,k)}
  else if(b.id==='tutup'){simpan('pasang','tutup');b.parentElement.remove()}
  else if(b.id==='pasang'){ajak.prompt();ajak=null;b.parentElement.remove()}
  else if(b.id==='semula')mula();
});
isi.addEventListener('input',e=>{if(e.target.id==='q'){carian=e.target.value;hasil()}});
isi.addEventListener('change',e=>{if(e.target.id==='kelas')simpan('kelas-'+T,e.target.value)});
addEventListener('hashchange',()=>{mesej('');sedia=null;scrollTo(0,0);papar()});
// App yang dibuka semula pada hari lain kembali ke minggu semasa.
let hari=hariIni();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&hari!==hariIni()&&MG.length){hari=hariIni();M=kini();K.tkh=hari;if(!K.sunting)papar()}});
const mula=async()=>{try{TAK=await ambil('data/takwim.json');MG=TAK.filter(w=>w.m);M??=kini()}catch{}papar()};
mula();
if('serviceWorker'in navigator){
  // Versi baharu yang siap sejurus selepas app dibuka terus dipakai; selepas itu, tunggu bukaan seterusnya.
  if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(performance.now()<8000)location.reload()},{once:true});
  navigator.serviceWorker.register('sw.js').catch(()=>{});
}
