#!/usr/bin/env python3
"""Build the ModLoader zip from the repository root."""

import argparse
import zipfile
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--output",
        default="dist/Terraria.Unoffical.Expand.Mod.zip",
        help="output zip path, relative to the repository root",
    )
    args = parser.parse_args()

    root = Path(__file__).resolve().parents[1]
    output = Path(args.output)
    if not output.is_absolute():
        output = root / output
    output.parent.mkdir(parents=True, exist_ok=True)

    files = [root / "boot.json"]
    for folder in ("js", "game", "img"):
        directory = root / folder
        if not directory.is_dir():
            raise SystemExit(f"missing directory: {directory}")
        files.extend(sorted(p for p in directory.rglob("*") if p.is_file()))

    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for file in files:
            archive.write(file, arcname=file.relative_to(root).as_posix())

    print(f"wrote {output} ({len(files)} files)")


if __name__ == "__main__":
    main()
