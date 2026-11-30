"""Entry point — keeps `uvicorn main:app` working (see start.bat)."""

from app.main import app

__all__ = ["app"]  # uvicorn loads `app` from this module

if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
