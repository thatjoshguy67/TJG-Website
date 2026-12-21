"""Run with FontTools and Brotli. Pass the public Flex commit SHA as the argument."""
import hashlib
import json
import re
import sys
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen

from fontTools import subset
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[1]
revision = sys.argv[1]
if not re.fullmatch(r'[0-9a-f]{40}', revision):
    raise SystemExit("Expected a full commit SHA")
url = f'https://raw.githubusercontent.com/thatjoshguy67/OneUISansFlex/{revision}/fonts/OneUISansFlex-Latin.woff2'
data = Path(sys.argv[2]).read_bytes() if len(sys.argv) > 2 else urlopen(url, timeout=30).read()
source = TTFont(BytesIO(data))
chars = set(source.getBestCmap())
marks = {c for c in chars if 0x300 <= c <= 0x36F}
core = {c for c in chars if c <= 255 or 0x2000 <= c <= 0x206F or c in
        (0x20AC, 0x2122, 0x2212, 0x2190, 0x2192, 0x2713, 0xFEFF, 0xFFFD)} | marks


def ranges(points):
    runs = []
    for c in sorted(points):
        if runs and c == runs[-1][1] + 1:
            runs[-1][1] = c
        else:
            runs.append([c, c])
    return ','.join(f'U+{a:X}-{b:X}' if a != b else f'U+{a:X}' for a, b in runs)


manifest = {'revision': revision, 'sha256': hashlib.sha256(data).hexdigest()}
for name, points in [('western', core), ('extended', chars - core | marks)]:
    font = TTFont(BytesIO(data), recalcTimestamp=False)
    options = subset.Options()
    options.layout_features = ['*']
    options.name_IDs = ['*']
    job = subset.Subsetter(options=options)
    job.populate(unicodes=points)
    job.subset(font)
    buf = BytesIO()
    font.save(buf)
    binary = buf.getvalue()
    result = TTFont(BytesIO(binary))
    assert set(result.getBestCmap()) == points
    assert [vars(a) for a in result['fvar'].axes] == [vars(a) for a in source['fvar'].axes]
    digest = hashlib.sha256(binary).hexdigest()[:16]
    path = f'/fonts/flex-{name}-{digest}.woff2'
    (root / 'public' / path[1:]).write_bytes(binary)
    manifest[name] = {'url': path, 'range': ranges(points)}
    print(path, len(binary))
(root / 'lib/flex-subsets.json').write_text(json.dumps(manifest, indent=2) + '\n')
