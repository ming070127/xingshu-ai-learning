"""Build offline, independently runnable NumPy and library practice examples."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
REG = json.loads((ROOT / "learning-registry.json").read_text(encoding="utf-8"))
COMMON = '''import json
import math
import numpy as np

seed = 13
# Parameters below may be replaced by the webpage export.
P = json.loads(__PARAMETERS__)

def rng(seed):
    state = seed & 0xffffffff
    def random():
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xffffffff
        t = ((state ^ (state >> 15)) * (state | 1)) & 0xffffffff
        t = (t ^ ((t + ((t ^ (t >> 7)) * (t | 61))) & 0xffffffff)) & 0xffffffff
        return ((t ^ (t >> 14)) & 0xffffffff) / 4294967296
    return random

def normal(r):
    return math.sqrt(-2 * math.log(max(1e-12, r()))) * math.cos(2 * math.pi * r())

def regression_data():
    r = rng(seed)
    x = np.linspace(-2, 2, 48)
    y = np.array([.95 * v + .35 + normal(r) * P.get('noise', .35) for v in x])
    return x, y

def classification_data():
    r = rng(seed); rows = []; labels = []
    for i in range(100):
        x, y = (r() * 2 - 1) * 2.3, (r() * 2 - 1) * 2.3
        shape = P.get('shape', 'wave')
        label = int(x*x+y*y > 2.1) if shape == 'rings' else int(x*y > 0) if shape == 'xor' else int(y > math.sin(1.7*x))
        if r() < P.get('noise', .05): label = 1-label
        rows.append([x, y]); labels.append(label)
    X, y = np.array(rows), np.array(labels)
    train = np.arange(100) % 4 != 0
    return X, y, train

def cluster_data(spatial=False):
    r = rng(seed)
    centers = [[-1.4,-.7,-1],[1.2,.8,-.5],[.1,-.3,1.5]] if spatial else [[-1.45,-.65],[1.1,-.9],[.05,1.2]]
    return np.array([[v + normal(r)*P.get('spread',.4) for v in centers[i%3]] for i in range(75)])

def pca_data():
    r=rng(seed); angle=math.radians(P.get('angle',35)); c,s=math.cos(angle),math.sin(angle); rows=[]
    for _ in range(80):
        a,b,d=normal(r)*1.3,normal(r)*P.get('minor',.35),normal(r)*P.get('minor',.35)*.5
        x,y=c*a-s*b,s*a+c*b
        rows.append([x+.2,.8*y-.6*d-.1,.6*y+.8*d+.15])
    return np.array(rows)

def sigmoid(x): return 1/(1+np.exp(-np.clip(x,-40,40)))

def stump(X,y,depth=3,min_leaf=2,random=None):
    node={'value':int(np.mean(y)>.5)}
    if depth == 0 or len(y)<2*min_leaf or np.all(y==y[0]): return node
    best=None
    for f in ([int(random.integers(X.shape[1]))] if random is not None else range(X.shape[1])):
        values=np.unique(X[:,f])
        for t in (values[1:]+values[:-1])/2:
            left=X[:,f]<t
            if min(left.sum(),(~left).sum())<min_leaf: continue
            cost=sum(len(a)*2*np.mean(a)*(1-np.mean(a)) for a in [y[left],y[~left]])/len(y)
            if best is None or cost<best[0]: best=(cost,f,t,left)
    if best is None: return node
    _,f,t,left=best
    node.update(f=f,t=t,left=stump(X[left],y[left],depth-1,min_leaf,random),right=stump(X[~left],y[~left],depth-1,min_leaf,random))
    return node

def tree_predict(node,X):
    def one(x):
        q=node
        while 'f' in q: q=q['left'] if x[q['f']]<q['t'] else q['right']
        return q['value']
    return np.array([one(x) for x in X])

def sample_query(): return np.array([.25,.35])

'''

CASES = {}
def add(key, numpy, library, note="NumPy与库代码使用同一组输入；求解器、默认停止条件和随机初始化可不同，不承诺逐步相等。", backend="scikit-learn / PyTorch"):
    CASES[key] = {"numpy": numpy.strip()+"\n", "library": library.strip()+"\n", "note": note, "backend": backend}

add('regression', '''x, y = regression_data()
w, b = P.get('startW', -1.2), P.get('startB', 1.4)
eta, lam = P.get('eta', .08), P.get('lambda', 0)
for _ in range(180):
    prediction = w * x + b
    error = prediction - y
    gw = np.mean(2 * x * error) + 2 * lam * w
    gb = np.mean(2 * error)
    w, b = w - eta * gw, b - eta * gb
print({'w':float(w), 'b':float(b), 'loss':float(np.mean((w*x+b-y)**2)+lam*w*w)})''', '''from sklearn.linear_model import Ridge
x,y=regression_data()
# sklearn minimizes sum(error^2)+alpha*w^2; webpage uses mean(error^2)+lambda*w^2.
model=Ridge(alpha=len(x)*P.get('lambda',0)).fit(x[:,None],y)
print({'w':model.coef_.tolist(),'b':float(model.intercept_)})''')
add('optim', '''c,s=np.cos(.48),np.sin(.48); curvature=P.get('curvature',8)
H=np.array([[c*c+curvature*s*s,(1-curvature)*c*s],[(1-curvature)*c*s,s*s+curvature*c*c]])
theta=np.array([P.get('startX',-2.8),P.get('startY',2.4)]); optimum=np.array([1.2,-.65])
for _ in range(30):
    gradient = H @ (theta - optimum)
    theta = theta - P.get('eta',.12)*gradient
print({'GD_theta':theta.tolist(),'loss':float(.5*(theta-optimum)@H@(theta-optimum))})''','''import torch
theta=torch.tensor([P.get('startX',-2.8),P.get('startY',2.4)],dtype=torch.float64,requires_grad=True)
c,s=math.cos(.48),math.sin(.48); a=P.get('curvature',8)
H=torch.tensor([[c*c+a*s*s,(1-a)*c*s],[(1-a)*c*s,s*s+a*c*c]],dtype=torch.float64)
optimum=torch.tensor([1.2,-.65],dtype=torch.float64)
optimizer=torch.optim.Adam([theta],lr=P.get('eta',.12),betas=(.9,.99))
for _ in range(30):
    optimizer.zero_grad(); d=theta-optimum; loss=.5*d@H@d; loss.backward(); optimizer.step()
print({'Adam_theta':theta.detach().tolist()})''',"NumPy最小示例演示GD；PyTorch示例演示Adam，不是网页八种优化器的逐步完全复刻。")
add('kmeans', '''X=cluster_data(True); k=int(P.get('k',3)); r=rng(seed)
centers=[X[int(r()*len(X))].copy()]
while len(centers)<k:
    d=((X[:,None]-np.array(centers))**2).sum(axis=2).min(axis=1)
    centers.append(X[int(r()*len(X)) if P.get('init')=='random' else d.argmax()].copy())
centers=np.array(centers)
for _ in range(20):
    distances = ((X[:, None] - centers) ** 2).sum(axis=2)
    labels = distances.argmin(axis=1)
    centers = np.array([X[labels == j].mean(axis=0) if np.any(labels==j) else centers[j] for j in range(k)])
print({'centers':centers.tolist(),'SSE':float(((X-centers[labels])**2).sum())})''', '''from sklearn.cluster import KMeans
X=cluster_data(True)
m=KMeans(n_clusters=int(P.get('k',3)),random_state=13,n_init=10).fit(X)
print({'centers':m.cluster_centers_.tolist(),'SSE':float(m.inertia_)})''')
add('pca','''X=pca_data(); mean=X.mean(axis=0)
centered = X - X.mean(axis=0)
covariance=centered.T@centered/(len(X)-1)
values, vectors = np.linalg.eigh(covariance)
k=int(P.get('dims',2)); components=vectors[:,np.argsort(values)[::-1][:k]]
scores=centered@components
reconstruction = scores @ components.T + mean
print({'eigenvalues':np.sort(values)[::-1].tolist(),'MSE':float(np.mean(((X-reconstruction)**2).sum(axis=1)))})''','''from sklearn.decomposition import PCA
X=pca_data(); m=PCA(n_components=int(P.get('dims',2))).fit(X)
reconstruction=m.inverse_transform(m.transform(X))
print({'eigenvalues':m.explained_variance_.tolist(),'MSE':float(np.mean(((X-reconstruction)**2).sum(axis=1)))})''')
add('knn','''X,y,train=classification_data(); q=sample_query(); k=int(P.get('k',5))
d=np.abs(X[train]-q).sum(axis=1) if P.get('metric')=='manhattan' else np.linalg.norm(X[train]-q,axis=1)
indices=np.argsort(d,kind='stable')[:k]; votes=np.bincount(y[train][indices],minlength=2)
print({'equal_weight_prediction':int(votes.argmax()),'votes':votes.tolist()})''','''from sklearn.neighbors import KNeighborsClassifier
X,y,train=classification_data(); m=KNeighborsClassifier(n_neighbors=int(P.get('k',5)),metric=P.get('metric','euclidean'),weights='distance' if P.get('weighted')=='yes' else 'uniform').fit(X[train],y[train])
print({'prediction':int(m.predict(sample_query()[None])[0]),'test_accuracy':float(m.score(X[~train],y[~train]))})''',"NumPy段演示等权投票；库段还支持距离倒数加权。票比不是校准概率。")
for key in ['logreg','svm']:
    add(key,'''X,y,train=classification_data(); X,y=X[train],y[train]
Z=np.column_stack([X,np.ones(len(X))]); w=np.zeros(3)
for _ in range(300):
    z=Z@w
    error=sigmoid(z)-y if LAB=='logreg' else np.where((2*y-1)*z<1,-(2*y-1),0)
    gradient=Z.T@error/len(y)+P.get('lambda',.1)*np.r_[w[:2],0]
    w-=P.get('eta',.1)*gradient
print({'weights':w.tolist(),'train_accuracy':float(np.mean((Z@w>0)==y))})''','''from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
X,y,train=classification_data(); lam=max(P.get('lambda',.1),1e-6)
m=LogisticRegression(C=1/(train.sum()*lam),max_iter=500) if LAB=='logreg' else LinearSVC(C=1/(train.sum()*lam),loss='hinge',max_iter=5000,random_state=13)
m.fit(X[train],y[train]); print({'test_accuracy':float(m.score(X[~train],y[~train]))})''')
add('naivebayes','''X,y,train=classification_data(); X,y=X[train],y[train]; q=sample_query()
scores=[]
for k in range(2):
    a=X[y==k]; mu=a.mean(axis=0); var=a.var(axis=0)+P.get('smooth',.05)
    scores.append(np.log(len(a)/len(X))-.5*np.sum(np.log(2*np.pi*var)+(q-mu)**2/var))
scores=np.array(scores); prob=np.exp(scores-scores.max()); prob/=prob.sum()
print({'posterior':prob.tolist()})''','''from sklearn.naive_bayes import GaussianNB
X,y,train=classification_data(); m=GaussianNB(var_smoothing=0).fit(X[train],y[train]); m.var_+=P.get('smooth',.05)
print({'posterior':m.predict_proba(sample_query()[None]).tolist()})''')
for key in ['tree','bagging','forest']:
    add(key,'''X,y,train=classification_data(); r=np.random.default_rng(seed)
trees=[]
for _ in range(1 if LAB=='tree' else int(P.get('trees',7))):
    ids=np.arange(train.sum()) if LAB=='tree' else r.integers(train.sum(),size=train.sum())
    trees.append(stump(X[train][ids],y[train][ids],int(P.get('depth',3)),int(P.get('minLeaf',2)),r if LAB=='forest' else None))
prediction=(np.mean([tree_predict(t,X[~train]) for t in trees],axis=0)>.5).astype(int)
print({'test_accuracy':float(np.mean(prediction==y[~train])),'trees':len(trees)})''','''from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import BaggingClassifier,RandomForestClassifier
X,y,train=classification_data(); base=DecisionTreeClassifier(max_depth=int(P.get('depth',3)),min_samples_leaf=int(P.get('minLeaf',2)),random_state=13)
m=base if LAB=='tree' else BaggingClassifier(estimator=base,n_estimators=int(P.get('trees',7)),random_state=13) if LAB=='bagging' else RandomForestClassifier(n_estimators=int(P.get('trees',7)),max_depth=int(P.get('depth',3)),min_samples_leaf=2,max_features=1,random_state=13)
m.fit(X[train],y[train]); print({'test_accuracy':float(m.score(X[~train],y[~train]))})''')
add('dbscan','''X=cluster_data(); eps=P.get('eps',.45); minimum=int(P.get('minPts',5)); labels=np.full(len(X),-2); cluster=0
neighbors=[np.flatnonzero(np.linalg.norm(X-x,axis=1)<=eps).tolist() for x in X]
for i in range(len(X)):
    if labels[i]!=-2: continue
    if len(neighbors[i])<minimum: labels[i]=-1; continue
    labels[i]=cluster; queue=list(neighbors[i]); seen=set(queue)
    for j in queue:
        if labels[j]==-1: labels[j]=cluster
        if labels[j]!=-2: continue
        labels[j]=cluster
        if len(neighbors[j])>=minimum:
            for k in neighbors[j]:
                if k not in seen: seen.add(k); queue.append(k)
    cluster+=1
print({'clusters':cluster,'noise':int((labels==-1).sum())})''','''from sklearn.cluster import DBSCAN
X=cluster_data(); m=DBSCAN(eps=P.get('eps',.45),min_samples=int(P.get('minPts',5))).fit(X)
print({'labels':m.labels_.tolist()})''')
add('hierarchical','''X=cluster_data()[:24]; groups=[[i] for i in range(len(X))]
while len(groups)>int(P.get('k',3)):
    best=None
    for i in range(len(groups)):
        for j in range(i+1,len(groups)):
            distances=np.linalg.norm(X[groups[i]][:,None]-X[groups[j]],axis=2)
            d=distances.min() if P.get('linkage')=='single' else distances.max()
            if best is None or d<best[0]: best=(d,i,j)
    _,i,j=best; groups[i]+=groups[j]; groups.pop(j)
print({'groups':groups})''','''from sklearn.cluster import AgglomerativeClustering
X=cluster_data()[:24]; m=AgglomerativeClustering(n_clusters=int(P.get('k',3)),linkage=P.get('linkage','complete')).fit(X)
print({'labels':m.labels_.tolist()})''')
add('gmm','''r=rng(seed); x=np.array([(-1.1 if i%2 else 1.4)+normal(r)*(.45 if i%2 else .7) for i in range(70)])
means=np.array([-1.3,1.3]); variance=np.ones(2)*P.get('variance',1); weights=np.ones(2)/2
for _ in range(30):
    density=np.exp(-.5*(x[:,None]-means)**2/variance)/np.sqrt(2*np.pi*variance)*weights
    responsibility=density/density.sum(axis=1,keepdims=True); counts=responsibility.sum(axis=0)
    means=(responsibility*x[:,None]).sum(axis=0)/counts
    variance=np.maximum(.015,(responsibility*(x[:,None]-means)**2).sum(axis=0)/counts); weights=counts/len(x)
print({'means':means.tolist(),'variance':variance.tolist(),'weights':weights.tolist()})''','''from sklearn.mixture import GaussianMixture
r=rng(seed); X=np.array([(-1.1 if i%2 else 1.4)+normal(r)*(.45 if i%2 else .7) for i in range(70)])[:,None]
m=GaussianMixture(n_components=2,covariance_type='diag',random_state=13,max_iter=100).fit(X)
print({'means':m.means_.tolist(),'weights':m.weights_.tolist()})''')
add('mlp','''X=np.array([[-1,-1],[-1,1],[1,-1],[1,1.]]); y=np.array([0,1,1,0.]); r=np.random.default_rng(seed); H=int(P.get('hidden',5))
W=r.normal(0,.5,(2,H)); b=np.zeros(H); V=r.normal(0,.5,H); c=0.
for _ in range(1200):
    hidden=np.tanh(X@W+b); prediction=sigmoid(hidden@V+c); e=(prediction-y)/len(y)
    delta=e[:,None]*V*(1-hidden**2); gW=X.T@delta; gb=delta.sum(axis=0); gV=hidden.T@e; gc=e.sum()
    W-=P.get('eta',.35)*gW; b-=P.get('eta',.35)*gb; V-=P.get('eta',.35)*gV; c-=P.get('eta',.35)*gc
print({'probabilities':sigmoid(np.tanh(X@W+b)@V+c).tolist()})''','''import torch
torch.manual_seed(seed); X=torch.tensor([[-1.,-1.],[-1.,1.],[1.,-1.],[1.,1.]]); y=torch.tensor([[0.],[1.],[1.],[0.]])
m=torch.nn.Sequential(torch.nn.Linear(2,int(P.get('hidden',5))),torch.nn.Tanh(),torch.nn.Linear(int(P.get('hidden',5)),1))
optimizer=torch.optim.SGD(m.parameters(),lr=P.get('eta',.35))
for _ in range(1200):
    optimizer.zero_grad(); loss=torch.nn.functional.binary_cross_entropy_with_logits(m(X),y); loss.backward(); optimizer.step()
print({'probabilities':m(X).sigmoid().detach().flatten().tolist()})''',"同为2→H→1的XOR训练；此Python示例的初始权重生成规则不同于网页，不承诺逐步轨迹相等。")
add('attention','''query=np.array([P.get('qx',1),P.get('qy',.5)]); keys=np.array([[1,.2],[-.4,1.1],[.8,-.8],[-1,-.5]]); values=np.array([[1,.1],[.2,1],[-.8,.7],[.6,-1.]])
temperature=P.get('temperature',1)
scores = (keys @ query) / np.sqrt(2) / temperature
if P.get('causal')=='on': scores[np.arange(4)>int(P.get('index',3))]=-np.inf
weights = np.exp(scores - np.max(scores)); weights/=weights.sum()
output = weights @ values
print({'scores':scores.tolist(),'weights':weights.tolist(),'output':output.tolist()})''','''import torch
q=torch.tensor([P.get('qx',1),P.get('qy',.5)]); k=torch.tensor([[1.,.2],[-.4,1.1],[.8,-.8],[-1.,-.5]]); v=torch.tensor([[1.,.1],[.2,1.],[-.8,.7],[.6,-1.]])
scores=k@q/math.sqrt(2)/P.get('temperature',1)
if P.get('causal')=='on': scores[torch.arange(4)>int(P.get('index',3))]=-torch.inf
w=scores.softmax(0); print({'weights':w.tolist(),'output':(w@v).tolist()})''')
add('activation','''x=np.linspace(-3,3,13); z=x+P.get('bias',0)
y=np.maximum(0,z) if P.get('fn')=='relu' else np.tanh(z) if P.get('fn')=='tanh' else sigmoid(z)
print({'x':x.tolist(),'activation_at_x2_zero':y.tolist()})''','''import torch
x=torch.linspace(-3,3,13)+P.get('bias',0)
y=x.relu() if P.get('fn')=='relu' else x.tanh() if P.get('fn')=='tanh' else x.sigmoid()
print({'activation_at_x2_zero':y.tolist()})''')
add('convolution','''X=np.zeros((7,7)); X[:,3:]=1
filters={'edge':[[-1,0,1]]*3,'blur':np.ones((3,3))/9,'sharpen':[[0,-1,0],[-1,5,-1],[0,-1,0]]}; K=np.array(filters[P.get('kernel','edge')]); stride=int(P.get('stride',1))
Y=np.array([[np.sum(X[i:i+3,j:j+3]*K) for j in range(0,5,stride)] for i in range(0,5,stride)])
pool=np.max if P.get('pool')=='max' else np.mean
Z=np.array([[pool(Y[i:i+2,j:j+2]) for j in range(0,Y.shape[1]-1,2)] for i in range(0,Y.shape[0]-1,2)])
print({'convolution':Y.tolist(),'pool':Z.tolist()})''','''import torch
X=torch.zeros(1,1,7,7); X[:,:,:,3:]=1
filters={'edge':[[-1,0,1]]*3,'blur':(np.ones((3,3))/9).tolist(),'sharpen':[[0,-1,0],[-1,5,-1],[0,-1,0]]}
K=torch.tensor(filters[P.get('kernel','edge')],dtype=torch.float32)[None,None]
Y=torch.nn.functional.conv2d(X,K,stride=int(P.get('stride',1)))
Z=torch.nn.functional.max_pool2d(Y,2) if P.get('pool')=='max' else torch.nn.functional.avg_pool2d(Y,2)
print({'convolution':Y.flatten().tolist(),'pool':Z.flatten().tolist()})''')
add('lasso','''x,y=regression_data(); w,b=-1.2,1.4; alpha=P.get('alpha',.8); ratio=P.get('ratio',1); eta=P.get('eta',.08)
for _ in range(200):
    e=w*x+b-y; gw=np.mean(2*x*e)+alpha*(1-ratio)*w; gb=np.mean(2*e)
    u=w-eta*gw; w=np.sign(u)*max(0,abs(u)-eta*alpha*ratio); b-=eta*gb
print({'w':float(w),'b':float(b)})''','''from sklearn.linear_model import ElasticNet
x,y=regression_data(); alpha=P.get('alpha',.8); ratio=P.get('ratio',1)
# sklearn: MSE/2 + alpha*l1_ratio*|w| + alpha*(1-l1_ratio)*w^2/2.
# Dividing the entire webpage objective by two gives alpha_sk=alpha/2, l1_ratio=ratio.
from sklearn.linear_model import Ridge, LinearRegression
m=LinearRegression() if alpha==0 else Ridge(alpha=len(x)*alpha/2) if ratio==0 else ElasticNet(alpha=alpha/2,l1_ratio=ratio,max_iter=5000,tol=1e-10)
m.fit(x[:,None],y)
print({'w':m.coef_.tolist(),'b':float(m.intercept_)})''')
add('boost','''X,y,train=classification_data(); X,y=X[train],y[train].astype(float); prediction=np.full(len(y),y.mean()); rate=P.get('rate',.15)
for _ in range(30):
    residual=y-prediction; best=None
    for f in range(2):
        values=np.unique(X[:,f])
        for threshold in (values[1:]+values[:-1])/2:
            left=X[:,f]<threshold
            if min(left.sum(),(~left).sum())<2: continue
            fit=np.where(left,residual[left].mean(),residual[~left].mean()); cost=np.mean((fit-residual)**2)
            if best is None or cost<best[0]: best=(cost,fit)
    prediction+=rate*best[1]
print({'train_MSE':float(np.mean((prediction-y)**2))})''','''from sklearn.ensemble import GradientBoostingRegressor
X,y,train=classification_data(); m=GradientBoostingRegressor(loss='squared_error',n_estimators=30,max_depth=1,min_samples_leaf=2,learning_rate=P.get('rate',.15),random_state=13).fit(X[train],y[train])
print({'test_MSE':float(np.mean((m.predict(X[~train])-y[~train])**2))})''')
add('gp','''r=rng(seed); x=np.linspace(-2,2,9); y=np.array([math.sin(v*1.7)+normal(r)*.12 for v in x]); q=np.linspace(-3,3,7)
kernel=lambda a,b:np.exp(-.5*((a[:,None]-b)/P.get('length',.7))**2)
K=kernel(x,x)+(P.get('noise',.12)**2+1e-8)*np.eye(len(x)); k=kernel(q,x)
mean=k@np.linalg.solve(K,y); var=1-np.sum(k*np.linalg.solve(K,k.T).T,axis=1)
print({'mean':mean.tolist(),'latent_variance':var.tolist()})''','''from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF
r=rng(seed); x=np.linspace(-2,2,9); y=np.array([math.sin(v*1.7)+normal(r)*.12 for v in x])
m=GaussianProcessRegressor(kernel=RBF(P.get('length',.7)),alpha=P.get('noise',.12)**2+1e-8,optimizer=None).fit(x[:,None],y)
mean,std=m.predict(np.linspace(-3,3,7)[:,None],return_std=True); print({'mean':mean.tolist(),'latent_variance':(std**2).tolist()})''')
add('matrixfactor','''R=np.array([[5,4,1,0],[4,5,0,1],[1,0,5,4],[0,1,4,5.]])
r=np.random.default_rng(seed); rank=int(P.get('rank',2)); U=r.random((4,rank))*.3; V=r.random((4,rank))*.3; eta=P.get('eta',.025)
for _ in range(300):
    for i,j in np.argwhere(R!=0):
        e=U[i]@V[j]-R[i,j]; a,b=U[i].copy(),V[j].copy(); U[i]-=eta*(e*b+.01*a); V[j]-=eta*(e*a+.01*b)
print({'prediction':(U@V.T).tolist(),'observed_MSE':float(np.mean(((U@V.T-R)[R!=0])**2))})''','''import torch
torch.manual_seed(seed); R=torch.tensor([[5.,4,1,0],[4.,5,0,1],[1.,0,5,4],[0.,1,4,5]]); mask=R!=0; rank=int(P.get('rank',2))
U=torch.nn.Parameter(torch.rand(4,rank)*.3); V=torch.nn.Parameter(torch.rand(4,rank)*.3); opt=torch.optim.Adam([U,V],lr=.03)
for _ in range(300):
    opt.zero_grad(); loss=((U@V.T-R)[mask]**2).mean()+.001*(U.square().sum()+V.square().sum()); loss.backward(); opt.step()
print({'prediction':(U@V.T).detach().tolist()})''')
add('gcn','''edges=[(0,1),(0,2),(1,2),(2,3),(3,4),(4,5)]; A=np.eye(6)
for i,j in edges: A[i,j]=A[j,i]=1
d=A.sum(axis=1); normalized=A/np.sqrt(d[:,None]*d[None,:]); X=np.array([1,1,0,0,-1,-1.])
for _ in range(int(P.get('layers',1))): X=normalized@X
print({'features':X.tolist()})''','''import torch
A=torch.eye(6)
for i,j in [(0,1),(0,2),(1,2),(2,3),(3,4),(4,5)]: A[i,j]=A[j,i]=1
d=A.sum(1); S=A/torch.sqrt(d[:,None]*d[None,:]); X=torch.tensor([1.,1,0,0,-1,-1])
for _ in range(int(P.get('layers',1))): X=S@X
print({'features':X.tolist()})''',"固定W=1的归一化图传播，不是GCN训练。")
add('ctc','''import itertools
blank=P.get('blank',.25); base=np.array([[.1,.75,.15],[.5,.4,.1],[.1,.2,.7]])
prob=np.column_stack([np.full(3,blank),base[:,1:]*(1-blank)/(1-base[:,0,None])]); outputs={}
for path in itertools.product(range(3),repeat=3):
    text=[]; previous=-1
    for token in path:
        if token!=previous and token: text.append('AB'[token-1])
        previous=token
    text=''.join(text); outputs[text]=outputs.get(text,0)+np.prod([prob[t,v] for t,v in enumerate(path)])
print({'probability_AB':float(outputs['AB']),'total':float(sum(outputs.values()))})''','''import torch
blank=P.get('blank',.25); base=torch.tensor([[.1,.75,.15],[.5,.4,.1],[.1,.2,.7]],dtype=torch.float64)
prob=torch.cat([torch.full((3,1),blank,dtype=torch.float64),base[:,1:]*(1-blank)/(1-base[:,0,None])],dim=1)
loss=torch.nn.functional.ctc_loss(prob.log()[:,None,:],torch.tensor([1,2]),torch.tensor([3]),torch.tensor([2]),blank=0,reduction='sum')
print({'probability_AB':float((-loss).exp())})''')
add('arima','''r=rng(seed); values=[.8]
for _ in range(34): values.append(P.get('phi',.7)*values[-1]+normal(r)*P.get('noise',.2))
x=np.array(values); mean=x.mean(); z=x-mean; phi=z[1:]@z[:-1]/(z[:-1]@z[:-1]); forecast=[]; current=x[-1]
for _ in range(12): current=mean+phi*(current-mean); forecast.append(float(current))
print({'AR1_phi':float(phi),'forecast':forecast})''','''# No statsmodels is installed in the verified environment. numpy.linalg provides an OLS reference instead.
r=rng(seed); values=[.8]
for _ in range(34): values.append(P.get('phi',.7)*values[-1]+normal(r)*P.get('noise',.2))
x=np.array(values); z=x-x.mean(); coefficient=np.linalg.lstsq(z[:-1,None],z[1:],rcond=None)[0]
print({'AR1_centered_OLS_phi':coefficient.tolist(),'scope':'ARIMA(1,0,0) only; no differencing or MA terms'})''',"只实现AR(1)特例。参考使用NumPy线性代数库；未假定本机存在statsmodels。",backend="NumPy linalg参考")
add('bayes','''prior=P.get('prior',.05); sensitivity=P.get('sensitivity',.95); specificity=P.get('specificity',.95)
tp=prior*sensitivity; fp=(1-prior)*(1-specificity)
print({'posterior':tp/(tp+fp),'note':'Hypothetical teaching data, not clinical guidance.'})''','''import torch
prior=torch.tensor(P.get('prior',.05),dtype=torch.float64); tp=prior*P.get('sensitivity',.95); fp=(1-prior)*(1-P.get('specificity',.95))
print({'posterior':float(tp/(tp+fp))})''')
add('information','''p=np.array([P.get('p',.7),1-P.get('p',.7)]); q=np.array([P.get('q',.4),1-P.get('q',.4)])
H=-np.sum(p*np.log(p)); CE=-np.sum(p*np.log(q)); KL=np.sum(p*np.log(p/q))
print({'entropy':float(H),'cross_entropy':float(CE),'KL':float(KL)})''','''import torch
p=torch.tensor([P.get('p',.7),1-P.get('p',.7)],dtype=torch.float64); q=torch.tensor([P.get('q',.4),1-P.get('q',.4)],dtype=torch.float64)
print({'KL':float(torch.nn.functional.kl_div(q.log(),p,reduction='sum'))})''')
add('sampling','''r=rng(seed); X=np.array([[r()*2-1,r()*2-1] for _ in range(int(P.get('n',500)))])
estimate=4*np.mean((X**2).sum(axis=1)<=1)
print({'pi_estimate':float(estimate),'absolute_error':float(abs(estimate-np.pi))})''','''import torch
torch.manual_seed(seed); X=torch.rand(int(P.get('n',500)),2)*2-1
estimate=4*(X.square().sum(1)<=1).double().mean(); print({'pi_estimate':float(estimate)})''',"各库的随机数流不同，同种子不保证不同框架逐点相同；蒙特卡洛误差不保证单次单调。")
add('decoding','''logits=np.array([3,2.4,1.9,1.2,.6,.1,-.5,-1.]); p=np.exp((logits-logits.max())/P.get('temperature',1)); p/=p.sum()
keep=[]; total=0
for i in range(int(P.get('k',8))):
    if total>=P.get('p',1) and keep: break
    keep.append(i); total+=p[i]
output=np.where(np.isin(np.arange(8),keep),p/total,0)
print({'probabilities':output.tolist(),'sum':float(output.sum())})''','''import torch
p=(torch.tensor([3.,2.4,1.9,1.2,.6,.1,-.5,-1])/P.get('temperature',1)).softmax(0)
allowed=torch.arange(8)<int(P.get('k',8)); cumulative=p.cumsum(0)-p; allowed &= cumulative<P.get('p',1)
p=torch.where(allowed,p,0); p/=p.sum(); print({'probabilities':p.tolist()})''')
add('diffusion','''r=rng(seed); x0=np.array([1.8,0,0.]); epsilon=np.array([normal(r) for _ in range(3)]); abar=(1-P.get('beta',.03))**P.get('time',35)
xt=np.sqrt(abar)*x0+np.sqrt(1-abar)*epsilon
print({'alpha_bar':abar,'noisy_sample':xt.tolist(),'scope':'forward marginal only'})''','''import torch
torch.manual_seed(seed); x0=torch.tensor([1.8,0.,0.]); abar=(1-P.get('beta',.03))**P.get('time',35)
xt=math.sqrt(abar)*x0+math.sqrt(1-abar)*torch.randn_like(x0)
print({'noisy_sample':xt.tolist(),'scope':'no trained reverse model'})''')
for key in ['rnn','lstm','gru']:
    code='''h=0.; cell=0.; rows=[]
for t in range(20):
    x=P.get('amplitude',1)*(math.sin(t*.8) if t<6 else 1 if t==11 else 0); old=h; w=P.get('weight',.8); b=P.get('bias',.5)
    if LAB=='rnn': h=float(np.tanh(.7*x+w*old+b))
    elif LAB=='lstm':
        f=float(sigmoid(w*old+b)); i=float(sigmoid(.7*x)); g=np.tanh(x+w*old); o=float(sigmoid(.7*x+.4*old+.2)); cell=f*cell+i*g; h=float(o*np.tanh(cell))
    else:
        z=float(sigmoid(.7*x+w*old+b)); r=float(sigmoid(-.5*x+w*old)); h=float(z*old+(1-z)*np.tanh(.7*x+w*r*old))
    rows.append(h)
print({'hidden_states':rows,'scope':'fixed scalar gates, no training'})'''
    torchcode=code.replace('h=0.; cell=0.; rows=[]','import torch\nh=torch.tensor(0.,dtype=torch.float64); cell=torch.tensor(0.,dtype=torch.float64); rows=[]').replace('old=h;','old=h;').replace('float(np.tanh(.7*x+w*old+b))','torch.tanh(.7*x+w*old+b)').replace('float(sigmoid(', 'torch.sigmoid(torch.as_tensor(').replace('w*old+b));','w*old+b,dtype=torch.float64));').replace('.7*x));','.7*x,dtype=torch.float64));').replace('.7*x+.4*old+.2));','.7*x+.4*old+.2,dtype=torch.float64));').replace('-.5*x+w*old));','-.5*x+w*old,dtype=torch.float64));').replace('np.tanh(x+w*old)','torch.tanh(torch.as_tensor(x+w*old))').replace('float(o*np.tanh(cell))','o*torch.tanh(cell)').replace('float(z*old+(1-z)*np.tanh(.7*x+w*r*old))','z*old+(1-z)*torch.tanh(.7*x+w*r*old)').replace('rows.append(h)','rows.append(float(h))')
    add(key,code,torchcode,"固定标量门控的NumPy/PyTorch计算，非完整网络训练。")
add('reparameterization','''r=rng(seed); mu=np.array([P.get('mu',.6),0]); logvar=np.array([P.get('logvar',-.8),0]); epsilon=np.array([normal(r),normal(r)])
z=mu+np.exp(logvar/2)*epsilon; kl=.5*np.sum(mu**2+np.exp(logvar)-1-logvar)
print({'sample':z.tolist(),'KL':float(kl),'scope':'no encoder or decoder training'})''','''import torch
torch.manual_seed(seed); mu=torch.tensor([P.get('mu',.6),0.]); logvar=torch.tensor([P.get('logvar',-.8),0.]); z=mu+(logvar/2).exp()*torch.randn(2)
kl=.5*(mu.square()+logvar.exp()-1-logvar).sum(); print({'sample':z.tolist(),'KL':float(kl)})''')
add('normalization','''X=np.array([[1,2,3],[2,4,7],[-1,1,2],[3,3,5.]])
axis=1 if P.get('mode')=='layer' else 0
Y=P.get('gamma',1)*(X-X.mean(axis=axis,keepdims=True))/np.sqrt(X.var(axis=axis,keepdims=True)+1e-5)+P.get('beta',0)
print({'normalized':Y.tolist()})''','''import torch
X=torch.tensor([[1.,2,3],[2.,4,7],[-1.,1,2],[3.,3,5]],dtype=torch.float64)
if P.get('mode')=='layer': Y=torch.nn.functional.layer_norm(X,(3,),eps=1e-5)
else: Y=torch.nn.functional.batch_norm(X,None,None,training=True,eps=1e-5)
print({'normalized':(Y*P.get('gamma',1)+P.get('beta',0)).tolist()})''')
add('dropout','''r=rng(seed); x=np.arange(12)*.1+.3; rate=P.get('rate',.4); training=P.get('training')=='on'
mask=np.array([r()>=rate for _ in x]); y=x*mask/(1-rate) if training else x
print({'output':y.tolist(),'mean':float(y.mean())})''','''import torch
torch.manual_seed(seed); x=torch.arange(12,dtype=torch.float64)*.1+.3
y=torch.nn.functional.dropout(x,p=P.get('rate',.4),training=P.get('training')=='on'); print({'output':y.tolist()})''')
add('quantization','''x=np.sin(np.arange(12)*.7)*1.8; qmax=2**(int(P.get('bits',4))-1)-1; scale=P.get('range',1.5)/qmax
q=np.clip(np.floor(x/scale+.5),-qmax,qmax); reconstruction=q*scale
print({'codes':q.tolist(),'MSE':float(np.mean((x-reconstruction)**2))})''','''import torch
x=torch.sin(torch.arange(12)*.7)*1.8; qmax=2**(int(P.get('bits',4))-1)-1; scale=P.get('range',1.5)/qmax
output=torch.fake_quantize_per_tensor_affine(x,scale,0,-qmax,qmax)
print({'reconstruction':output.tolist()})''',"网页JS Math.round与某些库的半整数舍入约定可能不同；避免将边界舍入差误当算法错误。")
add('position','''positions=np.arange(20)[:,None]; dimensions=np.arange(8)[None,:]; angle=positions/P.get('base',1000)**(2*np.floor(dimensions/2)/8)
pe=np.where(dimensions%2==0,np.sin(angle),np.cos(angle)); print({'selected_encoding':pe[int(P.get('pos',7))].tolist()})''','''import torch
positions=torch.arange(20)[:,None]; dimensions=torch.arange(8)[None,:]; angle=positions/P.get('base',1000)**(2*(dimensions//2)/8)
pe=torch.where(dimensions%2==0,torch.sin(angle),torch.cos(angle)); print({'selected_encoding':pe[int(P.get('pos',7))].tolist()})''')
add('lora','''rank=int(P.get('rank',1)); A=np.array([[.7,-.3],[.2,.9]])[:rank]; B=np.array([[.4,.1],[-.3,.6],[.8,-.2]])[:,:rank]; W0=np.array([[1,.2],[-.3,.7],[.4,-.6]])
delta=P.get('alpha',1)/rank*(B@A); x=np.array([P.get('input',1),.5]); print({'delta':delta.tolist(),'output':((W0+delta)@x).tolist()})''','''import torch
rank=int(P.get('rank',1)); A=torch.tensor([[.7,-.3],[.2,.9]])[:rank]; B=torch.tensor([[.4,.1],[-.3,.6],[.8,-.2]])[:,:rank]; W0=torch.tensor([[1.,.2],[-.3,.7],[.4,-.6]])
x=torch.tensor([P.get('input',1),.5]); print({'output':((W0+P.get('alpha',1)/rank*B@A)@x).tolist(),'scope':'forward low-rank update only'})''')
for key in ['xgb','lightgbm']:
    add(key,'''x=np.array([-2,-1.7,-1.1,-.7,-.2,.15,.5,.9,1.3,1.8]); y=np.array([0,0,0,1,0,1,1,1,1,1]); g=.5-y; h=np.full(10,.25); lam=P.get('lambda',1); gamma=P.get('gamma',0)
thresholds=np.linspace(-2,1.8,int(P.get('bins',5))+1)[1:-1] if LAB=='lightgbm' else (x[1:]+x[:-1])/2
rows=[]
for threshold in thresholds:
    left=x<threshold; GL=g[left].sum(); HL=h[left].sum(); GR=g[~left].sum(); HR=h[~left].sum()
    gain=.5*(GL**2/(HL+lam)+GR**2/(HR+lam)-g.sum()**2/(h.sum()+lam))-gamma
    rows.append([float(threshold),float(gain)])
print({'one_split_candidates':rows,'scope':'gain mechanism, not full training'})''','''x=np.array([-2,-1.7,-1.1,-.7,-.2,.15,.5,.9,1.3,1.8])[:,None]; y=np.array([0,0,0,1,0,1,1,1,1,1])
if LAB=='xgb':
    from xgboost import XGBClassifier
    m=XGBClassifier(n_estimators=1,max_depth=1,reg_lambda=P.get('lambda',1),gamma=P.get('gamma',0),base_score=.5,n_jobs=1)
else:
    from lightgbm import LGBMClassifier
    m=LGBMClassifier(n_estimators=1,num_leaves=2,max_bin=int(P.get('bins',5)),min_child_samples=1,min_data_in_bin=1,reg_lambda=P.get('lambda',1),verbosity=-1,n_jobs=1)
m.fit(x,y); print({'training_predictions':m.predict_proba(x)[:,1].tolist(),'note':'library defaults may choose a different split'})''',"手算一个候选分裂机制，并运行真实库的一棵浅树；库默认约束/初始分数/分桶不保证与机制页逐项相同。")
add('dqn','''target=P.get('reward',.5)+P.get('gamma',.9)*(1-P.get('terminal',0))*P.get('target',.8)
error=P.get('current',.2)-target; print({'target':target,'loss':error**2/2,'gradient_currentQ':error,'scope':'one TD target, no DQN training'})''','''import torch
q=torch.tensor(P.get('current',.2),requires_grad=True); target_q=torch.tensor(P.get('target',.8),requires_grad=True)
target=P.get('reward',.5)+P.get('gamma',.9)*(1-P.get('terminal',0))*target_q.detach()
loss=.5*(q-target)**2; loss.backward(); print({'gradient_currentQ':float(q.grad),'targetQ_has_gradient':target_q.grad is not None})''')
add('ppo','''ratio=P.get('ratio',1); advantage=P.get('advantage',.7); eps=P.get('epsilon',.2)
objective=min(ratio*advantage,np.clip(ratio,1-eps,1+eps)*advantage)
print({'clipped_objective':float(objective),'scope':'single-sample surrogate, no PPO training'})''','''import torch
ratio=torch.tensor(float(P.get('ratio',1)),requires_grad=True); advantage=P.get('advantage',.7); eps=P.get('epsilon',.2)
objective=torch.minimum(ratio*advantage,ratio.clamp(1-eps,1+eps)*advantage); (-objective).backward(); print({'objective':float(objective.detach()),'loss_gradient_ratio':float(ratio.grad)})''')
for key in ['ddpg','sac']:
    add(key,'''theta=-1.; mu=-1.; logstd=-.6; eta=P.get('eta',.08); alpha=P.get('entropy',.2)
for _ in range(150):
    if LAB=='ddpg':
        action=np.tanh(theta); theta+=eta*(-2*(action-.7))*(1-action**2); mu=np.tanh(theta)
    else:
        mu+=eta*(-2*(mu-.7)); logstd+=eta*(-2*np.exp(2*logstd)+alpha)
print({'mean_action':float(mu),'sigma':float(np.exp(logstd)),'scope':'analytic oracle Q mechanism, no full actor-critic'})''','''import torch
theta=torch.tensor(-1.,requires_grad=True); logstd=torch.tensor(-.6,requires_grad=True); optimizer=torch.optim.SGD([theta,logstd],lr=P.get('eta',.08))
for _ in range(150):
    optimizer.zero_grad()
    if LAB=='ddpg': objective=-(theta.tanh()-.7)**2
    else: objective=-(theta-.7)**2-logstd.exp()**2+P.get('entropy',.2)*(logstd+.5*math.log(2*math.pi*math.e))
    (-objective).backward(); optimizer.step()
print({'mean_action':float(theta.tanh().detach()) if LAB=='ddpg' else float(theta.detach()),'scope':'differentiable objective mechanism only'})''')
add('pg','''r=rng(seed); theta=0.
for _ in range(500):
    p=float(sigmoid(theta)); a=int(r()<p); reward=(.75 if a else .25)+normal(r)*.1
    theta+=P.get('eta',.2)*(reward-.5)*(a-p)
print({'P_action1':float(sigmoid(theta)),'scope':'one-state REINFORCE bandit'})''','''import torch
torch.manual_seed(seed); theta=torch.tensor(0.,requires_grad=True); optimizer=torch.optim.SGD([theta],lr=P.get('eta',.2))
for _ in range(500):
    dist=torch.distributions.Bernoulli(logits=theta); action=dist.sample(); reward=(.75 if action.item() else .25)+torch.randn(()).item()*.1
    optimizer.zero_grad(); loss=-(reward-.5)*dist.log_prob(action); loss.backward(); optimizer.step()
print({'P_action1':float(theta.detach().sigmoid())})''')
for key in ['qlearn','sarsa','td','dp']:
    if key=='td':
        code='''r=rng(seed); V=np.zeros(5)
for _ in range(500):
    state=2
    for t in range(200):
        next_state=state+(-1 if r()<.5 else 1); done=next_state in [0,4]; reward=float(next_state==4)
        V[state]+=P.get('alpha',.15)*(reward+(0 if done else P.get('gamma',1)*V[next_state])-V[state]); state=next_state
        if done: break
print({'values':V.tolist(),'scope':'random-walk TD(0)'})'''
    elif key=='dp':
        code='''V=np.zeros(25); moves=[(-1,0),(0,1),(1,0),(0,-1)]
for _ in range(80):
    old=V.copy()
    for state in range(25):
        if state in [12,24]: continue
        values=[]
        for action in range(4):
            value=0
            for a,prob in [((action-1)%4,P.get('slip',.1)/2),(action,1-P.get('slip',.1)),((action+1)%4,P.get('slip',.1)/2)]:
                dr,dc=moves[a]; j=max(0,min(4,state//5+dr))*5+max(0,min(4,state%5+dc)); reward=1 if j==24 else -1 if j==12 else -.03
                value+=prob*(reward+(0 if j in [12,24] else P.get('gamma',.95)*old[j]))
            values.append(value)
        V[state]=max(values)
print({'values':V.tolist()})'''
    else:
        code='''r=rng(seed); Q=np.zeros((25,4)); moves=[(-1,0),(0,1),(1,0),(0,-1)]
def choose(s): return int(r()*4) if r()<P.get('epsilon',.2) else int(Q[s].argmax())
for _ in range(200):
    state=0; action=choose(state)
    for t in range(100):
        dr,dc=moves[action]; j=max(0,min(4,state//5+dr))*5+max(0,min(4,state%5+dc)); reward=1 if j==24 else -1 if j==12 else -.03; done=j in [12,24]; next_action=choose(j)
        bootstrap=Q[j,next_action] if LAB=='sarsa' else Q[j].max()
        Q[state,action]+=P.get('alpha',.25)*(reward+(0 if done else .95*bootstrap)-Q[state,action]); state,action=j,next_action
        if done: break
print({'start_Q':Q[0].tolist(),'greedy_policy':Q.argmax(axis=1).tolist()})'''
    add(key,code,code,"标准数值实现，无需额外强化学习框架；库参考使用NumPy数组运算，未假称sklearn有对应RL估计器。",backend="NumPy参考（无统一sklearn估计器）")
add('astar','''import heapq
walls={8,14,20,22,23,26}; frontier=[(10,0)]; cost={0:0}; parent={}; visited=[]
while frontier:
    _,s=heapq.heappop(frontier)
    if s in visited: continue
    visited.append(s)
    if s==35: break
    for j in [s-6,s+6,s-1,s+1]:
        if j<0 or j>=36 or abs(j//6-s//6)+abs(j%6-s%6)!=1 or j in walls: continue
        g=cost[s]+1
        if g<cost.get(j,float('inf')):
            cost[j]=g; parent[j]=s; heapq.heappush(frontier,(g+10-j//6-j%6,j))
path=[]; current=35
while current is not None: path.insert(0,current); current=parent.get(current)
print({'path':path,'distance':cost[35]})''','''# Independent reference: BFS is optimal for unit-cost edges.
from collections import deque
walls={8,14,20,22,23,26}; queue=deque([(0,0)]); seen={0}
while queue:
    s,d=queue.popleft()
    if s==35: print({'BFS_shortest_distance':d}); break
    for j in [s-6,s+6,s-1,s+1]:
        if 0<=j<36 and abs(j//6-s//6)+abs(j%6-s%6)==1 and j not in walls and j not in seen: seen.add(j); queue.append((j,d+1))''',"A*与独立BFS参考；使用Python标准库，不需要机器学习框架。",backend="Python标准库")
add('tsne','''# Exact 24-point t-SNE: O(N^2), no early exaggeration or momentum.
r=rng(seed); X=np.array([[i%3*2+normal(r)*.3,(i%6//3)*1.5+normal(r)*.3,normal(r)*.6] for i in range(24)]); n=len(X); conditional=np.zeros((n,n))
for i in range(n):
    d=((X-X[i])**2).sum(axis=1); beta=1.; lo=0.; hi=np.inf
    for _ in range(50):
        a=np.exp(-beta*(d-np.min(d[np.arange(n)!=i]))); a[i]=0; p=a/a.sum(); entropy=-np.sum(p[p>0]*np.log(p[p>0]))
        if abs(entropy-np.log(P.get('perplexity',5)))<1e-7: break
        if entropy>np.log(P.get('perplexity',5)): lo=beta; beta=beta*2 if np.isinf(hi) else (beta+hi)/2
        else: hi=beta; beta=(beta+lo)/2
    conditional[i]=p
affinity=(conditional+conditional.T)/(2*n); Y=np.array([[(r()-.5)*.02,(r()-.5)*.02] for _ in range(n)])
for _ in range(180):
    delta=Y[:,None]-Y[None,:]; un=1/(1+(delta**2).sum(axis=2)); np.fill_diagonal(un,0); Q=un/un.sum(); gradient=4*((affinity-Q)*un)[:,:,None]*delta
    Y-=P.get('eta',10)*gradient.sum(axis=1); Y-=Y.mean(axis=0)
print({'embedding':Y.tolist()})''','''from sklearn.manifold import TSNE
r=rng(seed); X=np.array([[i%3*2+normal(r)*.3,(i%6//3)*1.5+normal(r)*.3,normal(r)*.6] for i in range(24)])
m=TSNE(n_components=2,perplexity=P.get('perplexity',5),random_state=13,method='exact',init='random',learning_rate=P.get('eta',10),max_iter=500)
Y=m.fit_transform(X); print({'embedding':Y.tolist(),'KL':float(m.kl_divergence_)})''',"同一输入；sklearn还包含early exaggeration与其他优化细节，嵌入坐标不应逐点比较。")

assert set(CASES) == set(REG), (set(REG)-set(CASES), set(CASES)-set(REG))
folder = ROOT / "Python实践"
folder.mkdir(exist_ok=True)
payload = {}
for key, case in CASES.items():
    params = json.dumps(json.dumps(REG[key]["p"], ensure_ascii=False))
    header = "# " + REG[key]["title"] + "\n# " + case["note"] + "\n"
    common = header + COMMON.replace("__PARAMETERS__", params) + "LAB = " + repr(key) + "\n"
    payload[key] = {**case, "common": common, "parameters": REG[key]["p"]}
    for backend in ["numpy", "library"]:
        (folder / f"{key}_{backend}.py").write_text(common + "\n" + case[backend], encoding="utf-8")
(ROOT / "learning-python.json").write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
print(f"Built {len(CASES)} pairs / {len(CASES)*2} runnable Python examples")
