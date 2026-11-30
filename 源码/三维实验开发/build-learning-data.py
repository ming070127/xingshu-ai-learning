"""Export bundled public sklearn teaching datasets and fixed stratified splits."""
import json
from pathlib import Path

import numpy as np
from sklearn.datasets import load_digits, load_iris

root = Path(__file__).resolve().parent
datasets = {}
for key, loader in [("iris", load_iris), ("digits", load_digits)]:
    data = loader()
    rng = np.random.default_rng(13)
    train, test = [], []
    for target in np.unique(data.target):
        indices = rng.permutation(np.flatnonzero(data.target == target))
        a, b = (35, 15) if key == "iris" else (40, 20)
        train.extend(indices[:a].tolist())
        test.extend(indices[a:a + b].tolist())
    datasets[key] = {
        "name": "鸢尾花 Iris" if key == "iris" else "手写数字 Digits",
        "X": data.data.tolist(), "y": data.target.tolist(),
        "train": train, "test": test,
        "features": list(data.feature_names) if key == "iris" else [f"pixel_{i}" for i in range(64)],
        "classes": data.target_names.tolist(),
        "source": "https://scikit-learn.org/stable/datasets/toy_dataset.html",
        "origin": "https://archive.ics.uci.edu/dataset/53/iris" if key == "iris" else "https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits",
        "license": "CC BY 4.0",
        "license_url": "https://creativecommons.org/licenses/by/4.0/",
        "attribution": "Fisher, R. (1936). Iris. UCI Machine Learning Repository. DOI:10.24432/C56C76" if key == "iris" else "Alpaydin, E. & Kaynak, C. (1998). Optical Recognition of Handwritten Digits. UCI Machine Learning Repository. DOI:10.24432/C50P49",
        "changes": "从本机scikit-learn内置副本提取，数值未改；另外生成固定分层划分。Digits仅使用其内置1797条子集，非UCI全部5620条。",
        "description": data.DESCR,
        "scope": "使用全部150条" if key == "iris" else "包含1797条；网页固定使用400训练+200测试，其他行未用于评估",
    }
(root / "learning-datasets.json").write_text(json.dumps(datasets, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print({key: {"rows": len(v["X"]), "train": len(v["train"]), "test": len(v["test"])} for key, v in datasets.items()})
