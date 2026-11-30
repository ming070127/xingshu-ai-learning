# Q-learning · 从经验学习
# 标准数值实现，无需额外强化学习框架；库参考使用NumPy数组运算，未假称sklearn有对应RL估计器。
import json
import math
import numpy as np

seed = 13
# Parameters below may be replaced by the webpage export.
P = json.loads("{\"alpha\": 0.25, \"epsilon\": 0.2}")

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

LAB = 'qlearn'

r=rng(seed); Q=np.zeros((25,4)); moves=[(-1,0),(0,1),(1,0),(0,-1)]
def choose(s): return int(r()*4) if r()<P.get('epsilon',.2) else int(Q[s].argmax())
for _ in range(200):
    state=0; action=choose(state)
    for t in range(100):
        dr,dc=moves[action]; j=max(0,min(4,state//5+dr))*5+max(0,min(4,state%5+dc)); reward=1 if j==24 else -1 if j==12 else -.03; done=j in [12,24]; next_action=choose(j)
        bootstrap=Q[j,next_action] if LAB=='sarsa' else Q[j].max()
        Q[state,action]+=P.get('alpha',.25)*(reward+(0 if done else .95*bootstrap)-Q[state,action]); state,action=j,next_action
        if done: break
print({'start_Q':Q[0].tolist(),'greedy_policy':Q.argmax(axis=1).tolist()})
