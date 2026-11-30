"""Create a local learning package from explicitly selected public project files."""
from pathlib import Path
import shutil
import zipfile

root = Path(__file__).resolve().parent
folder = root / "Python实践"
for name in ["iris_project.py", "digits_project.py"]:
    shutil.copyfile(root / "验证材料" / "学习版" / name, folder / name)
shutil.copyfile(root / "learning-datasets.json", folder / "learning-datasets.json")
archive = root / "星淑_AI学习_Python实践包.zip"
with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED) as zipped:
    for path in sorted(folder.iterdir()):
        if path.is_file() and path.suffix in {".py", ".md", ".json"}:
            zipped.write(path, "Python实践/" + path.name)
    zipped.write(root.parents[1] / "资料" / "文档" / "学习版使用说明.md", "学习版使用说明.md")
with zipfile.ZipFile(archive) as zipped:
    assert zipped.testzip() is None
    assert sum(name.endswith(".py") for name in zipped.namelist()) == 106
print(str(archive), archive.stat().st_size, "bytes; 104 examples + 2 projects")
