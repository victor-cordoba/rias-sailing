"""Recorta las capturas de fotos.mjs y las guarda en public/ajustes.

Uso: python3 scripts/ajustes/fotos.py carpeta_de_capturas
"""
import sys
from pathlib import Path
from PIL import Image

out = Path(__file__).resolve().parents[2] / 'public' / 'ajustes'
out.mkdir(parents=True, exist_ok=True)
for shot in sorted(Path(sys.argv[1]).glob('*.png')):
    im = Image.open(shot).convert('RGB')
    box = (40, 30, 640, 442.5) if shot.stem in ('j80', 'oceanis', 'cat16', 'ilca') else (20, 45, 620, 363.75)
    size = (320, 220) if box[3] > 400 else (320, 170)
    im.crop((box[0], box[1], box[2], min(440, round(box[3])))).resize(size, Image.LANCZOS).save(out / (shot.stem + '.webp'), quality=74, method=6)
