import os
from pathlib import Path


SERVICE_ROOT = Path(__file__).resolve().parent.parent
MODELS_DIR = SERVICE_ROOT / "models"
OUTPUTS_DIR = SERVICE_ROOT / "outputs"
INPUTS_DIR = SERVICE_ROOT / "inputs"

MODEL_FILE_NAME = "modnet_photographic_portrait_matting.onnx"
MODEL_PATH = Path(
    os.getenv("MODNET_MODEL_PATH", str(MODELS_DIR / MODEL_FILE_NAME))
).expanduser()
MODEL_SHA256 = "07c308cf0fc7e6e8b2065a12ed7fc07e1de8febb7dc7839d7b7f15dd66584df9"
MODEL_URL = (
    os.getenv(
        "MODNET_MODEL_URL",
        "https://huggingface.co/TheEeeeLin/HivisionIDPhotos_matting/resolve/main/"
        "modnet_photographic_portrait_matting.onnx",
    )
)
AUTO_DOWNLOAD_MODEL = os.getenv("MODNET_AUTO_DOWNLOAD", "false").lower() in {
    "1",
    "true",
    "yes",
    "on",
}

DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8010
REF_SIZE = 512
