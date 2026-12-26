"""Writes the body of a GitHub check run with a sheet of the phone's pictures as base64 (see phone-check.yml)."""
import base64
import io
import json
import os
import pathlib
import sys

from PIL import Image

LIMIT = 65_000
shots = sorted(pathlib.Path(sys.argv[1]).glob('*.png'))
errors = pathlib.Path(sys.argv[1]) / 'errors.txt'
problem = errors.read_text()[:2000] if errors.exists() else ''
tiles = []
for p in shots:
    try:
        im = Image.open(p).convert('RGB')
    except OSError:
        continue
    im.thumbnail((440, 440))
    tiles.append(im)
data = b''
if tiles:
    cols = 4
    w, h = max(t.width for t in tiles), max(t.height for t in tiles)
    sheet = Image.new('RGB', (cols * (w + 6), -(-len(tiles) // cols) * (h + 6)), '#444444')
    for i, t in enumerate(tiles):
        sheet.paste(t, (i % cols * (w + 6), i // cols * (h + 6)))
    for quality in (70, 55, 40, 28, 18, 10):
        out = io.BytesIO()
        sheet.save(out, 'WEBP', quality=quality, method=6)
        data = out.getvalue()
        if len(data) * 4 / 3 < LIMIT * 2:
            break
text = base64.b64encode(data).decode()
print(json.dumps({
    'name': 'Phone pictures',
    'head_sha': os.environ['GITHUB_SHA'],
    'status': 'completed',
    'conclusion': 'neutral',
    'output': {'title': f'{len(tiles)} pictures' + (', errors in the log' if problem else ''), 'summary': text[:LIMIT] or 'none', 'text': text[LIMIT:LIMIT * 2] or problem or 'none'},
}))
