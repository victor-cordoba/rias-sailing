"""Rótulos del inicio: contornos de Kanit negra cursiva, estirados y con canto.

python3 scripts/marca/regata.py   (necesita fonttools y brotli)
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

root = Path(__file__).resolve().parents[2]
font = TTFont(root / 'public/fonts/Kanit-BlackItalic-Latin.woff2')
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
paper, amber, navy, coral = '#fff6e8', '#ffb139', '#0d263e', '#d74b26'


def word(name, text, width, height, face, edge, depth):
    """Ancho y alto de las mayúsculas sin tilde, en unidades de una pantalla de 390."""
    def run(pen, matrix=(1, 0, 0, 1, 0, 0), plain=False):
        x = 0
        for letter in text.replace('Á', 'A') if plain else text:
            glyph = glyphs[cmap[ord(letter)]]
            a, b, c, d, e, f = matrix
            glyph.draw(TransformPen(pen, (a, b, c, d, e + a * x, f)))
            x += glyph.width
    flat, full = BoundsPen(glyphs), BoundsPen(glyphs)
    run(flat, plain=True)
    run(full)
    left, low, right, high = flat.bounds
    sx, sy = width / (right - left), height / (high - low)
    lift = (max(full.bounds[3], high) - high) * sy
    pen = SVGPathPen(glyphs, ntos=lambda n: format(round(n, 1), 'g'))
    run(pen, (sx, 0, 0, -sy, -left * sx, lift + high * sy))
    steps = round(depth / .55)
    side = ''.join(f'<use href="#a" x="{k * .55:.2f}" y="{k * .55:.2f}"/>' for k in range(steps, 0, -1))
    box = f'0 0 {width + depth:g} {lift + height + depth:.4g}'
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"><defs><path id="a" d="{pen.getCommands()}"/></defs>'
           f'<g fill="{edge}">{side}</g><use href="#a" fill="{face}"/></svg>\n')
    (root / f'public/regata-{name}.svg').write_text(svg)
    print(name, box, 'tilde', round(lift, 1), len(svg))


word('capitan', 'CAPITÁN', 366, 134, paper, navy, 7)
word('carallo', 'CARALLO', 366, 122, amber, coral, 7)
word('o', 'O', 220, 230, amber, navy, 14)
word('do', 'DO', 330, 210, paper, navy, 14)
