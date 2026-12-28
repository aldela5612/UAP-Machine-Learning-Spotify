"""Run from any directory. Source CSV is cached outside public assets."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
os.environ['OMP_NUM_THREADS']='1'
import numpy as np, pandas as pd, json, hashlib, urllib.request
from pathlib import Path
from sklearn.metrics import classification_report, confusion_matrix, f1_score, log_loss
from sklearn.model_selection import train_test_split
os.chdir(Path(__file__).resolve().parents[1])
path=Path('dataset.csv')
if not path.exists(): urllib.request.urlretrieve('https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset/resolve/main/dataset.csv',path)
raw=pd.read_csv(path)
groups={
'Elektronik':'ambient breakbeat chicago-house club dance deep-house detroit-techno drum-and-bass dubstep edm electro electronic hardstyle house idm j-dance minimal-techno progressive-house synth-pop techno trance trip-hop industrial',
'Rock':'alt-rock alternative emo garage goth grunge hard-rock indie j-rock psych-rock punk-rock punk rock-n-roll rock rockabilly',
'Metal':'black-metal death-metal grindcore hardcore heavy-metal metal metalcore',
'Pop':'cantopop indie-pop j-idol j-pop k-pop mandopop pop-film pop power-pop anime disney show-tunes',
'Folk / Country':'acoustic bluegrass country folk guitar honky-tonk singer-songwriter songwriter',
'Jazz / Soul':'blues disco funk gospel groove jazz r-n-b soul',
'Latin':'brazil forro latin latino mpb pagode reggaeton salsa samba sertanejo tango',
'Klasik / Instrumental':'classical new-age opera piano sleep study',
'Hip-hop / Reggae':'afrobeat dancehall dub hip-hop reggae ska'}
features='duration_ms danceability energy key loudness mode speechiness acousticness instrumentalness liveness valence tempo time_signature'.split()
lookup={v:k for k,g in groups.items() for v in g.split()}
d=raw.dropna(subset=features+['track_id','track_name','artists']).copy()
d['group']=d.track_genre.map(lookup)
d=d.dropna(subset=['group'])
n=len(d)
d=d[d.groupby('track_id').group.transform('nunique')==1].drop_duplicates('track_id')
# Avoid identical audio vectors leaking across sets, including reissues.
d=d.drop_duplicates(features).reset_index(drop=True)
print(n,len(d),d.group.value_counts(),flush=True)
labels=list(groups)
y=d.group.map(labels.index).to_numpy()
tr,temp=train_test_split(np.arange(len(y)),test_size=.30,stratify=y,random_state=42)
va,te=train_test_split(temp,test_size=.50,stratify=y[temp],random_state=42)
a=d[features].values.astype(float)
def transform(a):
    x=a.copy()
    x[:,0]=np.log1p(x[:,0])
    x[:,[6,8,9]]=np.sqrt(x[:,[6,8,9]])
    return x
x=transform(a)
mu=x[tr].mean(0);sd=x[tr].std(0)
x=np.clip((x-mu)/sd,-5,5).astype('f')

def forward(z,w,kind):
    h=np.maximum(z@w[0]+w[1],0)
    u=np.maximum(h@w[2]+w[3],0)
    v=u if kind=='MLP' else u+h if kind=='Residual' else u*(1+h)
    l=v@w[4]+w[5]
    p=np.exp(l-l.max(1,keepdims=True))
    return p/p.sum(1,keepdims=True),h,u,v

def fit(kind):
    rng=np.random.default_rng(42)
    w=[]
    for i,j in [(13,96),(96,96),(96,len(labels))]:
        w.extend([(rng.normal(size=(i,j))*np.sqrt(2/i)).astype('f'),np.zeros(j,'f')])
    m=[np.zeros_like(t) for t in w];s=[t.copy() for t in m]
    alpha=(len(tr)/len(labels)/np.bincount(y[tr]))**.5
    hist=[];step=0;best=-1
    for ep in range(1,36):
        order=rng.permutation(tr)
        for start in range(0,len(tr),256):
            idx=order[start:start+256];z=x[idx];t=y[idx]
            p,h,u,v=forward(z,w,kind)
            p[np.arange(len(t)),t]-=1
            p*=alpha[t,None]/len(t)
            dv=p@w[4].T
            du=(u>0)*dv*((1+h) if kind=='Product' else 1)
            dh=(h>0)*(du@w[2].T+(dv if kind=='Residual' else dv*u if kind=='Product' else 0))
            grad=[z.T@dh,dh.sum(0),h.T@du,du.sum(0),v.T@p,p.sum(0)]
            step+=1
            for k,g in enumerate(grad):
                m[k]=.9*m[k]+.1*g
                s[k]=.999*s[k]+.001*g*g
                w[k]-=.002*(1-.75*ep/35)*m[k]/(1-.9**step)/(np.sqrt(s[k]/(1-.999**step))+1e-8)
        pv=forward(x[va],w,kind)[0]
        score=f1_score(y[va],pv.argmax(1),average='macro')
        hist.append([ep,score,log_loss(y[va],pv.astype(float)/pv.astype(float).sum(1,keepdims=True))])
        if score>best:
            best=score;checkpoint=[b.copy() for b in w];epoch=ep
        if ep-epoch>=7:break
    print(kind,epoch,best,flush=True)
    return dict(kind=kind,epoch=epoch,valid=best,history=hist,weights=[b.tolist() for b in checkpoint])
models=[fit(k) for k in ['MLP','Residual','Product']]
winner=max(range(3),key=lambda i:models[i]['valid'])
for model in models:
    p=forward(x[te],[np.asarray(b) for b in model['weights']],model['kind'])[0]
    pred=p.argmax(1)
    model.update(report=classification_report(y[te],pred,target_names=labels,output_dict=True),matrix=confusion_matrix(y[te],pred).tolist(),top3=float((np.argsort(p)[:,-3:]==y[te,None]).any(1).mean()))
    print(model['kind'],model['report']['accuracy'],model['report']['macro avg'])
data=dict(groups=groups,features=features,mean=mu.tolist(),std=sd.tolist(),med=np.median(a[tr],axis=0).tolist(),sizes=list(map(len,[tr,va,te])),winner=winner,models=models,
          sourceHash=hashlib.sha256(path.read_bytes()).hexdigest(),counts=d.group.value_counts().to_dict(),raw=len(raw),mapped=n,
          example=dict(x=a[te[0]].tolist(),probs=[forward(x[te[:1]],[np.asarray(b) for b in r['weights']],r['kind'])[0][0].tolist() for r in models]))
Path('dist/models.js').write_text('const lab='+json.dumps(data,separators=(',',':'))+';')
# One searchable record per track. No audio files.
catalog=[[r.track_id,r.track_name,r.artists,int(y[i]),int(r.popularity),*a[i].tolist()] for i,r in enumerate(d.itertuples())]
catalog.sort(key=lambda t:-t[4])
Path('dist/tracks.js').write_text('const tracks='+json.dumps(catalog,ensure_ascii=False,separators=(',',':'))+';',encoding='utf8')
Path('analysis/results.json').write_text(json.dumps({**data,'models':[{k:v for k,v in r.items() if k!='weights'} for r in models]},indent=2))
