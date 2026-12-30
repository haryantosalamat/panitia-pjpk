// Kod.gs sebenar dijalankan dengan Google Sheet tiruan, dan app dibuka pada dua peranti berasingan. Nama murid di sini rekaan.
const fs=require('fs'),http=require('http'),path=require('path'),vm=require('vm'),assert=require('assert');
const {chromium}=require('playwright'),AKAR=path.join(__dirname,'..'),KLS='5 STEM C';
let buku={},ctx,putus=false,hilang=false,bil=0;
const tab=n=>{const o={sel:[],b:1000,l:26};return{o,getLastRow:()=>o.sel.length,getMaxRows:()=>o.b,getMaxColumns:()=>o.l,insertRowsAfter:(_,x)=>{o.b+=x},insertColumnsAfter:(_,x)=>{o.l+=x},setFrozenRows(){},setFrozenColumns(){},setColumnWidth(){},clearContents(){o.sel=[]},
  getRange:(r,c,h,w)=>{assert(r+h-1<=o.b&&c+w-1<=o.l,'julat melebihi helaian');return{getValues:()=>o.sel.slice(r-1,r-1+h).map(x=>x.slice(c-1,c-1+w)),
    setValues:v=>{assert.equal(v.length,h);v.forEach((x,i)=>{assert.equal(x.length,w);x.forEach(y=>assert(!/^[=+]/.test(y),'formula'));o.sel[r-1+i]=[...x]})}}}}};
const mulaSkrip=t=>{ctx=vm.createContext({SpreadsheetApp:{flush(){},getActiveSpreadsheet:()=>({getUrl:()=>'https://docs.google.com/spreadsheets/d/x/edit',getSheetByName:n=>buku[n]||null,insertSheet:n=>buku[n]=tab(n)})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({t,setMimeType(){return this}})}});vm.runInContext(t,ctx)};
const jawab=[];
const srv=http.createServer((q,s)=>{const u=new URL(q.url,'http://x');
  if(u.pathname==='/exec'){assert.equal(q.method,'POST','tiada preflight');let b='';q.on('data',d=>b+=d).on('end',()=>{
    if(putus)return q.socket.destroy();bil++;const t=ctx.doPost({postData:{contents:b}}).t;if(hilang){hilang=false;return q.socket.destroy()}
    jawab.push(t);s.writeHead(302,{Location:'/echo?n='+(jawab.length-1),'Access-Control-Allow-Origin':'*'});s.end()})}
  else if(u.pathname==='/echo'){s.setHeader('Access-Control-Allow-Origin','*');s.end(jawab[u.searchParams.get('n')])}
  else{const f=path.join(AKAR,u.pathname==='/'?'index.html':u.pathname);if(!fs.existsSync(f)){s.writeHead(404);return s.end()}
    s.setHeader('Content-Type',{'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'}[path.extname(f)]||'application/octet-stream');s.end(fs.readFileSync(f))}});
