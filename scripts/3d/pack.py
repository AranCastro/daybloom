"""Shrinks the renders to WebP in assets/3d and writes src/lib/art.ts (needs Pillow).

Usage: python3 scripts/3d/pack.py <folder of PNG renders>
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets' / '3d'
OUT.mkdir(parents=True, exist_ok=True)
groups: dict[str, list[tuple[str, str]]] = {}
aspect: dict[str, float] = {}


def order(p: Path):
    return [int(x) if x.isdigit() else x for x in re.split(r'(\d+)', p.stem)]


for png in sorted(Path(sys.argv[1]).glob('*.png'), key=order):
    im = Image.open(png).convert('RGBA')
    im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    kind, _, rest = png.stem.partition('-')
    if kind == 'digit':
        # Cropped at the sides only: every numeral keeps the same height and baseline.
        box = im.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox()
        im = im.crop((box[0], 0, box[2], im.height))
        finish, _, ch = rest.partition('-')
        if finish == 'jasmine':
            aspect[':' if ch == 'colon' else ch] = round(im.width / im.height, 3)
        rest = f'{finish}-{ch}'
    im.save(OUT / f'{png.stem}.webp', quality=84, method=6, alpha_quality=90)
    groups.setdefault(kind, []).append((rest or kind, png.stem))

req = lambda stem: f"require('../../assets/3d/{stem}.webp')"
lines = [
    '/** Written by scripts/3d/pack.py: the 3D renders in assets/3d. Do not edit by hand. */',
    "import type { ImageSourcePropType } from 'react-native';",
    '',
    'type Art = Record<string, ImageSourcePropType>;',
    '',
]
names = {'flower': 'FLOWER_ART', 'stem': 'STEM_ART', 'mood': 'MOOD_ART', 'hour': 'HOUR_ART', 'night': 'HOUR_NIGHT_ART', 'plant': 'PLANT_ART', 'medal': 'MEDAL_ART', 'bubble': 'BUBBLE_ART'}
for kind, name in names.items():
    lines.append(f'export const {name}: Art = {{')
    lines += [f"  '{k}': {req(s)}," if not re.fullmatch(r'\w+', k) else f'  {k}: {req(s)},' for k, s in groups[kind]]
    lines += ['};', '']
finishes: dict[str, list[tuple[str, str]]] = {}
for k, s in groups['digit']:
    f, _, ch = k.partition('-')
    finishes.setdefault(f, []).append((':' if ch == 'colon' else ch, s))
lines.append("export type Finish = 'ember' | 'jasmine' | 'kurinji' | 'leaf' | 'marigold';\n\nexport const DIGIT_ART: Record<Finish, Art> = {")
for f, items in finishes.items():
    lines.append(f'  {f}: {{')
    lines += [f"    '{ch}': {req(s)}," for ch, s in items]
    lines.append('  },')
lines += ['};', '']
lines.append('/** Width of each numeral for a height of 1. */')
lines.append('export const DIGIT_ASPECT: Record<string, number> = ' + json.dumps(aspect).replace('"', "'") + ';')
lines.append('')
rest = [(k, i) for k, v in groups.items() if k not in names and k != 'digit' for i in v]
lines.append('export const SKY_ART = {')
lines += [f"  {s.replace('-dark', 'Dark')}: {req(s)} as ImageSourcePropType," for _, (_, s) in rest]
lines += ['};', '']
(ROOT / 'src/lib/art.ts').write_text('\n'.join(lines))
print(sum(f.stat().st_size for f in OUT.glob('*.webp')) // 1024, 'KB in', len(list(OUT.glob('*.webp'))), 'files')
