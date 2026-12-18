"""Export the OpenAPI contract to packages/contracts/openapi.json.

uv run python scripts/export_openapi.py            # write
uv run python scripts/export_openapi.py --check    # exit 1 if the committed file drifted
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from fastapi.openapi.utils import get_openapi

from app.main import create_app


def render() -> str:
    app = create_app()  # engine is created lazily; no DB connection is opened here
    spec = get_openapi(title=app.title, version=app.version, routes=app.routes)
    return json.dumps(spec, indent=2, sort_keys=True) + "\n"


TARGET = Path(__file__).resolve().parents[1] / "packages" / "contracts" / "openapi.json"


def main() -> int:
    text = render()
    if "--check" in sys.argv:
        ok = TARGET.exists() and TARGET.read_text() == text
        if not ok:
            sys.stderr.write(f"{TARGET} is stale: run `make contracts`\n")
        return 0 if ok else 1
    TARGET.write_text(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
