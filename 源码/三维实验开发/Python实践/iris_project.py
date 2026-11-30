# Public sklearn dataset; same fixed browser indices. CPU only.
import numpy as np
from sklearn.datasets import load_iris
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix
data=load_iris()
train=np.array([1,37,44,36,16,25,35,20,30,13,28,23,15,0,3,17,27,22,6,34,24,32,14,12,10,39,42,2,33,45,8,48,47,29,5,51,89,66,97,90,67,81,83,74,52,63,65,70,85,95,88,91,96,73,92,99,86,79,75,72,68,60,53,61,87,62,58,76,77,93,106,113,138,123,144,117,122,132,101,107,112,108,109,114,118,115,134,133,126,140,129,143,121,142,104,127,128,111,124,125,136,102,105,130,141])
test=np.array([38,4,43,49,18,31,40,7,21,46,11,19,26,9,41,80,98,59,55,82,78,56,94,71,84,50,57,64,54,69,131,145,149,146,116,119,148,135,103,137,100,139,110,120,147])
assert not set(train)&set(test)
model=make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5))
model.fit(data.data[train],data.target[train])
pred=model.predict(data.data[test])
print({"accuracy":accuracy_score(data.target[test],pred),"macro_F1":f1_score(data.target[test],pred,average="macro")})
print(confusion_matrix(data.target[test],pred))
