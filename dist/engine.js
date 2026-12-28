const labels=Object.keys(lab.groups)
function norm(a){
 return a.map((v,i)=>Math.max(-5,Math.min(5,((i===0?Math.log1p(v):[6,8,9].includes(i)?Math.sqrt(v):v)-lab.mean[i])/lab.std[i])))
}
function dense(x,w,b,relu=true){
 const r=b.slice()
 for(let i=0;i<x.length;i++)for(let j=0;j<b.length;j++)r[j]+=x[i]*w[i][j]
 return relu?r.map(t=>Math.max(t,0)):r
}
function predict(a,m){
 const w=m.weights,h=dense(norm(a),w[0],w[1]),u=dense(h,w[2],w[3])
 const v=u.map((t,i)=>m.kind==='Residual'?t+h[i]:m.kind==='Product'?t*(1+h[i]):t)
 const l=dense(v,w[4],w[5],false),max=Math.max(...l),exp=l.map(t=>Math.exp(t-max)),z=exp.reduce((a,b)=>a+b)
 return exp.map(t=>t/z)
}
const profile=t=>t.slice(5), vectors=tracks.map(t=>norm(profile(t)))
function nearest(a,seed,filter=-1){
 const q=norm(a),list=[]
 for(let i=0;i<tracks.length;i++){
  const t=tracks[i]
  if(t[0]===seed[0]||t[1].toLowerCase()===seed[1].toLowerCase()||filter>=0&&t[3]!==filter)continue
  let d=0
  for(let j=0;j<13;j++)d+=(vectors[i][j]-q[j])**2
  list.push([i,Math.sqrt(d/13)])
 }
 list.sort((a,b)=>a[1]-b[1])
 const found=new Set(),result=[]
 for(const [i,d] of list){
  const name=tracks[i][2].split(';')[0].toLowerCase()
  if(found.has(name))continue
  found.add(name);result.push([tracks[i],d])
  if(result.length===6)break
 }
 return result
}
