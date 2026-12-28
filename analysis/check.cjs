const fs=require('fs'),vm=require('vm'),path=require('path')
vm.runInNewContext(['models','tracks','engine'].map(n=>fs.readFileSync(path.join(__dirname,'../dist',n+'.js'),'utf8')).join('\n')+`
if(tracks.length!==62685||new Set(tracks.map(t=>t[0])).size!==tracks.length)throw Error('catalog')
lab.models.forEach((m,i)=>{
 const p=predict(lab.example.x,m)
 if(p.some((v,j)=>!Number.isFinite(v)||Math.abs(v-lab.example.probs[i][j])>1e-5))throw Error(m.kind)
})
for(let k=0;k<9;k++){
 const t=tracks[k],r=nearest(profile(t),t,k)
 if(r.length!==6||r.some(([u,d],j)=>u[0]===t[0]||u[3]!==k||!Number.isFinite(d)||j>0&&d<r[j-1][1])||new Set(r.map(([u])=>u[2].split(';')[0].toLowerCase())).size!==6)throw Error('recommendations')
}
`)
console.log('OK: 3 models, catalog and 9 filters')
