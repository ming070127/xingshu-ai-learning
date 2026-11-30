"""Numerical reference checks in the existing ai-learning environment; no installs."""
import json
from pathlib import Path

import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.decomposition import PCA
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF
from sklearn.metrics import adjusted_rand_score
from sklearn.naive_bayes import GaussianNB

folder = Path(__file__).resolve().parent / "验证材料" / "三维"
d = json.loads((folder / "对照输入.json").read_text(encoding="utf-8"))
results = []
X = np.array([[p["x"], p["y"], p["z"]] for p in d["pcaData"]])
m = PCA(n_components=2).fit(X)
np.testing.assert_allclose(m.explained_variance_, d["pca"]["values"][:2], atol=1e-10)
np.testing.assert_allclose(m.inverse_transform(m.transform(X)), d["pca"]["reconstructed"], atol=1e-10)
results.append("3D PCA eigenvalues and reconstruction match sklearn")
X = np.array([[p["x"], p["y"]] for p in d["cluster"]])
labels = DBSCAN(eps=0.45, min_samples=5).fit_predict(X)
assert adjusted_rand_score(labels, d["dbscan"]["labels"]) == 1.0
assert np.array_equal(labels == -1, np.array(d["dbscan"]["labels"]) == -1)
results.append("DBSCAN clusters and noise match sklearn")
X = np.array([[p["x"], p["y"]] for p in d["classification"]])
y = np.array([p["label"] for p in d["classification"]])
nb = GaussianNB(var_smoothing=0).fit(X, y)
nb.var_ += 0.05  # Match explicitly additive absolute variance smoothing in webpage.
Q = np.array([[a["q"]["x"], a["q"]["y"]] for a in d["nb"]])
np.testing.assert_allclose(nb.predict_proba(Q)[:, 1], [a["p"] for a in d["nb"]], atol=1e-10)
results.append("Gaussian NB posterior matches sklearn with same smoothing")
X = np.array([[a["x"]] for a in d["gpData"]])
y = np.array([a["y"] for a in d["gpData"]])
gp = GaussianProcessRegressor(kernel=RBF(length_scale=0.7), alpha=0.12**2 + 1e-8,
                             optimizer=None, normalize_y=False).fit(X, y)
mean, std = gp.predict(np.array([[a["x"]] for a in d["gp"]]), return_std=True)
np.testing.assert_allclose(mean, [a["mean"] for a in d["gp"]], atol=1e-10)
np.testing.assert_allclose(std**2, [a["variance"] for a in d["gp"]], atol=1e-10)
results.append("Gaussian process mean and latent variance match sklearn")
(folder / "sklearn对照.json").write_text(json.dumps({"passed": len(results), "results": results}, indent=2), encoding="utf-8")
print(json.dumps({"passed": len(results), "results": results}, indent=2))