(async()=>{
  await new Promise(r=>srv.listen(0,r));const U=`http://localhost:${srv.address().port}/`,br=await chromium.launch(process.env.CH?{executablePath:process.env.CH}:{}),ralat=[];
  const buka=async(nama,murid,rekod)=>{const c=await br.newContext({viewport:{width:390,height:844},serviceWorkers:'block',deviceScaleFactor:2}),p=await c.newPage();p.setDefaultTimeout(8000);
    p.on('pageerror',e=>ralat.push(nama+': '+e.message));await p.clock.setFixedTime(new Date('2027-01-19T09:00'));
    await p.addInitScript(([m,r,k])=>{if(!localStorage['pjpk-kelas-kini']){localStorage['pjpk-kelas-kini']=k;if(m){localStorage['pjpk-murid']=JSON.stringify(m);localStorage['pjpk-rekod']=JSON.stringify(r)}}},[murid,rekod,KLS]);
    await p.goto(U+'#kelas');await p.waitForSelector('#sh-status');return p};
  const seg=p=>p.evaluate(async()=>{do{clearTimeout(SH.tm);await segerak();while(SH.sibuk)await new Promise(r=>setTimeout(r,20))}while(!SH.ralat&&belum(sheet()))});
  const data=p=>p.evaluate(()=>({m:baca('murid'),r:baca('rekod')}));
  const ikutNama=async(p,t)=>{const d=await data(p),n=Object.fromEntries(d.m[KLS].map(m=>[m.id,m.n])),s=d.r[KLS]?.[t];return s&&{topik:s.topik,h:Object.fromEntries(Object.entries(s.h).map(([i,v])=>[n[i],v])),tp:Object.fromEntries(Object.entries(s.tp).map(([i,v])=>[n[i],v]))}};
  const sama=async(a,b)=>assert.deepEqual(await data(a),await data(b));
  const ok=t=>console.log('✓ '+t),foto=process.env.FOTO;
  const M=(n,a)=>({[KLS]:n.map((x,i)=>({id:a+i,n:'MURID '+x}))}),H='2027-01-19';
  const tidak=(p,n)=>p.locator('.murid li',{hasText:'MURID '+n}).locator('[data-h=T]').click();

  // Komputer kosong menyediakan Sheet; telefon yang sudah ada rekod menyertai dengan kod
  const Mac=await buka('Mac');
  assert.match(await Mac.textContent('#sh-status'),/peranti ini sahaja/);
  await Mac.click('#sh-status');await Mac.click('#sh-sedia summary');await Mac.waitForSelector('#sh-salin-skrip:not([disabled])');
  if(foto)await Mac.screenshot({path:foto+'/s1.png',fullPage:true});
  const skrip=await Mac.inputValue('#sh-skrip');assert(!skrip.includes('TUKAR_KOD_INI'));mulaSkrip(skrip);
  await Mac.fill('#sh-alamat',U+'exec');await Mac.click('#sh-mula');await Mac.waitForSelector('#sh-kod');
  if(foto)await Mac.screenshot({path:foto+'/s2.png',fullPage:true});
  const kod=await Mac.inputValue('#sh-kod');assert.match(kod,/^PJPK-[\w-]+$/);ok('persediaan pada komputer kosong');

  const lama={[KLS]:{'2027-01-12':{topik:'=lama',h:{m0:'H',m1:'T',m2:'H'},tp:{m0:3}},'2027-01-13':{k:1,topik:'',h:{m0:'T',m1:'H',m2:'H'},tp:{m1:6}}}};
  const Tel=await buka('Telefon',M(['SATU','DUA','TIGA'],'m'),lama),asal=await data(Tel);
  await Tel.click('#sh-status');await Tel.fill('#sh-tampal','PJPK-rosak');await Tel.click('#sh-sambung');assert.match(await Tel.textContent('#mesej'),/tidak lengkap/);
  await Tel.fill('#sh-tampal','Kod: '+kod+' ');await Tel.click('#sh-sambung');await Tel.waitForSelector('#sh-kod');await seg(Tel);
  assert.deepEqual(await data(Tel),asal);await seg(Mac);await sama(Mac,Tel);
  assert.deepEqual(buku[KLS].o.sel,[['','Paparan sahaja. Ubah melalui app PJPK.','','','Tarikh / topik','2027-01-12',"'=lama",'2027-01-13',''],['Bil','Nama','Hari hadir','Hari direkod','TP terkini','Kehadiran','TP','Kehadiran','TP'],
    [1,'MURID SATU',1,2,3,'Hadir',3,'Tidak',''],[2,'MURID DUA',1,2,6,'Tidak','','Hadir',6],[3,'MURID TIGA',2,2,'','Hadir','','Hadir','']]);
  ok('rekod sedia ada dalam telefon kekal, sampai ke Sheet dan ke komputer');

  // Guna app seperti biasa
  await Tel.click('#sh-tutup');await tidak(Tel,'DUA');await Tel.waitForFunction(()=>/✓/.test(document.querySelector('#sh-status').textContent)&&!belum(sheet()));
  if(foto)await Tel.screenshot({path:foto+'/s3.png'});
  await Mac.click('#sh-tutup');await seg(Mac);assert.match(await Mac.textContent('#kira'),/2 hadir · 1 tidak hadir/);ok('kehadiran dihantar sendiri dan muncul pada peranti lain');

  // Tanpa internet, kemudian app ditutup dan dibuka semula
  putus=true;await tidak(Tel,'TIGA');await Tel.click('[data-mod=tp]');await Tel.locator('[data-tp="5"]').first().click();await Tel.evaluate(()=>segerak());
  await Tel.waitForFunction(()=>/Belum dihantar/.test(document.querySelector('#sh-status').textContent));await Tel.reload();await Tel.waitForSelector('#kira');
  assert.equal((await ikutNama(Tel,H)).h['MURID TIGA'],'T');putus=false;await seg(Tel);await seg(Mac);await sama(Tel,Mac);
  assert.deepEqual(await ikutNama(Mac,H),{topik:'',h:{'MURID SATU':'H','MURID DUA':'T','MURID TIGA':'T'},tp:{'MURID SATU':5}});ok('tanpa internet: rekod kekal dan dihantar kemudian');

  // Jawapan hilang, dan guru membatalkan tanda sebelum cubaan semula
  hilang=true;await tidak(Tel,'SATU');await Tel.evaluate(async()=>{clearTimeout(SH.tm);await segerak()});await tidak(Tel,'SATU');await seg(Tel);await seg(Mac);
  assert.equal((await ikutNama(Tel,H)).h['MURID SATU'],'H');await sama(Tel,Mac);ok('jawapan hilang: tanda yang dibatalkan tidak muncul semula');

  // Dua peranti merekod sesi baharu yang sama tanpa melihat satu sama lain
  for(const p of[Tel,Mac]){await p.fill('#tkh','2027-01-20');await p.dispatchEvent('#tkh','change');await p.waitForTimeout(150)}
  putus=true;await tidak(Tel,'SATU');await tidak(Mac,'DUA');await Tel.evaluate(()=>segerak());await Mac.evaluate(()=>segerak());putus=false;await seg(Tel);await seg(Mac);await seg(Tel);await sama(Tel,Mac);
  assert.deepEqual((await ikutNama(Tel,'2027-01-20')).h,{'MURID SATU':'T','MURID DUA':'T','MURID TIGA':'H'});ok('dua peranti serentak: tanda Tidak kedua-duanya kekal');

  // Buang rekod, dan ubah senarai nama
  await Mac.waitForSelector('#buang');await Mac.click('#buang');await Mac.click('#buang');await seg(Mac);await seg(Tel);await sama(Tel,Mac);assert.equal(await ikutNama(Tel,'2027-01-20'),undefined);
  await Tel.click('[data-mod=r]');await Tel.click('#sunting');await Tel.fill('#nama','MURID EMPAT\nMURID SATU\nMURID TIGA');await Tel.click('#simpan-nama');await seg(Tel);await seg(Mac);await sama(Tel,Mac);
  assert.deepEqual(buku[KLS].o.sel.slice(2).map(r=>r[1]),['MURID EMPAT','MURID SATU','MURID TIGA','MURID DUA (dikeluarkan)']);
  const b0=bil;await seg(Tel);await seg(Mac);await Tel.waitForTimeout(800);assert.equal(bil,b0+2);ok('buang rekod dan ubah senarai nama; tiada penghantaran berulang');

  // Peranti ketiga dengan nama sama tetapi id lain, dan sesi sendiri
  const C=await buka('C',M(['TIGA','SATU','LIMA'],'z'),{[KLS]:{'2027-01-13':{k:1,topik:'Topik C',h:{z1:'H',z0:'T'},tp:{z0:2}},'2027-01-14':{k:1,topik:'C',h:{z0:'H',z1:'T',z2:'H'},tp:{}}}});
  await C.click('#sh-status');await C.fill('#sh-tampal',kod);await C.click('#sh-sambung');await C.waitForSelector('#sh-kod');await seg(C);await seg(Tel);await seg(Mac);await seg(C);await sama(C,Tel);await sama(Mac,Tel);
  const d=await data(C);assert.deepEqual(d.m[KLS].map(m=>m.n).sort(),['DUA','EMPAT','LIMA','SATU','TIGA'].map(x=>'MURID '+x));
  assert.deepEqual(await ikutNama(C,'2027-01-13'),{topik:'Topik C',h:{'MURID SATU':'T','MURID DUA':'H','MURID TIGA':'T'},tp:{'MURID DUA':6,'MURID TIGA':2}});
  assert.deepEqual((await ikutNama(C,'2027-01-14')).h,{'MURID TIGA':'H','MURID SATU':'T','MURID LIMA':'H'});ok('peranti dengan nama sama: tiada murid berganda, rekod digabung');

  // Tab data dipadam dalam Sheet: telefon menghantar semula semuanya
  const penuh=await data(Tel);buku={};await seg(Tel);await seg(Tel);await seg(Mac);await seg(Mac);assert.deepEqual(await data(Tel),penuh);await sama(Mac,Tel);assert(buku[KLS]);ok('Sheet dikosongkan: data dipulihkan daripada telefon');

  // Setahun penuh: 90 sesi melebihi lajur asal Sheet
  await Tel.evaluate(k=>{const r=baca('rekod'),m=baca('murid')[k];for(let i=0;i<90;i++)r[k][new Date(Date.UTC(2027,2,1+i)).toISOString().slice(0,10)]={k:1,topik:'T'+i,h:Object.fromEntries(m.map(x=>[x.id,'H'])),tp:{}};tulis('rekod',r)},KLS);
  await seg(Tel);assert.equal(await Tel.evaluate(()=>SH.ralat),'');assert(buku[KLS].o.sel[0].length>180);await seg(Mac);await sama(Mac,Tel);ok('sesi setahun muat dalam Sheet');

  // Kod salah, dan putuskan sambungan
  assert.equal(JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({kod:'salah',sejak:0})}}).t).ralat,'kod');
  assert(!JSON.parse(ctx.doPost({postData:{contents:JSON.stringify({kod:'TUKAR_KOD_INI',sejak:0})}}).t).ok);
  const n0=bil;await C.click('#sh-henti');await C.click('#sh-henti');assert.match(await C.textContent('#sh-status'),/peranti ini sahaja/);await C.evaluate(()=>segerak());assert.equal(bil,n0);assert((await data(C)).m[KLS].length===5);ok('kod salah ditolak; putus sambungan mengekalkan data');
  assert.deepEqual(ralat,[]);await br.close();srv.close();console.log('SEMUA LULUS')
})().catch(e=>{console.error(e);process.exit(1)});
