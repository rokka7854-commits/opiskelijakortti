'use strict';
const $=id=>document.getElementById(id), W=1080,H=1708, P={x:220,y:410,w:640,h:800};
const canvas=$('card'),ctx=canvas.getContext('2d');
let photo=null, photoBlob=null, rotation=0, editId=null, cards=[], db=null, busy=false, loadingPhoto=false, photoToken=0;
const logo=new Image();logo.src='logo.webp';
const imageReady=img=>img.decode();
const logoReady=imageReady(logo);
function status(s,error=false){$('status').textContent=s;$('status').className=error?'error':'';}
function values(){return {name:$('name').value.trim(),group:$('group').value.trim(),start:$('start').value,end:$('end').value};}
function date(s){const a=s.split('-');return a.length===3?`${+a[2]}.${+a[1]}.${a[0]}`:'';}
function study(v){return v.start&&v.end?`${date(v.start)}–${date(v.end)}`:'Opiskeluoikeuden kesto';}
function fitText(text,y,size,maxWidth,maxLines=2,weight='600'){
 let lines=[];
 for(let s=size;s>=24;s--){ctx.font=`${weight} ${s}px Arial`;lines=[];let current='';
 for(const word of text.split(/\s+/)){const trial=current?current+' '+word:word;if(ctx.measureText(trial).width<=maxWidth){current=trial;}else{if(current)lines.push(current);current=word;}}
 if(current)lines.push(current);
 if(lines.length<=maxLines&&lines.every(l=>ctx.measureText(l).width<=maxWidth)){lines.forEach((l,i)=>ctx.fillText(l,W/2,y+i*s*1.16));return;}}
 // Fallback for exceptionally long unbroken text: scale to fit, never clip.
 ctx.font=`${weight} 24px Arial`;ctx.fillText(text,W/2,y,maxWidth);
}
function rotatedPhoto(){if(!photo)return null;const c=document.createElement('canvas'),sw=photo.naturalWidth,sh=photo.naturalHeight;c.width=rotation%180?sh:sw;c.height=rotation%180?sw:sh;const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(rotation*Math.PI/180);x.drawImage(photo,-sw/2,-sh/2);return c;}
let rotated=null;
function cropGeometry(){const z=+$('zoom').value,s=Math.max(P.w/rotated.width,P.h/rotated.height)*z;return {dw:rotated.width*s,dh:rotated.height*s};}
function draw(){const v=values();ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);if(logo.complete&&logo.naturalWidth)ctx.drawImage(logo,360,68,360,210);
 ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#080808';fitText('OPISKELIJAKORTTI',310,68,960,1,'700');
 if(rotated){const {dw,dh}=cropGeometry();ctx.save();ctx.beginPath();ctx.rect(P.x,P.y,P.w,P.h);ctx.clip();ctx.drawImage(rotated,P.x-(dw-P.w)*+$('panX').value,P.y-(dh-P.h)*+$('panY').value,dw,dh);ctx.restore();}
 else{ctx.fillStyle='#eef2f7';ctx.fillRect(P.x,P.y,P.w,P.h);ctx.fillStyle='#c2cede';ctx.beginPath();ctx.arc(W/2,710,100,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.ellipse(W/2,1040,190,170,0,Math.PI,Math.PI*2);ctx.fill();}
 ctx.fillStyle='#080808';fitText(v.name||'Opiskelijan nimi',1240,66,960,2,'700');fitText(v.group||'Ryhmän nimi',1414,58,950,2,'500');fitText(study(v),1550,56,950,1,'500');}
