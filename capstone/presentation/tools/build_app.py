"""Build the real JanSahayak React app into one replay page for the deck (app/index.html).

- builds frontend/ with Vite, then inlines its JS and CSS so the page also works from file://
- adds the replay layer (replay_shim.js) and the recorded data (../data/replay.js)
- uses the local fonts (../fonts/fonts.css) and keeps the app in its light theme

    py capstone/presentation/tools/build_app.py
"""
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PRES = HERE.parent
FRONT = PRES.parents[1] / "frontend"


def strip_dark(css: str) -> str:
    """Remove @media (prefers-color-scheme: dark) { ... } blocks (the projector should show the light app)."""
    out, i = [], 0
    pat = re.compile(r"@media\s*\(prefers-color-scheme:\s*dark\)\s*{")
    while (m := pat.search(css, i)):
        out.append(css[i:m.start()])
        depth, j = 1, m.end()
        while depth and j < len(css):
            depth += {"{": 1, "}": -1}.get(css[j], 0)
            j += 1
        i = j
    out.append(css[i:])
    return "".join(out)


def main():
    tmp = Path(tempfile.mkdtemp(prefix="js-app-"))
    env = {**os.environ, "VITE_API_URL": "http://replay.local"}
    subprocess.run(f'npx vite build --outDir "{tmp}" --emptyOutDir', cwd=FRONT, env=env, shell=True, check=True)
    html = (tmp / "index.html").read_text(encoding="utf-8")
    js_name = re.search(r'<script type="module" crossorigin src="\./assets/([^"]+)"></script>', html).group(1)
    css_name = re.search(r'<link rel="stylesheet" crossorigin href="\./assets/([^"]+)">', html).group(1)
    js = (tmp / "assets" / js_name).read_text(encoding="utf-8").replace("</script", "<\\/script")
    css = strip_dark((tmp / "assets" / css_name).read_text(encoding="utf-8"))
    shim = (HERE / "replay_shim.js").read_text(encoding="utf-8")
    extra = (".js-press{transform:scale(.93)!important;box-shadow:0 0 0 5px rgba(247,103,7,.35)!important;"
             "transition:all .18s ease!important}")

    html = re.sub(r'<link rel="preconnect"[^>]*>\s*', "", html)
    html = re.sub(r'<link href="https://fonts.googleapis.com[^>]*>', '<link rel="stylesheet" href="../fonts/fonts.css" />', html)
    html = html.replace(f'<link rel="stylesheet" crossorigin href="./assets/{css_name}">', f"<style>{css}{extra}</style>")
    html = html.replace(f'<script type="module" crossorigin src="./assets/{js_name}"></script>', "")
    html = html.replace("<head>", '<head>\n    <script src="../data/replay.js"></script>\n'
                        f"    <script>{shim}</script>", 1)
    html = html.replace("</body>", f'<script type="module">{js}</script>\n</body>')
    out = PRES / "app" / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8")
    shutil.rmtree(tmp, ignore_errors=True)
    print("wrote", out, f"({out.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
