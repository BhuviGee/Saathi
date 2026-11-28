"""Bundle the frontend into ONE self contained HTML file for phone previews.

The preview runs without the Python server: it uses the offline engine
(built in replies, safety check, homework). Usage:

    python tools/build_preview.py out/saathi-preview.html
"""

import base64
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / "static"


def inline_script(name: str) -> str:
    code = (STATIC / name).read_text(encoding="utf-8").replace("</script", "<\\/script")
    return f"<script>\n{code}\n</script>"


def build() -> str:
    html = (STATIC / "index.html").read_text(encoding="utf-8")
    css = (STATIC / "style.css").read_text(encoding="utf-8")
    icon = base64.b64encode((STATIC / "favicon.svg").read_bytes()).decode()

    html = html.replace('<link rel="stylesheet" href="/style.css" />', f"<style>\n{css}\n</style>")
    html = html.replace('href="/favicon.svg"', f'href="data:image/svg+xml;base64,{icon}"')
    html = html.replace(
        '<script src="/engine-data.js"></script>',
        "<script>window.SAATHI_DEMO = true;</script>\n" + inline_script("engine-data.js"),
    )
    html = html.replace('<link rel="manifest" href="/manifest.webmanifest" />', "")
    html = html.replace('<script src="/engine.js"></script>', inline_script("engine.js"))
    html = html.replace('<script src="/recorder.js"></script>', inline_script("recorder.js"))
    html = html.replace('<script src="/app.js"></script>', inline_script("app.js"))
    return html


if __name__ == "__main__":
    out = Path(sys.argv[1] if len(sys.argv) > 1 else "saathi-preview.html")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(build(), encoding="utf-8")
    print(f"Wrote {out}")
