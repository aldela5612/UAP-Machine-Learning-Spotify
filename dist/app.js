const $=id=>document.getElementById(id),fmt=v=>(v*100).toFixed(2).replace('.',',')+'%',esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let seed,a,likes=[]
try{likes=JSON.parse(localStorage.nada||'[]')}catch{}
const fields=['Durasi (detik)','Danceability','Energi','Nada dasar','Loudness (dB)','Mode mayor','Speechiness','Akustik','Instrumental','Live','Valensi','Tempo (BPM)','Birama']
const order=[1,2,7,10,11,8,0,3,4,5,6,9,12]
const bounds=fields.map((_,i)=>[Math.min(...tracks.map(t=>t[i+5])),Math.max(...tracks.map(t=>t[i+5]))])
function art(t){
 const u=[...t[0]].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,0)
 return '<svg class="art" viewBox="0 0 200 200" aria-hidden="true"><rect width="200" height="200" fill="hsl('+u+',45%,22%)"/><circle cx="100" cy="82" r="61" fill="hsl('+((u+95)%360)+',100%,78%)"/>'+Array.from({length:52},(_,i)=>'<path d="M-5 '+(95+i*3)+' Q50 '+(10+i*5+u%30)+' 100 '+(107+i*2)+' T210 '+(74+i*3)+'" fill="none" stroke="hsl('+((u+i*2)%360)+',83%,'+(75-i*.65)+'%)" stroke-width="3"/>').join('')+'<text x="12" y="22" font-family="monospace" font-size="11" fill="white">NS / '+String(u).padStart(3,'0')+'</text></svg>'
}
function waves(){
 const c=document.querySelector('canvas'),w=c.width=c.clientWidth*2,h=c.height=c.clientHeight*2,g=c.getContext('2d')
 for(let n=0;n<95;n++){
  const p=n/94;g.beginPath()
  for(let i=0;i<=400;i++){
   let x=i/400
   let y=.56+.25*Math.sin(x*9+p*2.8)+.14*Math.cos(19*x-p*2)+.25*(p-.5)
   g.lineTo(w*x,y*h)
  }
  let grad=g.createLinearGradient(0,0,w,0)
  grad.addColorStop(0,'#ddafff25');grad.addColorStop(.53,'#eaaeff09');grad.addColorStop(.84,'hsla('+(252+p*115)+',100%,80%,.85)');grad.addColorStop(1,'#ffc4b895')
  g.strokeStyle=grad;g.lineWidth=1.45;g.stroke()
 }
}
new ResizeObserver(waves).observe($('hero'))
function go(page){
 ['studio','eval','info','library'].forEach(id=>$(id).hidden=id!==page)
 document.querySelectorAll('nav button,#saved').forEach((b,i)=>b.classList.toggle('on',['studio','eval','info','library'][i]===page))
 if(page==='library')library()
 window.scrollTo(0,0)
}
document.querySelectorAll('nav button,#saved').forEach((b,i)=>b.onclick=()=>go(['studio','eval','info','library'][i]))
function library(){
 $('count').textContent=likes.length
 $('save').textContent=likes.includes(seed[0])?'♥ Tersimpan':'♡ Simpan'
 const rows=likes.map(id=>tracks.find(t=>t[0]===id)).filter(Boolean)
 $('list').innerHTML=rows.map(t=>card(t)).join('')||'<p>Tekan ♡ di Studio untuk menyimpan lagu di perangkat ini.</p>'
}
function toggle(id){
 likes=likes.includes(id)?likes.filter(x=>x!==id):[id,...likes]
 try{localStorage.nada=JSON.stringify(likes)}catch{alert('Penyimpanan dibatasi browser. Lagu hanya disimpan sementara.')}
 library();recommend()
}
function card(t,d){
 const idx=tracks.indexOf(t)
 return '<div class="item"><button class="song" data-track="'+idx+'">'+art(t)+'<div><b>'+esc(t[1])+'</b><p>'+esc(t[2])+'</p><em>'+labels[t[3]]+(d==null?'':' · '+d.toFixed(3))+'</em></div></button><button class="heart" aria-label="Ubah simpan lagu" data-like="'+idx+'">'+(likes.includes(t[0])?'♥':'♡')+'</button></div>'
}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(b?.dataset.track!=null)choose(tracks[b.dataset.track])
 if(b?.dataset.like!=null)toggle(tracks[b.dataset.like][0])
 if(!e.target.closest('.search')||b)$('matches').hidden=true
}
const titles=tracks.map(t=>(t[1]+' '+t[2]).toLowerCase())
$('query').oninput=$('query').onfocus=()=>{
 const q=$('query').value.toLowerCase().trim(),ids=[]
 for(let i=0;i<titles.length&&ids.length<7;i++)if(titles[i].includes(q))ids.push(i)
 $('matches').innerHTML=ids.map(i=>'<button data-track="'+i+'">'+esc(tracks[i][1])+'<p>'+esc(tracks[i][2])+'</p></button>').join('')||'Lagu tidak ditemukan.'
 $('matches').hidden=false
}
$('query').onkeydown=e=>{if(e.key==='Escape')$('matches').hidden=true;if(e.key==='Enter')$('matches').querySelector('button')?.click()}
$('save').onclick=()=>toggle(seed[0])
$('shuffle').onclick=()=>choose(tracks[Math.floor(Math.random()*tracks.length)])
$('reset').onclick=()=>choose(seed)
$('model').selectedIndex=lab.winner
$('model').onchange=render
$('filter').innerHTML+=labels.map((l,i)=>'<option value="'+i+'">'+l+'</option>').join('')
$('filter').onchange=recommend
function recommend(){$('rec').innerHTML=nearest(a,seed,+$('filter').value).map(([t,d])=>card(t,d)).join('')}
function show(i){
 const v=a[i],s=$('s'+i)
 $('v'+i).textContent=i===0?Math.round(v/1000):[3,5,12].includes(i)?v:i===11||i===4?v.toFixed(1):v.toFixed(2)
 const stop=(v-s.min)/(s.max-s.min)*100
 s.style.background='linear-gradient(90deg,#bb9aff '+stop+'%,#373546 '+stop+'%)'
}
let timer
function choose(t){
 seed=t;a=profile(t);go('studio');$('query').value=''
 $('cover').innerHTML=art(t);$('song').textContent=t[1];$('artist').textContent=t[2].replaceAll(';',', ')
 $('spotify').href='https://open.spotify.com/track/'+encodeURIComponent(t[0])
 $('sliders').innerHTML=$('extra').innerHTML=''
 order.forEach((i,j)=>{
   const el=document.createElement('label'),step=[0,3,5,12].includes(i)?1:.000001
   el.innerHTML=fields[i]+'<span id="v'+i+'"></span><input type="range" min="'+bounds[i][0]+'" max="'+bounds[i][1]+'" step="'+step+'" value="'+a[i]+'" id="s'+i+'">'
   $(j<6?'sliders':'extra').append(el);show(i)
   $('s'+i).oninput=e=>{a[i]=+e.target.value;show(i);render();clearTimeout(timer);timer=setTimeout(recommend,150)}
 })
 render();recommend();library()
}
function render(){
 let m=lab.models[$('model').selectedIndex],p=predict(a,m),rank=p.map((v,i)=>i).sort((i,j)=>p[j]-p[i]),k=rank[0]
 $('status').textContent=a.some((v,i)=>v!==seed[5+i])?'SIMULASI AUDIO':'LAGU ACUAN'
 $('prediction').innerHTML='<div class="winner"><span>'+fmt(p[k])+'</span>'+labels[k]+'</div><p>Genre katalog · '+labels[seed[3]]+'</p>'+rank.slice(0,3).map(i=>'<div class="score"><span>'+fmt(p[i])+'</span>'+labels[i]+'</div><div class="meter"><div style="width:'+100*p[i]+'%"></div></div>').join('')
 const effects=a.map((_,i)=>{const b=a.slice();b[i]=lab.med[i];return [i,(p[k]-predict(b,m)[k])*100]}).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))
 $('explain').innerHTML='<p>Selisih skor '+labels[k]+' dibanding saat satu fitur diganti dengan median data latih, dalam poin persentase.</p>'+effects.slice(0,4).map(([i,v])=>'<div class="score"><span>'+(v>0?'+':'')+v.toFixed(2)+'</span>'+fields[i]+'</div>').join('')+'<p>Ini uji sensitivitas lokal. Selisih tidak menunjukkan hubungan sebab-akibat.</p>'
}
function table(header,rows){return '<table><tr>'+header.map(v=>'<th>'+v+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</table>'}
$('eval').innerHTML='<h1>Evaluasi model</h1><p>43.879 lagu latih · 9.403 validasi · 9.403 uji</p><article><h3>Perbandingan jaringan saraf</h3>'+table(['Model','Epoch terbaik','F1 makro validasi','Akurasi uji','F1 makro uji','Top 3 uji'],lab.models.map((m,i)=>[$('model').options[i].text,m.epoch,fmt(m.valid),fmt(m.report.accuracy),fmt(m.report['macro avg']['f1-score']),fmt(m.top3)]))+'<p>Product MLP dipilih melalui F1 makro validasi agar setiap genre memiliki bobot yang sama. MLP biasa sedikit unggul pada data uji. Selisih kecil pada satu pembagian data belum memastikan keunggulan yang konsisten.</p></article><article><h3>Kinerja per genre · Product MLP</h3>'+table(['Keluarga','Presisi','Recall','F1','Jumlah uji'],labels.map(l=>{const r=lab.models[lab.winner].report[l];return [l,fmt(r.precision),fmt(r.recall),fmt(r['f1-score']),r.support]}))+'<p>Jazz / Soul paling sulit dikenali. Fitur audio serupa dapat muncul pada genre berbeda. Top 3 berarti label acuan termasuk dalam tiga skor tertinggi. Angka ini mengukur klasifikasi, bukan kepuasan pendengar.</p></article>'
$('mapping').innerHTML=labels.map(l=>'<p><b>'+l+'</b> · '+lab.groups[l]+'</p>').join('')
choose(tracks[1])
