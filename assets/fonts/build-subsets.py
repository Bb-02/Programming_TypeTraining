"""Rebuild the two checked-in offline fonts from the pinned Google Fonts sources."""

import argparse
from hashlib import sha256
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont


FONTS = Path(__file__).resolve().parent
ROOT = FONTS.parent.parent
SOURCES = (
    ("NotoSansSC", "a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da"),
    ("JetBrainsMono", "48715a42ec242c21e9f02692891e147d022299a52e48d5e413e1a942193ffeda"),
)


def make_subset(source, name, digest, repertoire):
    if sha256(source.read_bytes()).hexdigest() != digest:
        raise SystemExit(f"Unexpected upstream file for {name}. See assets/fonts/README.md.")
    options = subset.Options()
    options.name_IDs = ["*"]
    options.layout_features = ["ccmp", "locl", "kern", "mark", "mkmk", "tnum"]
    with TTFont(source, recalcTimestamp=False) as font:
        subsetter = subset.Subsetter(options)
        subsetter.populate(unicodes=repertoire)
        subsetter.subset(font)
        font.flavor = "woff2"
        destination = FONTS / f"{name}.woff2"
        font.save(destination)
        print(f"{destination.name}: {len(font.getBestCmap())} characters, {destination.stat().st_size:,} bytes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("noto", type=Path)
    parser.add_argument("jetbrains", type=Path)
    args = parser.parse_args()
    repertoire = set(range(32, 127))
    for pattern in ("src/**/*.js", "index.html", "src/**/*.css"):
        for file in ROOT.glob(pattern):
            repertoire.update(ord(char) for char in file.read_text(encoding="utf-8") if ord(char) > 32)
    for name_and_digest, source in zip(SOURCES, (args.noto, args.jetbrains)):
        # Code symbols and arrows come from the monospace face; comments use the UI face.
        characters = repertoire if source == args.noto else {point for point in repertoire if point < 0x2E80}
        make_subset(source, *name_and_digest, characters)


if __name__ == "__main__":
    main()
