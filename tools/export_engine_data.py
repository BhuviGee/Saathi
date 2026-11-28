"""Copy data/notebook.json into static/engine-data.js for the browser.

The browser uses this copy so Saathi keeps working when the server is
unreachable (and in the phone preview, which has no server). Run after
editing the notebook:

    python tools/export_engine_data.py
"""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "notebook.json"
OUT = ROOT / "static" / "engine-data.js"


def build() -> str:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    body = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    return "// Generated from data/notebook.json by tools/export_engine_data.py. Do not edit by hand.\n" \
           f"window.SAATHI_NOTEBOOK = {body};\n"


if __name__ == "__main__":
    OUT.write_text(build(), encoding="utf-8")
    print(f"Wrote {OUT.relative_to(ROOT)}")
