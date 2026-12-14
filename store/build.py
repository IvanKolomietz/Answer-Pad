# Makes the ZIP to upload to the Chrome Web Store (or Edge Add-ons): the extension folder's
# files at the top level of the ZIP, named after the version in manifest.json.
# Run from anywhere: python store/build.py
import json, pathlib, zipfile

root = pathlib.Path(__file__).resolve().parent.parent
ext = root / 'extension'
version = json.loads((ext / 'manifest.json').read_text(encoding='utf-8'))['version']
out = root / 'store' / f'answer-pad-extension-{version}.zip'
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(ext.iterdir()):
        if f.is_file():
            z.write(f, f.name)
print(out.relative_to(root), f'({out.stat().st_size // 1024} KB)')
