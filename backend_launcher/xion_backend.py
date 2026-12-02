"""Standalone launcher for the packaged XION FastAPI backend."""

import os
import sys

# Make the bundled native FLAC executable discoverable in packaged mode.
if getattr(sys, "frozen", False):
    bundle_dir = getattr(
        sys,
        "_MEIPASS",
        os.path.dirname(sys.executable),
    )
    os.environ["PATH"] = (
        bundle_dir + os.pathsep + os.environ.get("PATH", "")
    )

import uvicorn

from api.server import app


def main():
    uvicorn.run(
        app,
        host="127.0.0.1",
        port=int(os.environ.get("XION_PORT", "8000")),
        log_level="info",
        access_log=False,
    )


if __name__ == "__main__":
    main()
