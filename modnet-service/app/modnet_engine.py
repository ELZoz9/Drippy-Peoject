import hashlib
import shutil
import uuid
from pathlib import Path
from typing import Tuple
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image

from .config import (
    AUTO_DOWNLOAD_MODEL,
    INPUTS_DIR,
    MODEL_PATH,
    MODEL_SHA256,
    MODEL_URL,
    OUTPUTS_DIR,
    REF_SIZE,
)


class ModelConfigurationError(RuntimeError):
    """Raised when the MODNet model is missing or unavailable."""


def ensure_directories() -> None:
    for directory in (INPUTS_DIR, OUTPUTS_DIR, MODEL_PATH.parent):
        directory.mkdir(parents=True, exist_ok=True)


def _sha256_for_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def ensure_model_file() -> Path:
    ensure_directories()

    if MODEL_PATH.exists():
        checksum = _sha256_for_file(MODEL_PATH)
        if checksum.lower() == MODEL_SHA256.lower():
            return MODEL_PATH
        raise ModelConfigurationError(
            "The MODNet model file exists but its SHA256 checksum does not match "
            f"the expected value.\nExpected: {MODEL_SHA256}\nFound path: {MODEL_PATH}"
        )

    if not AUTO_DOWNLOAD_MODEL:
        raise ModelConfigurationError(
            "MODNet model file not found.\n"
            f"Place the ONNX model at:\n{MODEL_PATH}\n"
            "or set MODNET_MODEL_PATH to an absolute path.\n"
            "If you want automatic download, set MODNET_AUTO_DOWNLOAD=true.\n"
            "Optional custom source:\n"
            "MODNET_MODEL_URL=<direct-download-url>"
        )

    temp_path = MODEL_PATH.with_suffix(".download")
    try:
        with urlopen(MODEL_URL) as response, temp_path.open("wb") as destination:
            shutil.copyfileobj(response, destination)
    except HTTPError as exc:
        temp_path.unlink(missing_ok=True)
        raise ModelConfigurationError(
            "Automatic MODNet model download failed.\n"
            f"HTTP status: {exc.code}\n"
            f"Download URL: {MODEL_URL}\n"
            f"Recommended fix: download the model manually and place it at:\n{MODEL_PATH}"
        ) from exc
    except URLError as exc:
        temp_path.unlink(missing_ok=True)
        raise ModelConfigurationError(
            "Automatic MODNet model download failed due to a network error.\n"
            f"Download URL: {MODEL_URL}\n"
            f"Recommended fix: download the model manually and place it at:\n{MODEL_PATH}\n"
            f"Original error: {exc}"
        ) from exc

    checksum = _sha256_for_file(temp_path)
    if checksum.lower() != MODEL_SHA256.lower():
        temp_path.unlink(missing_ok=True)
        raise ModelConfigurationError(
            "Downloaded MODNet model checksum mismatch.\n"
            f"Expected: {MODEL_SHA256}\n"
            f"Download URL: {MODEL_URL}"
        )

    temp_path.replace(MODEL_PATH)
    return MODEL_PATH


def _get_scale_factor(height: int, width: int, ref_size: int) -> Tuple[float, float]:
    if max(height, width) < ref_size or min(height, width) > ref_size:
        if width >= height:
            x_scale = ref_size / width
            y_scale = ref_size / height
        else:
            x_scale = ref_size / height
            y_scale = ref_size / width
    else:
        x_scale = 1.0
        y_scale = 1.0

    if height * y_scale < ref_size:
        y_scale = ref_size / height
    if width * x_scale < ref_size:
        x_scale = ref_size / width

    x_target = int(width * x_scale)
    y_target = int(height * y_scale)

    x_target = (x_target // 32) * 32
    y_target = (y_target // 32) * 32

    if x_target == 0:
        x_target = 32
    if y_target == 0:
        y_target = 32

    return x_target / width, y_target / height


class ModnetEngine:
    def __init__(self) -> None:
        model_path = ensure_model_file()
        self.session = ort.InferenceSession(
            str(model_path),
            providers=["CPUExecutionProvider"],
        )
        self.input_name = self.session.get_inputs()[0].name
        self.output_name = self.session.get_outputs()[0].name

    def remove_background(self, source_path: Path) -> Path:
        ensure_directories()

        image_bgr = cv2.imread(str(source_path), cv2.IMREAD_COLOR)
        if image_bgr is None:
            raise ValueError("Could not read the uploaded image.")

        image_rgb = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2RGB)
        original_height, original_width = image_rgb.shape[:2]

        normalized = (image_rgb.astype("float32") - 127.5) / 127.5
        x_scale, y_scale = _get_scale_factor(original_height, original_width, REF_SIZE)
        resized = cv2.resize(
            normalized,
            None,
            fx=x_scale,
            fy=y_scale,
            interpolation=cv2.INTER_AREA,
        )

        network_input = np.transpose(resized, (2, 0, 1))
        network_input = np.expand_dims(network_input, axis=0).astype("float32")

        result = self.session.run([self.output_name], {self.input_name: network_input})
        matte = np.squeeze(result[0])
        matte = cv2.resize(
            matte,
            dsize=(original_width, original_height),
            interpolation=cv2.INTER_AREA,
        )
        alpha_channel = np.clip(matte * 255.0, 0, 255).astype("uint8")

        rgba = np.dstack((image_rgb, alpha_channel))
        output_name = f"{source_path.stem}-{uuid.uuid4().hex}.png"
        output_path = OUTPUTS_DIR / output_name
        Image.fromarray(rgba, mode="RGBA").save(output_path)
        return output_path
