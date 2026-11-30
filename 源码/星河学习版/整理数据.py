"""从随附的 UCI 原始压缩包生成可内嵌的教学数据。"""

import csv
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
SPECS = {
    "wine": (109, "wine", "wine.data", 178),
    "seeds": (236, "seeds", "seeds_dataset.txt", 210),
    "glass": (42, "glass+identification", "glass.data", 214),
    "banknote": (267, "banknote+authentication", "data_banknote_authentication.txt", 1372),
    "cars": (19, "car+evaluation", "car.data", 1728),
    "tic-tac-toe": (101, "tic+tac+toe+endgame", "tic-tac-toe.data", 958),
    "bike": (275, "bike+sharing+dataset", "day.csv", 731),
    "mpg": (9, "auto+mpg", "auto-mpg.data", 398),
    "abalone": (1, "abalone", "abalone.data", 4177),
    "spambase": (94, "spambase", "spambase.data", 4601),
}


def rows_for(project, raw):
    if project == "bike":
        for i, row in enumerate(csv.DictReader(raw.splitlines()), 1):
            fields = ["temp", "hum", "windspeed", "workingday", "weathersit", "season"]
            yield [i, row["dteday"], [float(row[f]) for f in fields], int(row["cnt"])]
        return

    for i, line in enumerate((line for line in raw.splitlines() if line.strip()), 1):
        fields = line.split() if project in {"seeds", "mpg"} else line.strip().split(",")
        if project == "mpg":
            if fields[3] != "?":
                yield [i, "", [float(x) for x in fields[1:7]], float(fields[0])]
            continue
        if project == "wine":
            inputs, target = fields[1:], fields[0]
        else:
            inputs, target = fields[:-1], fields[-1]
        if project in {"glass", "abalone"}:
            inputs = inputs[1:]
        if project == "spambase":
            # 前 48 列是词频。保留六个有代表性的词及三个大写连续长度统计。
            inputs = [inputs[j] for j in (15, 18, 23, 24, 26, 40, 54, 55, 56)]
        if project not in {"cars", "tic-tac-toe"}:
            inputs = [float(x) for x in inputs]
        yield [i, "", inputs, int(target) if project == "abalone" else target]


def main():
    result = {}
    for name, (number, slug, filename, expected) in SPECS.items():
        source = ROOT / "数据来源" / f"{number}.zip"
        with ZipFile(source) as archive:
            raw = archive.read(filename).decode("ascii" if name == "spambase" else "utf-8-sig")
        count = len(list(csv.DictReader(raw.splitlines()))) if name == "bike" else sum(
            bool(line.strip()) for line in raw.splitlines()
        )
        assert count == expected, (name, count, expected)
        rows = list(rows_for(name, raw))
        result[name] = {
            "page": f"https://archive.ics.uci.edu/dataset/{number}/{slug}",
            "download": f"https://archive.ics.uci.edu/static/public/{number}/{slug}.zip",
            "file": filename,
            "sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "originalRows": count,
            "rows": rows,
        }
        print(f"{name}: {len(rows)} / {count}")
    (ROOT / "经典数据.json").write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":"), allow_nan=False),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