function valid(){if(loadingPhoto){status('Odota kuvan latautumista.',true);return false;}if(!$('form').reportValidity())return false;const v=values();if(!v.name||!v.group){status('Täytä opiskelijan nimi ja ryhmä.',true);return false;}if(v.end<v.start){status('Päättymispäivä ei voi olla ennen alkamispäivää.',true);return false;}if(!photo){status('Ota tai valitse opiskelijan kuva.',true);return false;}return true;}
function dbAction(store,mode,fn){return new Promise((resolve,reject)=>{if(!db)return reject(new Error('Tallennus ei ole käytettävissä.'));const tx=db.transaction(store,mode);let req;try{req=fn(tx.objectStore(store));}catch(e){reject(e);return;}tx.oncomplete=()=>resolve(req?.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Tallennus keskeytyi.'));});}
const prefs=()=>{if(db)dbAction('settings','readwrite',s=>s.put({id:'group',group:$('group').value,start:$('start').value,end:$('end').value})).catch(()=>status('Ryhmätietojen tallennus epäonnistui.',true));};
function newStudent(){photoToken++;loadingPhoto=false;photo=rotated=photoBlob=null;rotation=0;editId=null;$('name').value='';$('camera').value='';$('photo').value='';$('zoom').value=1;$('panX').value=$('panY').value=.5;$('cropControls').hidden=true;$('save').textContent='Lisää kortti erään';canvas.style.touchAction='pan-y';draw();}
$('new').onclick=()=>{if(photo||$('name').value){if(!confirm('Tyhjennetäänkö tämän opiskelijan nimi ja kuva? Ryhmän tiedot säilyvät.'))return;}newStudent();status('Valmis seuraavan opiskelijan tietoja varten.');$('name').focus();};
async function readPhoto(file){if(!file)return;const token=++photoToken;loadingPhoto=true;status('Kuvaa ladataan…');let url;try{url=URL.createObjectURL(file);const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);c.getContext('2d').drawImage(img,0,0,c.width,c.height);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.95));const normalized=new Image();const local=URL.createObjectURL(blob);try{normalized.src=local;await normalized.decode();}finally{URL.revokeObjectURL(local);}if(token!==photoToken)return;photo=normalized;photoBlob=blob;rotation=0;rotated=rotatedPhoto();$('zoom').value=1;$('panX').value=$('panY').value=.5;$('cropControls').hidden=false;canvas.style.touchAction='none';draw();status('Kuva lisätty. Säädä tarvittaessa rajausta.');}catch(e){if(token===photoToken)status('Kuvaa ei voitu avata. Valitse JPEG-, PNG- tai WebP-kuva.',true);}finally{if(url)URL.revokeObjectURL(url);if(token===photoToken)loadingPhoto=false;}}
for(const id of ['camera','photo'])$(id).onchange=e=>readPhoto(e.target.files[0]);
for(const id of ['name','group','start','end','zoom','panX','panY'])$(id).oninput=()=>{draw();if(['group','start','end'].includes(id))prefs();};
$('rotate').onclick=()=>{rotation=(rotation+90)%360;rotated=rotatedPhoto();$('panX').value=$('panY').value=.5;draw();};
let drag=null;canvas.onpointerdown=e=>{if(!rotated)return;const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height;if(x<P.x||x>P.x+P.w||y<P.y||y>P.y+P.h)return;drag={x:e.clientX,y:e.clientY,px:+$('panX').value,py:+$('panY').value,scale:W/b.width};canvas.setPointerCapture(e.pointerId);};
canvas.onpointermove=e=>{if(!drag)return;const {dw,dh}=cropGeometry();$('panX').value=dw>P.w?Math.max(0,Math.min(1,drag.px-(e.clientX-drag.x)*drag.scale/(dw-P.w))):.5;$('panY').value=dh>P.h?Math.max(0,Math.min(1,drag.py-(e.clientY-drag.y)*drag.scale/(dh-P.h))):.5;draw();};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function crc32(data){let c=0xffffffff;for(const b of data)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
async function jpg(){await logoReady;draw();return jpegWithSize(canvas);}
// Preserve the print size in the JPEG JFIF header: 508 dpi = 20 pixels/mm.
async function jpegWithSize(surface){
 const blob=await new Promise(resolve=>surface.toBlob(resolve,'image/jpeg',.98));
 if(!blob)throw new Error('JPG-kuvan luonti epäonnistui.');
 const bytes=new Uint8Array(await blob.arrayBuffer());
 if(bytes[0]!==0xff||bytes[1]!==0xd8)throw new Error('Selain ei pystynyt luomaan JPG-kuvaa.');
 let p=2;
 while(p+4<=bytes.length&&bytes[p]===0xff){
  const marker=bytes[p+1];if(marker===0xda||marker===0xd9)break;
  const length=(bytes[p+2]<<8)|bytes[p+3];if(length<2||p+2+length>bytes.length)break;
  if(marker===0xe0&&length>=16&&bytes[p+4]===0x4a&&bytes[p+5]===0x46&&bytes[p+6]===0x49&&bytes[p+7]===0x46&&bytes[p+8]===0){
   bytes[p+11]=1;bytes[p+12]=bytes[p+14]=1;bytes[p+13]=bytes[p+15]=252;
   return new Blob([bytes],{type:'image/jpeg'});
  }
  p+=2+length;
 }
 const jfif=new Uint8Array([0xff,0xe0,0,16,0x4a,0x46,0x49,0x46,0,1,1,1,1,252,1,252,0,0]);
 return new Blob([bytes.slice(0,2),jfif,bytes.slice(2)],{type:'image/jpeg'});
}
// Old batches remain stored intact; convert their PNG cards when exporting.
async function cardJpeg(card){
 if(card.blob.type==='image/jpeg')return card.blob;
 const img=new Image(),url=URL.createObjectURL(card.blob);
 try{img.src=url;await img.decode();const c=document.createElement('canvas');c.width=W;c.height=H;
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(img,0,0,W,H);return await jpegWithSize(c);
 }finally{URL.revokeObjectURL(url);}
}
function filename(v,index=''){const clean=s=>s.normalize('NFKC').replace(/[^\p{L}\p{N}_-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,65)||'kortti';return `${index?index+'_':''}${clean(v.group)}_${clean(v.name)}.jpg`;}
function download(blob,name){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function locked(fn){return async(...args)=>{if(busy)return;busy=true;const controls=[...document.querySelectorAll('button,input')],disabled=controls.map(c=>c.disabled);controls.forEach(c=>c.disabled=true);try{await fn(...args);}catch(e){status(e.message||'Toiminto epäonnistui. Yritä uudelleen.',true);}finally{controls.forEach((c,i)=>c.disabled=disabled[i]);busy=false;updateExportButtons();$('clear').disabled=!cards.length;}};}
$('download').onclick=()=>{if(!valid())return;locked(async()=>{download(await jpg(),filename(values()));status('JPG-kuva ladattu.');})();};
$('form').onsubmit=e=>{e.preventDefault();if(!valid())return;locked(async()=>{const v=values(),existing=editId,record={...v,id:editId||crypto.randomUUID(),created:Date.now(),blob:await jpg(),photoBlob,rotation,zoom:$('zoom').value,panX:$('panX').value,panY:$('panY').value};await dbAction('cards','readwrite',s=>s.put(record));if(existing)cards=cards.filter(c=>c.id!==existing);cards.push(record);renderList();newStudent();status(existing?'Kortin muutokset tallennettu.':`${v.name}: kortti lisätty erään. Voit lisätä seuraavan opiskelijan.`);$('name').focus();})();};
let thumbs=[];
function renderList(){prepareExports();thumbs.forEach(URL.revokeObjectURL);thumbs=[];$('list').replaceChildren();$('count').textContent=cards.length;$('empty').hidden=!!cards.length;$('clear').disabled=!cards.length;for(const card of cards){const item=document.createElement('article');item.className='saved-card';const img=document.createElement('img'),url=URL.createObjectURL(card.blob);thumbs.push(url);img.src=url;img.alt='';const info=document.createElement('div');info.className='saved-info';const title=document.createElement('strong');title.textContent=card.name;const meta=document.createElement('p');meta.textContent=card.group;const dates=document.createElement('p');dates.textContent=study(card);info.append(title,meta,dates);for(const [label,action]of [['Muokkaa',()=>edit(card)],['JPG',async()=>download(await cardJpeg(card),filename(card))],['Poista',async()=>{if(!confirm(`Poistetaanko kortti: ${card.name}?`))return;await dbAction('cards','readwrite',s=>s.delete(card.id));cards=cards.filter(c=>c.id!==card.id);if(editId===card.id)newStudent();renderList();status('Kortti poistettu.');}]]){const btn=document.createElement('button');btn.className='quiet'+(label==='Poista'?' danger':'');btn.textContent=label;btn.onclick=locked(action);info.append(btn);}item.append(img,info);$('list').append(item);}}
async function edit(card){if(photo||$('name').value){if(!confirm('Avataanko tallennettu kortti? Keskeneräiset opiskelijatiedot korvataan.'))return;}photoToken++;for(const id of ['name','group','start','end'])$(id).value=card[id];const img=new Image(),url=URL.createObjectURL(card.photoBlob);try{img.src=url;await img.decode();}finally{URL.revokeObjectURL(url);}photo=img;photoBlob=card.photoBlob;rotation=card.rotation;rotated=rotatedPhoto();for(const id of ['zoom','panX','panY'])$(id).value=card[id];editId=card.id;$('cropControls').hidden=false;$('save').textContent='Tallenna muutokset';canvas.style.touchAction='none';draw();prefs();status('Muokataan tallennettua korttia.');window.scrollTo({top:0,behavior:'smooth'});}
function makeZip(files){const local=[],central=[];let offset=0;const enc=new TextEncoder();for(const file of files){const name=enc.encode(file.name),data=file.data,crc=crc32(data),h=new Uint8Array(30+name.length),d=new DataView(h.buffer);d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(6,0x800,true);d.setUint16(12,0x21,true);d.setUint32(14,crc,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,name.length,true);h.set(name,30);local.push(h,data);const c=new Uint8Array(46+name.length),v=new DataView(c.buffer);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(8,0x800,true);v.setUint16(14,0x21,true);v.setUint32(16,crc,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,name.length,true);v.setUint32(42,offset,true);c.set(name,46);central.push(c);offset+=h.length+data.length;}
 const size=central.reduce((a,b)=>a+b.length,0),e=new Uint8Array(22),v=new DataView(e.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);return new Blob([...local,...central,e],{type:'application/zip'});}
// Crop the saved print image: this also supports cards saved before photo exports were added.
async function portraitJpeg(card){
 const img=new Image(),url=URL.createObjectURL(card.blob);
 try{img.src=url;await img.decode();const c=document.createElement('canvas');c.width=P.w;c.height=P.h;
 c.getContext('2d').drawImage(img,P.x,P.y,P.w,P.h,0,0,P.w,P.h);return await jpegWithSize(c);
 }finally{URL.revokeObjectURL(url);}
}
function portraitFilename(name,used){
 let base=name.normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_').trim().replace(/[. ]+$/g,'').slice(0,100).replace(/[. ]+$/g,'')||'Opiskelija';
 if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(base))base='_'+base;
 let candidate=base+'.jpg',n=2;
 while(used.has(candidate.toLocaleLowerCase('fi')))candidate=base+' ('+(n++)+').jpg';
 used.add(candidate.toLocaleLowerCase('fi'));return candidate;
}
async function buildExports(snapshot){
 if(!snapshot.length)throw new Error('Lisää ensin vähintään yksi kortti erään.');
 const files=[],images=[],used=new Set();
 for(let i=0;i<snapshot.length;i++){
  const card=snapshot[i];
  const cardImage=await cardJpeg(card);
  files.push({name:'Kortit/'+filename(card,String(i+1).padStart(3,'0')),data:new Uint8Array(await cardImage.arrayBuffer())});
  const portrait=await portraitJpeg(card),portraitName=portraitFilename(card.name,used);
  files.push({name:'Kuvat/'+portraitName,data:new Uint8Array(await portrait.arrayBuffer())});
  images.push(new File([cardImage],'Kortti_'+filename(card,String(i+1).padStart(3,'0')),{type:'image/jpeg'}),new File([portrait],portraitName,{type:'image/jpeg'}));
 }
 files.push({name:'Tulostusohje.txt',data:new TextEncoder().encode(
  'OPISKELIJAKORTTI\r\n\r\n'+
  'Kortit/: valmiit opiskelijakortit, leveys 54 mm, korkeus 85,4 mm (pysty).\r\n'+
  'Korttien JPG: 1080 x 1708 pikseliä, 508 ppi (20 000 pikseliä/metri).\r\n'+
  'Kuvat/: opiskelijoiden valokuvat opiskelijan nimellä, 640 x 800 pikseliä, 32 x 40 mm, 508 ppi.\r\n'+
  'Valokuvissa on täsmälleen sama rajaus ja kierto kuin tallennetuissa korteissa, ilman logoa ja tekstejä.\r\n'+
  'Samannimisten opiskelijoiden kuvat erotetaan numerolla, esim. Maija Meikäläinen (2).jpg.\r\n'+
  'Tiedostonimissä kielletyt merkit korvataan alaviivalla.\r\n\r\n'+
  'Sijoita korttikuva koko kortin alueelle. Tarkista mitat ohjelmassa: kaikki ohjelmat eivät lue JPG-kuvan fyysisiä mittoja. Tee koetulostus ennen koko erää. Valkoinen pohja ulottuu kuvan reunoihin; harmaata reunusta tai pyöristettyjä kulmia ei ole tulostuskuvassa.\r\n')});
 return {zip:new File([makeZip(files)],'Opiskelijakortit_'+new Date().toISOString().slice(0,10)+'.zip',{type:'application/zip'}),images};
}
// Prepare files when the saved batch changes, never between the tap and navigator.share.
let preparedExport=null,exportVersion=0,sharing=false;
function updateExportButtons(){
 for(const id of ['zip','shareZip','shareImages'])$(id).disabled=busy||sharing||!preparedExport;
}
function shareStatus(message){$('shareStatus').textContent=message;}
async function prepareExports(){
 const version=++exportVersion,snapshot=cards.slice();preparedExport=null;updateExportButtons();
 if(!snapshot.length){shareStatus('');return;}
 shareStatus('Valmistellaan kortteja ja kuvia jakamista varten…');
 try{
  const result=await buildExports(snapshot);
  if(version!==exportVersion)return;
  preparedExport=result;
  shareStatus('Valmis. Jaa ZIP jakaa koko paketin. Jaa kuvat jakaa kortit ja opiskelijakuvat JPG-tiedostoina.');
 }catch(e){if(version===exportVersion)shareStatus('Tiedostojen valmistelu epäonnistui. Yritä uudelleen avaamalla sovellus uudelleen.');}
 finally{if(version===exportVersion)updateExportButtons();}
}
function canShareFiles(files){try{return !!(navigator.share&&navigator.canShare?.({files}));}catch{return false;}}
$('zip').onclick=()=>{
 if(busy||sharing||!preparedExport)return;
 download(preparedExport.zip,preparedExport.zip.name);shareStatus('ZIP-paketti ladattu. Mukana ovat kortit ja opiskelijakuvat.');
};
async function shareExport(kind){
 if(busy||sharing||!preparedExport)return;
 const files=kind==='zip'?[preparedExport.zip]:preparedExport.images;
 if(!canShareFiles(files)){
  if(kind==='zip'){
   download(preparedExport.zip,preparedExport.zip.name);
   shareStatus('Tämä selain ei tue ZIP-tiedoston suoraa jakoa. ZIP ladattiin laitteelle. Jaa se Tiedostot- tai Lataukset-sovelluksesta, tai valitse Jaa kuvat.');
  }else shareStatus('Selain ei voi jakaa tämän erän kuvia suoraan. Lataa ZIP ja jaa paketti laitteesi Tiedostot- tai Lataukset-sovelluksesta.');
  return;
 }
 sharing=true;updateExportButtons();
 try{
  // Invoke immediately in the click handler, just like LogPT's report sharing.
  await navigator.share({title:'Opiskelijakortit',files});
  shareStatus('Jako avattu. Viimeistele lähetys tai tallennus valitsemassasi sovelluksessa.');
 }catch(e){
  shareStatus(e?.name==='AbortError'?'Jakaminen peruttiin tai sopivaa jakosovellusta ei löytynyt. Voit yrittää uudelleen.':'Jakaminen ei onnistunut. '+(kind==='zip'?'Kokeile Jaa kuvat -painiketta tai lataa ZIP ja jaa se tiedostosovelluksesta.':'Lataa ZIP ja jaa se tiedostosovelluksesta.'));
 }finally{sharing=false;updateExportButtons();}
}
$('shareZip').onclick=()=>shareExport('zip');
$('shareImages').onclick=()=>shareExport('images');
$('clear').onclick=locked(async()=>{if(!confirm(`Poistetaanko kaikki ${cards.length} tallennettua korttia tältä laitteelta? Varmista, että olet ladannut tarvitsemasi kortit.`))return;await dbAction('cards','readwrite',s=>s.clear());cards=[];if(editId)newStudent();renderList();status('Korttierä poistettu. Ryhmän tiedot säilyvät.');});
async function init(){try{await logoReady;}catch{status('Logon lataus epäonnistui. Lataa sivu uudelleen.',true);}try{db=await new Promise((resolve,reject)=>{const r=indexedDB.open('tts-opiskelijakortti',1);r.onupgradeneeded=()=>{r.result.createObjectStore('cards',{keyPath:'id'});r.result.createObjectStore('settings',{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});const pref=await dbAction('settings','readonly',s=>s.get('group'));if(pref)for(const id of ['group','start','end'])$(id).value=pref[id]||'';cards=await dbAction('cards','readonly',s=>s.getAll());cards.sort((a,b)=>a.created-b.created);renderList();}catch{status('Selaimen paikallinen tallennus ei ole käytettävissä. Voit ladata yksittäiset kortit JPG-tiedostoina.',true);$('save').disabled=true;}draw();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});}
init();

