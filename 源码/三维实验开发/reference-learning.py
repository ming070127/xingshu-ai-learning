"""Independent sklearn checks for both real-data projects and exported inputs."""
import contextlib
import io
import json
from pathlib import Path
import runpy

import numpy as np
from sklearn.datasets import load_digits, load_iris
from sklearn.metrics import accuracy_score, f1_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

root = Path(__file__).resolve().parent
out = root / "验证材料" / "学习版"
fixtures = json.loads((out / "项目对照输入.json").read_text(encoding="utf-8"))
results = []
for key, loader in [("iris", load_iris), ("digits", load_digits)]:
    d = loader()
    f = fixtures[key]
    train, test = np.array(f["train"]), np.array(f["test"])
    model = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5))
    model.fit(d.data[train], d.target[train])
    predicted = model.predict(d.data[test])
    np.testing.assert_array_equal(predicted, f["pred"])
    np.testing.assert_allclose(accuracy_score(d.target[test], predicted), f["metrics"]["accuracy"])
    np.testing.assert_allclose(f1_score(d.target[test], predicted, average="macro"), f["metrics"]["macroF1"])
    results.append(key + ": browser labels, accuracy and macro F1 match sklearn")
    path = out / (key + "_project.py")
    if path.exists():
        with contextlib.redirect_stdout(io.StringIO()):
            runpy.run_path(str(path), run_name="__main__")
        results.append(key + ": webpage-exported Python project executed")
payload = json.loads((root / "learning-python.json").read_text(encoding="utf-8"))
ns = {}
exec(payload["regression"]["common"], ns)
reference = json.loads((out / "JS随机数据.json").read_text(encoding="utf-8"))
x, y = ns["regression_data"]()
np.testing.assert_allclose(x, [p["x"] for p in reference["regression"]], atol=1e-12)
np.testing.assert_allclose(y, [p["y"] for p in reference["regression"]], atol=1e-12)
ns["P"] = {"noise": 0.05}
X, y, train = ns["classification_data"]()
np.testing.assert_allclose(X, [[p["x"], p["y"]] for p in reference["classification"]], atol=1e-12)
np.testing.assert_array_equal(y, [p["label"] for p in reference["classification"]])
results.append("JS/Python fixed seed regression and classification data match")
downloaded = out / "网页导出示例.py"
if downloaded.exists():
    with contextlib.redirect_stdout(io.StringIO()):
        runpy.run_path(str(downloaded), run_name="__main__")
    results.append("webpage-exported current Python example executed")
(out / "可靠实现对照.json").write_text(json.dumps({"passed": len(results), "results": results}, indent=2), encoding="utf-8")
print(json.dumps({"passed": len(results), "results": results}, indent=2))
