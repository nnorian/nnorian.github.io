"""Rebuild public/fonts/*.woff2 from the @fontsource packages (dev-only, run by hand).

Needs Python fonttools + brotli (`pip install fonttools brotli`). Output is committed,
so CI never runs this. Unbounded's weight axis is limited to 500-800 (06-design §2.3).
Usage: python3 scripts/build-fonts.py
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
NM = ROOT / "node_modules"
OUT = ROOT / "public" / "fonts"
OUT.mkdir(parents=True, exist_ok=True)

SUBSETS = ["latin", "latin-ext", "cyrillic"]

for s in SUBSETS:
    src = NM / "@fontsource-variable/unbounded/files" / f"unbounded-{s}-wght-normal.woff2"
    f = TTFont(src)
    f = instantiateVariableFont(f, {"wght": (500, 800)})
    if s == "latin-ext":
        # Keep Latin Extended-A + Romanian comma-below letters only (fontsource ships far more).
        opts = subset.Options()
        opts.layout_features = ["*"]
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=list(range(0x0100, 0x0180)) + list(range(0x0218, 0x021C)))
        sub.subset(f)
    f.flavor = "woff2"
    dst = OUT / f"unbounded-var-{s}.woff2"
    f.save(dst)
    print(dst.name, dst.stat().st_size)

for w in ("400", "600"):
    for s in SUBSETS:
        src = NM / "@fontsource/ibm-plex-mono/files" / f"ibm-plex-mono-{s}-{w}-normal.woff2"
        dst = OUT / f"plex-mono-{w}-{s}.woff2"
        dst.write_bytes(src.read_bytes())
        print(dst.name, dst.stat().st_size)
