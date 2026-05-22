from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from .config import DEFAULT_HOST, DEFAULT_PORT, INPUTS_DIR
from .modnet_engine import ModelConfigurationError, ModnetEngine, ensure_directories


app = FastAPI(title="MODNet Background Removal Service", version="1.0.0")
engine: ModnetEngine | None = None


@app.on_event("startup")
def startup_event() -> None:
    ensure_directories()


def get_engine() -> ModnetEngine:
    global engine
    if engine is None:
        engine = ModnetEngine()
    return engine


@app.post("/remove-background")
async def remove_background(image: UploadFile = File(...)) -> JSONResponse:
    try:
        active_engine = get_engine()
    except ModelConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"MODNet engine initialization failed: {exc}",
        ) from exc

    content_type = (image.content_type or "").lower()
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    extension = Path(image.filename or "upload").suffix.lower()
    if extension not in {".jpg", ".jpeg", ".png", ".webp"}:
        extension = ".png"

    input_path = INPUTS_DIR / f"{uuid4().hex}{extension}"

    try:
        data = await image.read()
        if not data:
            raise HTTPException(status_code=400, detail="Uploaded image is empty.")
        input_path.write_bytes(data)
        output_path = active_engine.remove_background(input_path)
    except HTTPException:
        input_path.unlink(missing_ok=True)
        raise
    except Exception as exc:
        input_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail=f"Background removal failed: {exc}") from exc

    return JSONResponse(
        {
            "success": True,
            "message": "Background removed successfully.",
            "input_path": str(input_path.resolve()),
            "output_path": str(output_path.resolve()),
            "output_file_name": output_path.name,
        }
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app.main:app", host=DEFAULT_HOST, port=DEFAULT_PORT, reload=False)
