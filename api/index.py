"""Vercel serverless entrypoint for the FastAPI backend."""

import re
import sys
import traceback
from pathlib import Path

# make `backend/` importable so `app.*` modules resolve
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

try:
    from app.main import app  # noqa: E402
except Exception:
    # TEMPORARY DIAGNOSTIC — the function dies at import, which Vercel only
    # reports as FUNCTION_INVOCATION_FAILED. Show the reason (passwords in
    # URLs redacted) until the real fix is deployed.
    _error = re.sub(r"://[^@\s/]+@", "://***@", traceback.format_exc())

    async def app(scope, receive, send):  # noqa: ANN001, ANN002, ANN003
        if scope["type"] != "http":
            return
        body = _error.encode("utf-8", "replace")
        await send(
            {
                "type": "http.response.start",
                "status": 500,
                "headers": [
                    (b"content-type", b"text/plain; charset=utf-8"),
                    (b"content-length", str(len(body)).encode()),
                ],
            }
        )
        await send({"type": "http.response.body", "body": body})

__all__ = ["app"]
