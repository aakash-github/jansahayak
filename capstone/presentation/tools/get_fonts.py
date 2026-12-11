"""Download the deck's fonts once, so the presentation works offline (fonts/fonts.css + woff2 files).

    py capstone/presentation/tools/get_fonts.py
"""
import re
import urllib.request
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "fonts"
FAMILIES = ("family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600;700;800"
            "&family=Noto+Sans+Devanagari:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"
KEEP = ("latin", "latin-ext", "devanagari")


def get(url: str) -> bytes:
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30).read()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    css = get("https://fonts.googleapis.com/css2?" + FAMILIES).decode()
    blocks = re.findall(r"/\*\s*([\w-]+)\s*\*/\s*(@font-face\s*{[^}]*})", css)
    out, n = [], 0
    for subset, block in blocks:
        if subset not in KEEP:
            continue
        url = re.search(r"url\((https://[^)]+)\)", block).group(1)
        fam = re.search(r"font-family:\s*'([^']+)'", block).group(1).replace(" ", "")
        wt = re.search(r"font-weight:\s*(\d+)", block).group(1)
        name = f"{fam}-{wt}-{subset}.woff2"
        if not (OUT / name).exists():
            (OUT / name).write_bytes(get(url))
            n += 1
        out.append(f"/* {subset} */\n" + block.replace(url, name))
    (OUT / "fonts.css").write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{len(out)} faces, {n} files downloaded to {OUT}")


if __name__ == "__main__":
    main()
