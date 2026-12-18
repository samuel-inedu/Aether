"""Export the OpenAPI contract: `uv run python -m aether.tools.export_openapi <path>`.
CI/`make contracts-check` fails if the committed contract drifts from the code."""

from __future__ import annotations

import json
import sys
from pathlib import Path

from fastapi.openapi.utils import get_openapi

from aether.api.main import create_app


def render() -> str:
    app = create_app()  # engine is created lazily; no DB connection is opened here
    spec = get_openapi(title=app.title, version=app.version, routes=app.routes)
    return json.dumps(spec, indent=2, sort_keys=True) + "\n"


def main() -> int:
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    text = render()
    if target is None:
        sys.stdout.write(text)
    elif "--check" in sys.argv:
        return 0 if target.read_text() == text else 1
    else:
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
